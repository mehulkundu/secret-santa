CREATE TABLE IF NOT EXISTS games (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  min_budget INTEGER NOT NULL,
  exchange_date TEXT NOT NULL DEFAULT '',
  drawn_at TEXT,
  unwrapped_at TEXT, -- first time anyone opened their reveal gift. Existing DB: ALTER TABLE games ADD COLUMN unwrapped_at TEXT;
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS players (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  game_id INTEGER NOT NULL REFERENCES games(id),
  token TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL COLLATE NOCASE,
  is_organiser INTEGER NOT NULL DEFAULT 0,
  profile TEXT NOT NULL DEFAULT '{}',
  ready INTEGER NOT NULL DEFAULT 0,
  gives_to INTEGER,
  opened_at TEXT,
  UNIQUE (game_id, name)
);
-- What one person says about another: one row per pair. WITHOUT ROWID keeps each save cheap.
CREATE TABLE IF NOT EXISTS said (
  by_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  about_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  words TEXT NOT NULL,
  PRIMARY KEY (by_id, about_id)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS said_about ON said (about_id);

-- Sampled use of the free daily limits.
CREATE TABLE IF NOT EXISTS usage (day TEXT PRIMARY KEY, reads INTEGER NOT NULL, writes INTEGER NOT NULL, requests INTEGER NOT NULL DEFAULT 0);
