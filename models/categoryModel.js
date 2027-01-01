import { pool } from "../db.js";

export const listPublicCategories = async () => {
  const { rows } = await pool.query(
    `SELECT c.name, COUNT(*)::int AS posts
     FROM categories c JOIN post_categories USING (category_id) JOIN posts p USING (post_id)
     WHERE p.status = 'published'
     GROUP BY c.name ORDER BY posts DESC, c.name`,
  );
  return rows;
};

export const listCategoryNames = async () => {
  const { rows } = await pool.query("SELECT name FROM categories ORDER BY name");
  return rows.map((row) => row.name);
};
