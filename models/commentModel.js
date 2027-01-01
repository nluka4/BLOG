import { pool } from "../db.js";

export const listApproved = async (postId) => {
  const { rows } = await pool.query(
    `SELECT comment_id, guest_name, comment_body, created_at FROM comments
     WHERE post_id = $1 AND status = 'approved' ORDER BY created_at`,
    [postId],
  );
  return rows;
};

export const addComment = (postId, name, body) =>
  pool.query("INSERT INTO comments (post_id, guest_name, comment_body) VALUES ($1, $2, $3)", [postId, name, body]);

export const listAllComments = async () => {
  const { rows } = await pool.query(
    `SELECT c.comment_id, c.guest_name, c.comment_body, c.status, c.created_at, p.post_id, p.title, p.slug
     FROM comments c JOIN posts p USING (post_id) ORDER BY c.created_at DESC LIMIT 500`,
  );
  return rows;
};

export const setCommentStatus = async (id, status) => {
  const { rowCount } = await pool.query("UPDATE comments SET status = $2 WHERE comment_id = $1", [id, status]);
  return rowCount > 0;
};

export const deleteComment = async (id) => {
  const { rowCount } = await pool.query("DELETE FROM comments WHERE comment_id = $1", [id]);
  return rowCount > 0;
};
