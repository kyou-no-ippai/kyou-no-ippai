-- D1 schema: diary entries and their photos.
-- Photo binaries live in KV (binding PHOTOS): key photo:{photoId},
-- OGP derivative (1200x630 JPEG) at key og:{entryId}.
CREATE TABLE IF NOT EXISTS diary_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nickname TEXT NOT NULL,
  shop_name TEXT NOT NULL,
  area TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  visited_on TEXT NOT NULL DEFAULT '',
  ordered_items TEXT NOT NULL DEFAULT '',
  hitokoto TEXT NOT NULL DEFAULT '',
  body TEXT NOT NULL DEFAULT '',
  ryugi TEXT NOT NULL DEFAULT '',
  tags_json TEXT NOT NULL DEFAULT '[]',
  conditions_json TEXT NOT NULL DEFAULT '[]',
  scores_json TEXT NOT NULL DEFAULT '{}',
  is_public INTEGER NOT NULL DEFAULT 1,
  is_favorite INTEGER NOT NULL DEFAULT 0,
  top_photo_id INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  entry_id INTEGER NOT NULL REFERENCES diary_entries(id),
  kv_key TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Contact form messages (also created lazily by the Worker).
CREATE TABLE IF NOT EXISTS contact_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Member accounts (email + password; also created lazily by the Worker,
-- together with diary_entries.user_id via ALTER TABLE when missing).
-- password_hash holds a PBKDF2-SHA256 hash, never the plain password.
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  nickname TEXT NOT NULL,
  -- Normalised nickname (NFKC, whitespace removed, lower-cased) used for
  -- reserved-name and duplicate checks; added lazily by the Worker to
  -- pre-existing tables, backfilled, then guarded by the unique index.
  nickname_normalized TEXT,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_users_nickname_normalized
  ON users (nickname_normalized);

-- Instant-backup log (GitHub private repo mirror). Created lazily by Worker.
CREATE TABLE IF NOT EXISTS backup_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,
  path TEXT NOT NULL,
  status TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
