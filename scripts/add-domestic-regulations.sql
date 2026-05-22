-- Supabase SQL Editor에서 실행

ALTER TABLE chemicals ADD COLUMN IF NOT EXISTS domestic_regulations JSONB DEFAULT '{}';
