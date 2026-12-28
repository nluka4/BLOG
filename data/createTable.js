import { pool } from "../db.js";

export const createPostTable = async () => {
  const createPosts = `
    CREATE TABLE IF NOT EXISTS posts (
        id SERIAL PRIMARY KEY, 
        author_id INT REFERENCES users(user_id),
        title VARCHAR(250) NOT NULL,
        slug VARCHAR(255) NOT NULL UNIQUE,
        text TEXT NOT NULL, 
        category VARCHAR (100) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
    )
    `;

  const createUsers = `
    CREATE TABLE IF NOT EXISTS users (
      user_id SERIAL PRIMARY KEY, 
      username VARCHAR(100) NOT NULL,
      email VARCHAR(150) NOT NULL,
      password VARCHAR(255) NOT NULL,
      CREATE TYPE role AS ENUM ('admin','author','visitor') DEFAULT 'visitor',
      created_at TIMESTAMP DEFAULT NOW()
    )
    `;

  try {
    await pool.query(createPosts);
    await pool.query(createUsers);
    console.log("User table created if not exists");
  } catch (error) {
    console.log("Error creating users table : ", error);
  }
};
