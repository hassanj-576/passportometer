CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY,
  question_id TEXT NOT NULL,
  typed TEXT NOT NULL,
  created_at TEXT NOT NULL
);

-- Daily totals. Score is -1 when there isn't one.
CREATE TABLE IF NOT EXISTS counts (
  day TEXT NOT NULL,
  country TEXT NOT NULL,
  event TEXT NOT NULL,
  score INTEGER NOT NULL,
  total INTEGER NOT NULL,
  PRIMARY KEY (day, country, event, score)
) WITHOUT ROWID;
