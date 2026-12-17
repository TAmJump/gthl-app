-- 家財・残置物の事前意思登録（GOTOLIFE × UNKNOWN. 仕様 L01/L02）
-- 意思の記録であり、処分権限は発生しない。保存のたびに新しい版を追加（上書きしない）。内容は DATA_KEY で暗号化
CREATE TABLE IF NOT EXISTS estate_intents (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL,
  version INTEGER NOT NULL,
  status TEXT NOT NULL,          -- RECORDED / REVOKED
  data_enc TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(member_id, version)
);
CREATE INDEX IF NOT EXISTS idx_estate_member ON estate_intents(member_id, version);
