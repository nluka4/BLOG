import { pool } from "../db.js";

export const getAllPostsService = async () => {
  const result = await pool.query("SELECT * FROM posts");
  return result.rows;
};
export const getPostByIdService = async (id) => {
  const result = await pool.query("SELECT * FROM posts where id = $1", [id]);
  return result.rows[0];
};
export const createPostService = async (title, author, text = "", category) => {
  //in pg after using iNSERT query, than RETURN the added row (all columns)
  const result = await pool.query(
    "INSERT into posts (title,author,text,category) VALUES ($1,$2,$3,$4) RETURNING *",
    [title, author, text, category],
  );

  return result.rows[0];
};
export const updatePostService = async (title, author, category, id) => {
  const result = await pool.query(
    "UPDATE posts SET title=$1, author=$2,auto=$3 WHERE id=$4 RETURNING *",
    [title, author, category, id],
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
