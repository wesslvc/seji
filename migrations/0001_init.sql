-- Geogl3 — Cloudflare D1 스키마 (Supabase에서 옮김)
-- 사용자 id(UUID)는 Supabase 때 것을 그대로 쓴다 → 점수·위키 기록이 같은 계정에 그대로 붙는다.
-- 시각은 ISO 8601 문자열(UTC, 끝에 Z).

CREATE TABLE IF NOT EXISTS users (
  id          TEXT PRIMARY KEY,                 -- UUID (Supabase auth.users.id 그대로)
  email       TEXT UNIQUE COLLATE NOCASE,
  email_verified INTEGER NOT NULL DEFAULT 0,    -- 메일 주인임이 확인된 주소인가(구글 로그인·Supabase 확인 메일)
  pw_hash     TEXT,                             -- 'pbkdf2$…' 또는 옮겨 온 bcrypt('$2a$…', 첫 로그인 때 pbkdf2로 바꿈)
  google_sub  TEXT UNIQUE,                      -- 구글 계정 고유 번호(sub)
  name        TEXT,
  picture     TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  last_login  TEXT
);

CREATE TABLE IF NOT EXISTS sessions (
  id          TEXT PRIMARY KEY,                 -- 세션 토큰의 SHA-256 (토큰 자체는 저장하지 않음)
  user_id     TEXT NOT NULL,
  created_at  INTEGER NOT NULL,
  expires_at  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);

CREATE TABLE IF NOT EXISTS profiles (
  id          TEXT PRIMARY KEY,
  nickname    TEXT UNIQUE,
  avatar_url  TEXT,
  is_admin    INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS scores (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     TEXT NOT NULL,
  category    TEXT NOT NULL,
  scope       TEXT,
  points      REAL,
  max_points  REAL,
  is_retry    INTEGER NOT NULL DEFAULT 0,
  cont_stats  TEXT,                             -- JSON
  correct     INTEGER NOT NULL,
  total       INTEGER NOT NULL,
  accuracy    REAL NOT NULL,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS scores_user ON scores(user_id);

CREATE TABLE IF NOT EXISTS user_data (
  user_id     TEXT NOT NULL,
  key         TEXT NOT NULL,
  data        TEXT NOT NULL,                    -- JSON
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (user_id, key)
);

CREATE TABLE IF NOT EXISTS wiki_facts (
  iso         TEXT PRIMARY KEY,
  fact        TEXT NOT NULL,
  updated_by  TEXT,
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS wiki_edits (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  iso           TEXT NOT NULL,
  user_id       TEXT NOT NULL,
  proposed_fact TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  admin_note    TEXT,
  reviewed_by   TEXT,
  reviewed_at   TEXT,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS wiki_edits_iso ON wiki_edits(iso);
CREATE INDEX IF NOT EXISTS wiki_edits_user ON wiki_edits(user_id);
CREATE INDEX IF NOT EXISTS wiki_edits_status ON wiki_edits(status);

CREATE TABLE IF NOT EXISTS wiki_comments (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  iso         TEXT NOT NULL,
  user_id     TEXT NOT NULL,
  body        TEXT NOT NULL CHECK (length(body) BETWEEN 1 AND 500),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at  TEXT,
  parent_id   INTEGER
);
CREATE INDEX IF NOT EXISTS wiki_comments_iso ON wiki_comments(iso);

CREATE TABLE IF NOT EXISTS wiki_views (
  iso         TEXT PRIMARY KEY,
  views       INTEGER NOT NULL DEFAULT 0
);
