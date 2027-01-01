-- Posts: the page is stored as a grid (rows of blocks) in "content".
-- "text" keeps the same words as plain text, so search stays simple and fast.
ALTER TABLE posts
  ALTER COLUMN text SET DEFAULT '',
  ALTER COLUMN created_at TYPE TIMESTAMPTZ,
  ADD COLUMN excerpt VARCHAR(400) NOT NULL DEFAULT '',
  ADD COLUMN cover_image TEXT,
  ADD COLUMN cover_alt VARCHAR(300) NOT NULL DEFAULT '',
  ADD COLUMN content JSONB NOT NULL DEFAULT '{"rows": []}',
  ADD COLUMN keywords TEXT[] NOT NULL DEFAULT '{}',
  ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published')),
  ADD COLUMN published_at TIMESTAMPTZ,
  ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE INDEX posts_published_idx ON posts (published_at DESC) WHERE status = 'published';

-- Categories: posts.category moves into the categories + post_categories tables.
ALTER TABLE categories ADD CONSTRAINT categories_name_key UNIQUE (name);

INSERT INTO categories (name)
  SELECT DISTINCT category FROM posts WHERE category <> ''
  ON CONFLICT DO NOTHING;
INSERT INTO post_categories (post_id, category_id)
  SELECT p.post_id, c.category_id FROM posts p JOIN categories c ON c.name = p.category
  ON CONFLICT DO NOTHING;
ALTER TABLE posts DROP COLUMN category;

-- Comments: readers comment with just a name; the admin approves before they show.
ALTER TABLE comments
  ALTER COLUMN created_at TYPE TIMESTAMPTZ,
  ADD COLUMN guest_name VARCHAR(80),
  ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'spam'));
CREATE INDEX comments_post_idx ON comments (post_id, status);

-- Admin sessions. Only a hash of the cookie is stored, never the cookie itself.
CREATE TABLE sessions (
  token_hash CHAR(64) PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE media (
  media_id SERIAL PRIMARY KEY,
  filename VARCHAR(100) NOT NULL UNIQUE,
  original_name VARCHAR(255) NOT NULL,
  mime VARCHAR(50) NOT NULL,
  size_bytes INT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Analytics
CREATE TABLE post_views (
  view_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id INT NOT NULL REFERENCES posts(post_id) ON DELETE CASCADE,
  visitor_hash CHAR(64) NOT NULL,
  source VARCHAR(255) NOT NULL,
  device VARCHAR(20) NOT NULL,
  seconds INT NOT NULL DEFAULT 0,
  scroll_percent SMALLINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX post_views_post_idx ON post_views (post_id, created_at);
CREATE INDEX post_views_time_idx ON post_views (created_at);

CREATE TABLE post_likes (
  post_id INT NOT NULL REFERENCES posts(post_id) ON DELETE CASCADE,
  visitor_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (post_id, visitor_id)
);

CREATE TABLE post_shares (
  share_id SERIAL PRIMARY KEY,
  post_id INT NOT NULL REFERENCES posts(post_id) ON DELETE CASCADE,
  network VARCHAR(20) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX post_shares_post_idx ON post_shares (post_id, created_at);

-- What readers type into the blog's own search box.
CREATE TABLE searches (
  search_id SERIAL PRIMARY KEY,
  term VARCHAR(100) NOT NULL,
  results INT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
