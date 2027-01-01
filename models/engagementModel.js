import { pool } from "../db.js";

// Refreshing the page within 30 minutes continues the same view instead of adding one.
export const recordView = async ({ postId, visitor, source, device }) => {
  const recent = await pool.query(
    `SELECT view_id FROM post_views
     WHERE post_id = $1 AND visitor_hash = $2 AND created_at > NOW() - INTERVAL '30 minutes'
     ORDER BY created_at DESC LIMIT 1`,
    [postId, visitor],
  );
  if (recent.rows[0]) return recent.rows[0].view_id;
  const { rows } = await pool.query(
    "INSERT INTO post_views (post_id, visitor_hash, source, device) VALUES ($1, $2, $3, $4) RETURNING view_id",
    [postId, visitor, source, device],
  );
  return rows[0].view_id;
};

// The view id is random and only known to that reader's browser, so it is proof enough.
// (Their IP address is not: it changes when a phone goes from Wi-Fi to mobile data.)
// GREATEST: reports can arrive late or twice, and progress never goes backwards.
export const updateView = (viewId, seconds, scroll) =>
  pool.query(
    `UPDATE post_views SET seconds = GREATEST(seconds, $2), scroll_percent = GREATEST(scroll_percent, $3)
     WHERE view_id = $1`,
    [viewId, seconds, scroll],
  );

export const addLike = (postId, visitorId) =>
  pool.query("INSERT INTO post_likes (post_id, visitor_id) VALUES ($1, $2) ON CONFLICT DO NOTHING", [postId, visitorId]);

export const removeLike = (postId, visitorId) =>
  pool.query("DELETE FROM post_likes WHERE post_id = $1 AND visitor_id = $2", [postId, visitorId]);

export const likeState = async (postId, visitorId) => {
  const { rows } = await pool.query(
    "SELECT COUNT(*)::int AS likes, COALESCE(BOOL_OR(visitor_id = $2), FALSE) AS liked FROM post_likes WHERE post_id = $1",
    [postId, visitorId ?? null],
  );
  return rows[0];
};

export const addShare = (postId, network) =>
  pool.query("INSERT INTO post_shares (post_id, network) VALUES ($1, $2)", [postId, network]);

export const addSearch = (term, results) =>
  pool.query("INSERT INTO searches (term, results) VALUES ($1, $2)", [term.toLowerCase(), results]);
