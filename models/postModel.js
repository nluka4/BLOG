import { pool, withTransaction } from "../db.js";
import { slugify } from "../lib/slug.js";

// Columns shown in lists. The full page content is only loaded for a single post.
const summary = `
  p.post_id, p.title, p.slug, p.excerpt, p.cover_image, p.cover_alt, p.keywords,
  p.status, p.created_at, p.published_at, p.updated_at,
  GREATEST(1, CEIL(ARRAY_LENGTH(STRING_TO_ARRAY(p.text, ' '), 1) / 220.0))::int AS reading_minutes,
  ARRAY(
    SELECT c.name FROM post_categories pc JOIN categories c USING (category_id)
    WHERE pc.post_id = p.post_id ORDER BY c.name
  ) AS categories`;

const likes = "(SELECT COUNT(*)::int FROM post_likes l WHERE l.post_id = p.post_id) AS likes";

// In LIKE, % and _ are wildcards. Escaping them lets people search for "100%".
const likePattern = (search) => `%${search.replace(/[\\%_]/g, "\\$&")}%`;

const searchFilter = (param) => `(
  p.title ILIKE ${param} OR p.excerpt ILIKE ${param} OR p.text ILIKE ${param}
  OR ARRAY_TO_STRING(p.keywords, ' ') ILIKE ${param})`;

export const listPublished = async ({ search = "", category = "", limit, offset }) => {
  const { rows } = await pool.query(
    `SELECT ${summary}, ${likes}, COUNT(*) OVER ()::int AS total
     FROM posts p
     WHERE p.status = 'published'
       AND ($1 = '' OR ${searchFilter("$2")})
       AND ($3 = '' OR EXISTS (
         SELECT 1 FROM post_categories pc JOIN categories c USING (category_id)
         WHERE pc.post_id = p.post_id AND c.name = $3))
     ORDER BY p.published_at DESC, p.post_id DESC
     LIMIT $4 OFFSET $5`,
    [search, likePattern(search), category, limit, offset],
  );
  return { total: rows[0]?.total ?? 0, posts: rows.map(({ total, ...post }) => post) };
};

export const findPublishedBySlug = async (slug) => {
  const { rows } = await pool.query(
    `SELECT ${summary}, ${likes}, p.content, u.username AS author
     FROM posts p LEFT JOIN users u ON u.user_id = p.author_id
     WHERE p.slug = $1 AND p.status = 'published'`,
    [slug],
  );
  return rows[0];
};

export const isPublished = async (id) => {
  const { rowCount } = await pool.query(
    "SELECT 1 FROM posts WHERE post_id = $1 AND status = 'published'",
    [id],
  );
  return rowCount > 0;
};

export const listForAdmin = async () => {
  const { rows } = await pool.query(
    `SELECT ${summary}, ${likes},
       (SELECT COUNT(*)::int FROM post_views v WHERE v.post_id = p.post_id) AS views,
       (SELECT COUNT(*)::int FROM comments c WHERE c.post_id = p.post_id AND c.status = 'approved') AS comments
     FROM posts p ORDER BY p.updated_at DESC`,
  );
  return rows;
};

export const findById = async (id) => {
  const { rows } = await pool.query(
    `SELECT ${summary}, ${likes}, p.content FROM posts p WHERE p.post_id = $1`,
    [id],
  );
  if (!rows[0]) return undefined;
  // Until a post has been published (or its address edited), the address follows the title.
  const base = slugify(rows[0].title);
  const auto_slug = !rows[0].published_at && rows[0].slug.replace(/-\d+$/, "") === base.replace(/-\d+$/, "");
  return { ...rows[0], auto_slug };
};

// If "my-post" is taken, tries my-post-2, my-post-3...
const freeSlug = async (client, wanted, postId = 0) => {
  const base = slugify(wanted);
  const { rows } = await client.query(
    "SELECT slug FROM posts WHERE slug LIKE $1 || '%' AND post_id <> $2",
    [base, postId],
  );
  const taken = new Set(rows.map((row) => row.slug));
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
};

const saveCategories = async (client, postId, names) => {
  await client.query("DELETE FROM post_categories WHERE post_id = $1", [postId]);
  if (names.length) {
    await client.query(
      "INSERT INTO categories (name) SELECT UNNEST($1::text[]) ON CONFLICT DO NOTHING",
      [names],
    );
    await client.query(
      `INSERT INTO post_categories (post_id, category_id)
       SELECT $1, category_id FROM categories WHERE name = ANY($2)`,
      [postId, names],
    );
  }
  // Forget categories that no post uses any more.
  await client.query(
    "DELETE FROM categories c WHERE NOT EXISTS (SELECT 1 FROM post_categories pc WHERE pc.category_id = c.category_id)",
  );
};

export const createPost = (authorId, title) =>
  withTransaction(async (client) => {
    const { rows } = await client.query(
      "INSERT INTO posts (author_id, title, slug) VALUES ($1, $2, $3) RETURNING post_id",
      [authorId, title, await freeSlug(client, title)],
    );
    return rows[0].post_id;
  });

export const updatePost = (id, post) =>
  withTransaction(async (client) => {
    const slug = await freeSlug(client, post.slug || post.title, id);
    const { rowCount } = await client.query(
      `UPDATE posts SET title = $2, slug = $3, excerpt = $4, cover_image = $5, cover_alt = $6,
         keywords = $7, content = $8, text = $9, updated_at = NOW()
       WHERE post_id = $1`,
      [
        id,
        post.title,
        slug,
        post.excerpt,
        post.cover_image || null,
        post.cover_alt,
        post.keywords,
        post.content,
        post.text,
      ],
    );
    if (rowCount) await saveCategories(client, id, post.categories);
    return rowCount > 0;
  });

// The first publish date is kept if a post is taken down and published again.
export const setStatus = async (id, status) => {
  const { rowCount } = await pool.query(
    `UPDATE posts SET status = $2::varchar,
       published_at = CASE WHEN $2::varchar = 'published' THEN COALESCE(published_at, NOW()) ELSE published_at END
     WHERE post_id = $1`,
    [id, status],
  );
  return rowCount > 0;
};

export const deletePost = (id) =>
  withTransaction(async (client) => {
    await saveCategories(client, id, []);
    const { rows } = await client.query("DELETE FROM posts WHERE post_id = $1 RETURNING post_id, title", [id]);
    return rows[0];
  });
