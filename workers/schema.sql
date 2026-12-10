CREATE TABLE IF NOT EXISTS timeline_posts (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  id TEXT NOT NULL UNIQUE,
  shared INTEGER NOT NULL DEFAULT 0,
  name TEXT NOT NULL DEFAULT '',
  text TEXT NOT NULL DEFAULT '',
  photo TEXT NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS timeline_shared_posts ON timeline_posts (seq DESC) WHERE shared = 1;

CREATE TABLE IF NOT EXISTS timeline_likes (
  post_id TEXT NOT NULL REFERENCES timeline_posts (id) ON DELETE CASCADE,
  viewer TEXT NOT NULL,
  PRIMARY KEY (post_id, viewer)
);

CREATE TABLE IF NOT EXISTS timeline_comments (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  id TEXT NOT NULL UNIQUE,
  post_id TEXT NOT NULL REFERENCES timeline_posts (id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  text TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS timeline_post_comments ON timeline_comments (post_id, seq);
