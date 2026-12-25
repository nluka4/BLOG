import { pool } from "../db.js";

export const createPostTable = async () => {
  const queryText = `
    CREATE TABLE IF NOT EXISTS posts (
        id SERIAL PRIMARY KEY, 
        title VARCHAR(100) NOT NULL,
        author VARCHAR(100) NOT NULL,
        text VARCHAR (1000), 
        category VARCHAR (100) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
    )
    `;

  try {
    await pool.query(queryText);
    console.log("User table created if not exists");
  } catch (error) {
    console.log("Error creating users table : ", error);
  }
};
