-- 同意の記録（規約・プライバシーの版、言語、経路、日時）
CREATE TABLE IF NOT EXISTS consents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id TEXT NOT NULL,
  version TEXT NOT NULL,
  lang TEXT NOT NULL,
  via TEXT NOT NULL,
  at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_consents_member ON consents(member_id);
-- 既存会員の同意（登録時の版・日時）を移す。言語は会員の設定言語
INSERT INTO consents(member_id, version, lang, via, at)
  SELECT id, consent_version, COALESCE(NULLIF(lang, ''), 'ja'), 'backfill', consent_at FROM members
  WHERE NOT EXISTS (SELECT 1 FROM consents c WHERE c.member_id = members.id);

-- LINE Webhook の受信記録（重複排除用。本文・ユーザーIDは保存しない）
CREATE TABLE IF NOT EXISTS line_webhook_events (
  event_id TEXT PRIMARY KEY,
  type TEXT,
  redelivery INTEGER NOT NULL DEFAULT 0,
  event_at TEXT,
  received_at TEXT NOT NULL
);
