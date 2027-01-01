import { pool } from "../db.js";

// Every query takes the same parameters:
//   $1 number of days, $2 the admin's time zone, $3 a post id (or NULL for the whole blog)
// "bounds" turns them into: this period (since -> now) and the one before it (before -> since).
const bounds = `
  WITH day AS (
    SELECT DATE_TRUNC('day', NOW() AT TIME ZONE $2::text) - ($1::int - 1) * INTERVAL '1 day' AS start
  ), bounds AS (
    SELECT start AT TIME ZONE $2::text AS since,
           (start - $1::int * INTERVAL '1 day') AT TIME ZONE $2::text AS before,
           $3::int AS post
    FROM day
  )`;

const onPost = "(post IS NULL OR post_id = post)";
const inPeriod = `created_at >= since AND ${onPost}`;

const queries = {
  views: `${bounds}
    SELECT COUNT(*) FILTER (WHERE created_at >= since)::int AS views,
           COUNT(*) FILTER (WHERE created_at < since)::int AS views_before,
           COUNT(DISTINCT visitor_hash) FILTER (WHERE created_at >= since)::int AS visitors,
           COUNT(DISTINCT visitor_hash) FILTER (WHERE created_at < since)::int AS visitors_before,
           COALESCE(ROUND(AVG(seconds) FILTER (WHERE created_at >= since AND seconds > 0)), 0)::int AS read_seconds,
           COALESCE(ROUND(AVG(seconds) FILTER (WHERE created_at < since AND seconds > 0)), 0)::int AS read_seconds_before
    FROM post_views, bounds WHERE created_at >= before AND ${onPost}`,

  daily: `${bounds}
    SELECT TO_CHAR(d, 'YYYY-MM-DD') AS date, COUNT(view_id)::int AS views,
           COUNT(DISTINCT visitor_hash)::int AS visitors
    FROM bounds
    CROSS JOIN GENERATE_SERIES(since AT TIME ZONE $2::text, NOW() AT TIME ZONE $2::text, INTERVAL '1 day') AS d
    LEFT JOIN post_views ON created_at >= since AND ${onPost}
      AND DATE_TRUNC('day', created_at AT TIME ZONE $2::text) = d
    GROUP BY d ORDER BY d`,

  sources: `${bounds}
    SELECT source AS name, COUNT(*)::int AS value FROM post_views, bounds
    WHERE ${inPeriod} GROUP BY source ORDER BY value DESC, name LIMIT 8`,

  devices: `${bounds}
    SELECT device AS name, COUNT(*)::int AS value FROM post_views, bounds
    WHERE ${inPeriod} GROUP BY device ORDER BY value DESC`,

  // How far down the page readers get.
  depth: `${bounds}
    SELECT step || '%' AS name, COUNT(view_id)::int AS value
    FROM UNNEST(ARRAY[25, 50, 75, 100]) AS step CROSS JOIN bounds
    LEFT JOIN post_views ON ${inPeriod} AND scroll_percent >= step
    GROUP BY step ORDER BY step`,

  shares: `${bounds}
    SELECT network AS name, COUNT(*)::int AS value FROM post_shares, bounds
    WHERE ${inPeriod} GROUP BY network ORDER BY value DESC, name`,

  topPosts: `${bounds}
    SELECT p.post_id, p.title,
      (SELECT COUNT(*)::int FROM post_views v WHERE v.post_id = p.post_id AND v.created_at >= since) AS views,
      (SELECT COUNT(*)::int FROM post_likes l WHERE l.post_id = p.post_id AND l.created_at >= since) AS likes,
      (SELECT COUNT(*)::int FROM comments c WHERE c.post_id = p.post_id AND c.created_at >= since AND c.status = 'approved') AS comments,
      (SELECT COUNT(*)::int FROM post_shares s WHERE s.post_id = p.post_id AND s.created_at >= since) AS shares
    FROM posts p, bounds
    WHERE p.status = 'published' AND (post IS NULL OR p.post_id = post)
    ORDER BY views DESC, likes DESC, p.published_at DESC LIMIT 10`,

  // The keywords set on posts, with how much traffic the posts using them get.
  keywords: `${bounds}
    SELECT keyword AS name, COUNT(DISTINCT p.post_id)::int AS posts, COUNT(v.view_id)::int AS views
    FROM bounds CROSS JOIN posts p CROSS JOIN UNNEST(p.keywords) AS keyword
    LEFT JOIN post_views v ON v.post_id = p.post_id AND v.created_at >= since
    WHERE p.status = 'published' AND (post IS NULL OR p.post_id = post)
    GROUP BY keyword ORDER BY views DESC, keyword LIMIT 20`,

  // What readers typed in the search box. "results" is from the latest search.
  searches: `${bounds}
    SELECT term AS name, COUNT(*)::int AS times,
           (ARRAY_AGG(results ORDER BY created_at DESC))[1] AS results
    FROM searches, bounds WHERE created_at >= since AND post IS NULL
    GROUP BY term ORDER BY times DESC, term LIMIT 20`,
};

// Likes, comments and shares are all counted the same way.
const countOf = (table, condition = "TRUE") => `${bounds}
  SELECT COUNT(*) FILTER (WHERE created_at >= since)::int AS now,
         COUNT(*) FILTER (WHERE created_at < since)::int AS before
  FROM ${table}, bounds WHERE created_at >= before AND ${onPost} AND ${condition}`;

export const getAnalytics = async ({ days, timeZone, postId = null }) => {
  const run = async (sql) => (await pool.query(sql, [days, timeZone, postId])).rows;

  const names = Object.keys(queries);
  const [results, [likes], [comments], [shares]] = await Promise.all([
    Promise.all(names.map((name) => run(queries[name]))),
    run(countOf("post_likes")),
    run(countOf("comments", "status = 'approved'")),
    run(countOf("post_shares")),
  ]);
  const { views, shares: shareNetworks, ...lists } = Object.fromEntries(names.map((name, i) => [name, results[i]]));
  const v = views[0];

  return {
    totals: {
      views: { now: v.views, before: v.views_before },
      visitors: { now: v.visitors, before: v.visitors_before },
      readSeconds: { now: v.read_seconds, before: v.read_seconds_before },
      likes,
      comments,
      shares,
    },
    shareNetworks,
    ...lists,
  };
};
