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
      post_id INT REFERENCES posts(post_id) ON DELETE CASCADE,
      user_id INT REFERENCES users(user_id) ON DELETE SET NULL,
      comment_body TEXT NOT NULL, 
      likes INT NOT NULL DEFAULT 0,
      dislikes INT NOT NULL DEFAULT 0,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `;

  const createCategories = `
    CREATE TABLE IF NOT EXISTS categories (
      category_id SERIAL PRIMARY KEY, 
      name VARCHAR(100) NOT NULL  
    )
  `;

  const createPostCategories = `
    CREATE TABLE IF NOT EXISTS post_categories(
      post_id INT,
      category_id INT,
      PRIMARY KEY(post_id, category_id),
      FOREIGN KEY (post_id) REFERENCES posts(post_id) ON DELETE CASCADE,
      FOREIGN KEY (category_id) REFERENCES categories(category_id) ON DELETE CASCADE
    )
  `;

  /*
    A foreign key with a cascade delete means that if a record in the parent table is deleted, 
    then the corresponding records in the child table will automatically be deleted. This is 
    called a cascade delete.
  */

  try {
    await pool.query(userRolesEnum);
    await pool.query(createUsers);
    await pool.query(createPosts);
    await pool.query(createComments);
    await pool.query(createCategories);
    await pool.query(createPostCategories);
    console.log("User table created if not exists");
  } catch (error) {
    console.log("Error creating users table : ", error);
  }
};
