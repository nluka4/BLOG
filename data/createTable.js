import { pool } from "../db.js";

export const createTable = async () => {
  //slug -- SEO-friendly URL identifier
  const createPosts = `
    CREATE TABLE IF NOT EXISTS posts (
        post_id SERIAL PRIMARY KEY, 
        author_id INT REFERENCES users(user_id),
        title VARCHAR(250) NOT NULL,
        slug VARCHAR(255) NOT NULL UNIQUE,
        text TEXT NOT NULL, 
        category VARCHAR (100) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW()
    )
    `;

  const userRolesEnum = `
  DO $$ BEGIN
    CREATE TYPE role AS ENUM ('admin','author','visitor');
  EXCEPTION
    WHEN duplicate_object THEN NULL;
  END $$;
`;
  const createUsers = `
    CREATE TABLE IF NOT EXISTS users (
      user_id SERIAL PRIMARY KEY, 
      username VARCHAR(100) NOT NULL UNIQUE,
      email VARCHAR(150) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      user_role role NOT NULL DEFAULT 'visitor',
      created_at TIMESTAMP DEFAULT NOW()
    )
    `;

  const createComments = `
   CREATE TABLE IF NOT EXISTS comments (
      comment_id SERIAL PRIMARY KEY, 
      post_id INT NOT NULL REFERENCES posts(post_id),
      user_id INT NOT NULL REFERENCES users(user_id),
      comment_body TEXT NOT NULL, 
      likes INT NOT NULL DEFAULT 0,
      dislikes INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;

  try {
    await pool.query(userRolesEnum);
    await pool.query(createUsers);
    await pool.query(createPosts);
    await pool.query(createComments);
    console.log("User table created if not exists");
  } catch (error) {
    console.log("Error creating users table : ", error);
  }
};
