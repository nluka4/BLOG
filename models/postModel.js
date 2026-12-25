import { pool } from "../db.js";

export const getAllPostsService = async () => {
  const result = await pool.query("SELECT * FROM posts");
  return result.rows;
};
export const getPostByIdService = async (id) => {
  const result = await pool.query("SELECT * FROM posts where id = $1", [id]);
  return result.rows[0];
};
export const createPostService = async (title, author, text = "") => {
  //in pg after using iNSERT query, than RETURN the added row (all columns)
  const result = await pool.query(
    "INSERT into posts (title,author,text) VALUES ($1,$2,$3) RETURNING *",
    [title, author, text],
  );

  return result.rows[0];
};
export const updatePostService = async (title, author, id) => {
  const result = await pool.query(
    "UPDATE posts SET title=$1, author=$2 WHERE id=$3 RETURNING *",
    [title, author, id],
  );
  return result.rows[0];
};
export const deletePostService = async (id) => {
  const result = await pool.query(
    "DELETE FROM * posts WHERE id = $1 RETURNING *",
    [id],
  );

  return result.rows[0];
};
