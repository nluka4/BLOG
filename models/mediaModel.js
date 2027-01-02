import { pool } from "../db.js";

export const addMedia = async ({ filename, url, originalName, mime, size }) => {
  const { rows } = await pool.query(
    "INSERT INTO media (filename, url, original_name, mime, size_bytes) VALUES ($1, $2, $3, $4, $5) RETURNING *",
    [filename, url, originalName.slice(0, 255), mime, size],
  );
  return rows[0];
};

export const listMedia = async () => {
  const { rows } = await pool.query(
    `SELECT media_id, filename, COALESCE(url, '/uploads/' || filename) AS url, original_name, mime, size_bytes, created_at, (
       SELECT COUNT(*)::int FROM posts p
       WHERE STRPOS(p.cover_image, m.filename) > 0 OR STRPOS(p.content::text, m.filename) > 0
     ) AS used_in
     FROM media m ORDER BY created_at DESC`,
  );
  return rows;
};

export const deleteMedia = async (id) => {
  const { rows } = await pool.query("DELETE FROM media WHERE media_id = $1 RETURNING filename", [id]);
  return rows[0];
};
