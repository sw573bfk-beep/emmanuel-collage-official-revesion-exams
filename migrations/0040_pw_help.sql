-- 🔑 Forgot password: self-resets on the laptop that made the account, and requests that Beau accepts
CREATE TABLE IF NOT EXISTS pw_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token_hash TEXT,              -- the waiting browser's secret (NULL for self-resets)
  user_id INTEGER NOT NULL,
  device TEXT,
  linked INTEGER NOT NULL DEFAULT 0, -- 2 = this laptop made the account, 1 = it has logged in here, 0 = unknown laptop
  message TEXT,
  status TEXT NOT NULL,         -- new / ok / no / used / self
  created_at INTEGER NOT NULL,
  decided_at INTEGER
);
CREATE INDEX IF NOT EXISTS idx_pw_requests_status ON pw_requests (status, created_at);
-- let back in by Beau: they can set a new password without the old one
ALTER TABLE users ADD COLUMN pw_reset INTEGER NOT NULL DEFAULT 0;
