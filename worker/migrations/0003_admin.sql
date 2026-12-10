-- 管理者（ADMIN）の二段階認証。認証アプリの秘密鍵は DATA_KEY で暗号化して保存
ALTER TABLE sessions ADD COLUMN mfa_at TEXT;
CREATE TABLE IF NOT EXISTS admin_totp (
  member_id TEXT PRIMARY KEY,
  secret_enc TEXT NOT NULL,
  enrolled_at TEXT,
  created_at TEXT NOT NULL
);
