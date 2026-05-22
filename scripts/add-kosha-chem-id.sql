-- 기존 DB에 공단 chemId 컬럼 추가 (Supabase SQL Editor에서 실행)
ALTER TABLE chemicals ADD COLUMN IF NOT EXISTS kosha_chem_id TEXT;
