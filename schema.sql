-- D1 database "homealone" (binding APP). Run once: Cloudflare → D1 → homealone → Console, paste this file.
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  credits INTEGER NOT NULL DEFAULT 0,
  creem_customer TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS login_tokens (
  token TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  back TEXT,
  expires INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  effect TEXT NOT NULL,
  kind TEXT NOT NULL,          -- photo | video
  stage TEXT NOT NULL,         -- photo | video (which fal request is running)
  status TEXT NOT NULL,        -- running | done | failed
  credits INTEGER NOT NULL,
  status_url TEXT,
  response_url TEXT,
  result_url TEXT,
  error TEXT,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS jobs_user ON jobs (user_id, created_at);
-- one row per Creem transaction / event, so a webhook retried by Creem never grants credits twice
CREATE TABLE IF NOT EXISTS payments (
  tx_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  plan TEXT,
  credits INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
-- free first photo: number of new accounts given free credits per UTC day (capped by env FREE_DAILY_CAP, default 150)
CREATE TABLE IF NOT EXISTS free_grants (
  day TEXT PRIMARY KEY,
  n INTEGER NOT NULL DEFAULT 0
);
