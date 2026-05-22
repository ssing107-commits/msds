-- Supabase SQL Editor에서 실행하세요.

CREATE TABLE IF NOT EXISTS chemicals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name_ko TEXT NOT NULL,
  name_en TEXT,
  cas_number TEXT,
  manufacturer TEXT,
  factory TEXT,
  usage_process TEXT,
  usage_purpose TEXT,
  supplier TEXT,
  signal_word TEXT,
  kosha_chem_id TEXT,
  h_codes JSONB DEFAULT '[]',
  p_codes JSONB DEFAULT '[]',
  ghs_pictograms JSONB DEFAULT '[]',
  physical_properties JSONB DEFAULT '{}',
  emergency_response JSONB DEFAULT '{}',
  domestic_regulations JSONB DEFAULT '{}',
  composition JSONB DEFAULT '[]',
  msds_date TEXT,
  msds_revision TEXT,
  original_file_path TEXT,
  original_file_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chemicals_name_ko ON chemicals(name_ko);
CREATE INDEX IF NOT EXISTS idx_chemicals_cas ON chemicals(cas_number);

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS chemicals_updated_at ON chemicals;
CREATE TRIGGER chemicals_updated_at
BEFORE UPDATE ON chemicals
FOR EACH ROW EXECUTE FUNCTION update_updated_at();

ALTER TABLE chemicals DISABLE ROW LEVEL SECURITY;

-- Storage 버킷 msds-files 는 Supabase Dashboard > Storage 에서
-- Public bucket 으로 생성해주세요.
