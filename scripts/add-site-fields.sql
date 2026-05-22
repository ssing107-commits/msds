-- Supabase SQL Editor에서 실행 (기존 DB 마이그레이션)

ALTER TABLE chemicals ADD COLUMN IF NOT EXISTS factory TEXT;
ALTER TABLE chemicals ADD COLUMN IF NOT EXISTS usage_process TEXT;
ALTER TABLE chemicals ADD COLUMN IF NOT EXISTS usage_purpose TEXT;

CREATE INDEX IF NOT EXISTS idx_chemicals_factory ON chemicals(factory);
