CREATE TABLE IF NOT EXISTS games (
  id INTEGER PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  min_budget INTEGER NOT NULL,
  exchange_date TEXT NOT NULL DEFAULT '',
  note TEXT NOT NULL DEFAULT '',
  drawn_at TEXT,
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
  ideas TEXT NOT NULL DEFAULT '',
  gives_to INTEGER,
  opened_at TEXT,
  UNIQUE (game_id, name)
);
CREATE TABLE IF NOT EXISTS words (
  by_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  about_id INTEGER NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  word TEXT NOT NULL,
  PRIMARY KEY (by_id, about_id, word)
);

-- Rows read and written per UTC day, to stop new sign-ups before D1's free limit.
CREATE TABLE IF NOT EXISTS usage (day TEXT PRIMARY KEY, reads INTEGER NOT NULL, writes INTEGER NOT NULL);
-- Without this, "what did people say about X" reads the whole table on every page load.
CREATE INDEX IF NOT EXISTS words_about ON words (about_id);
