import { normalizeGhsList } from './ghs-codes';
import {
  compactRegulations,
  type DomesticRegulations,
} from './domestic-regulations';
import {
  normalizeComposition,
  type MsdsCompositionItem,
} from './composition';

export type { MsdsCompositionItem };

export interface PhysicalProperties {
  boiling_point?: string | null;
  flash_point?: string | null;
  density?: string | null;
  melting_point?: string | null;
  vapor_pressure?: string | null;
  solubility?: string | null;
  appearance?: string | null;
  odor?: string | null;
  ph?: string | null;
  [key: string]: string | null | undefined;
}

export interface EmergencyResponse {
  inhalation?: string | null;
  skin?: string | null;
  eyes?: string | null;
  ingestion?: string | null;
  general?: string | null;
}

export interface KoshaSearchResult {
  chemId: string;
  nameKo: string;
  nameEn: string | null;
  casNo: string | null;
  totalCount: number;
}

export interface MsdsAnalysisResult {
  name_ko: string | null;
  name_en: string | null;
  cas_number: string | null;
  manufacturer: string | null;
  factory: string | null;
  usage_process: string | null;
  usage_purpose: string | null;
  supplier: string | null;
  signal_word: string | null;
  h_codes: string[];
  p_codes: string[];
  ghs_pictograms: string[];
  physical_properties: PhysicalProperties;
  emergency_response: EmergencyResponse | string | null;
  msds_date: string | null;
  msds_revision: string | null;
  domestic_regulations: DomesticRegulations;
  composition: MsdsCompositionItem[];
}

export interface Chemical {
  id: string;
  name_ko: string;
  name_en: string | null;
  cas_number: string | null;
  manufacturer: string | null;
  factory: string | null;
  usage_process: string | null;
  usage_purpose: string | null;
  supplier: string | null;
  signal_word: string | null;
  kosha_chem_id: string | null;
  h_codes: string;
  p_codes: string;
  ghs_pictograms: string;
  physical_properties: string;
  emergency_response: string | null;
  domestic_regulations: string;
  composition: string;
  msds_date: string | null;
  msds_revision: string | null;
  original_file_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface ChemicalInput {
  name_ko: string;
  name_en?: string | null;
  cas_number?: string | null;
  manufacturer?: string | null;
  factory?: string | null;
  usage_process?: string | null;
  usage_purpose?: string | null;
  supplier?: string | null;
  signal_word?: string | null;
  kosha_chem_id?: string | null;
  h_codes?: string[];
  p_codes?: string[];
  ghs_pictograms?: string[];
  physical_properties?: PhysicalProperties;
  emergency_response?: EmergencyResponse | string | null;
  domestic_regulations?: DomesticRegulations;
  composition?: MsdsCompositionItem[];
  msds_date?: string | null;
  msds_revision?: string | null;
  original_file_path?: string | null;
}

export type LabelSize = 'small' | 'medium' | 'large';

export const LABEL_DIMENSIONS: Record<
  LabelSize,
  { width: number; height: number; label: string }
> = {
  small: { width: 60, height: 70, label: '소형 (60×70mm)' },
  medium: { width: 70, height: 100, label: '중형 (70×100mm)' },
  large: { width: 105, height: 148, label: '대형 (105×148mm)' },
};

export function parseJsonField<T>(value: string | null | unknown, fallback: T): T {
  if (value === null || value === undefined) return fallback;
  if (Array.isArray(value)) return value as T;
  if (typeof value === 'object') return value as T;

  const s = String(value).trim();
  if (!s) return fallback;

  try {
    const parsed = JSON.parse(s) as T;
    if (Array.isArray(parsed)) return parsed;
    return parsed;
  } catch {
    if (Array.isArray(fallback)) {
      return s
        .split(/[,;\n|]/)
        .map((x) => x.trim())
        .filter(Boolean) as T;
    }
    return fallback;
  }
}

export function chemicalToDisplay(chemical: Chemical) {
  const rawGhs = parseJsonField<string[]>(chemical.ghs_pictograms, []);
  return {
    ...chemical,
    h_codes: parseJsonField<string[]>(chemical.h_codes, []),
    p_codes: parseJsonField<string[]>(chemical.p_codes, []),
    ghs_pictograms: normalizeGhsList(rawGhs),
    physical_properties: parseJsonField<PhysicalProperties>(
      chemical.physical_properties,
      {}
    ),
    emergency_response: parseJsonField<EmergencyResponse | string>(
      chemical.emergency_response,
      {}
    ),
    domestic_regulations: compactRegulations(
      parseJsonField<DomesticRegulations>(chemical.domestic_regulations, {})
    ),
    composition: normalizeComposition(
      parseJsonField<MsdsCompositionItem[]>(chemical.composition, [])
    ),
  };
}
