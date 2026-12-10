-- ---------- LINEログイン（2026-12） ----------
-- LINEの利用者ID(sub)はそのまま保存せず、SUB_PEPPER で HMAC した値だけを保存する
CREATE TABLE IF NOT EXISTS line_identities (
  sub_hash TEXT PRIMARY KEY,           -- 1つのLINEアカウントは1会員だけ
  member_id TEXT NOT NULL UNIQUE,      -- 1会員は1つのLINEアカウントだけ
  linked_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS auth_states (
  state_hash TEXT PRIMARY KEY,         -- state はハッシュで保存し、一回限り・10分で失効
  nonce TEXT NOT NULL,
  verifier TEXT NOT NULL,              -- PKCE code_verifier
  mode TEXT NOT NULL,                  -- login / link
  member_id TEXT,
  return_to TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS line_pending (
  token_hash TEXT PRIMARY KEY,         -- LINE認証後・会員登録前の一時保存（30分）
  sub_hash TEXT NOT NULL,
  display_name TEXT,
  return_to TEXT,
  expires_at TEXT NOT NULL
);
