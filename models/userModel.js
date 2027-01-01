import { pool } from "../db.js";

export const findAdminByEmail = async (email) => {
  const { rows } = await pool.query(
    "SELECT * FROM users WHERE LOWER(email) = LOWER($1) AND user_role = 'admin'",
    [email],
  );
  return rows[0];
};

// Creates the admin, or sets a new password if that email already exists.
export const saveAdmin = async (username, email, passwordHash) => {
  const { rows } = await pool.query(
    `INSERT INTO users (username, email, password, user_role) VALUES ($1, $2, $3, 'admin')
     ON CONFLICT (email) DO UPDATE
       SET username = EXCLUDED.username, password = EXCLUDED.password, user_role = 'admin'
     RETURNING user_id, username, email`,
    [username, email.toLowerCase(), passwordHash],
  );
  // A new password signs out every old session.
  await pool.query("DELETE FROM sessions WHERE user_id = $1", [rows[0].user_id]);
  return rows[0];
};
