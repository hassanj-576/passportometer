CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY,
  question_id TEXT NOT NULL,
  typed TEXT NOT NULL,
  created_at TEXT NOT NULL
);
