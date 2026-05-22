'use client';

import type { MsdsAnalysisResult } from '@/lib/types';
import {
  normalizeComposition,
  type MsdsCompositionItem,
} from '@/lib/composition';
import { normalizeDomesticRegulations } from '@/lib/domestic-regulations';

export interface ChemicalFormData {
  name_ko: string;
  name_en: string;
  cas_number: string;
  manufacturer: string;
  factory: string;
  usage_process: string;
  usage_purpose: string;
  supplier: string;
  signal_word: string;
  h_codes: string;
  p_codes: string;
  ghs_pictograms: string;
  physical_properties: string;
  emergency_response: string;
  domestic_regulations: string;
  composition: string;
  msds_date: string;
  msds_revision: string;
}

export const EMPTY_CHEMICAL_FORM: ChemicalFormData = {
  name_ko: '',
  name_en: '',
  cas_number: '',
  manufacturer: '',
  factory: '',
  usage_process: '',
  usage_purpose: '',
  supplier: '',
  signal_word: '',
  h_codes: '',
  p_codes: '',
  ghs_pictograms: '',
  physical_properties: '{}',
  emergency_response: '{}',
  domestic_regulations: '{}',
  composition: '[]',
  msds_date: '',
  msds_revision: '',
};

export function validateSiteFields(form: ChemicalFormData): string | null {
  if (!form.factory.trim()) return '공장은 필수입니다.';
  if (!form.usage_process.trim()) return '사용공정은 필수입니다.';
  if (!form.usage_purpose.trim()) return '용도는 필수입니다.';
  return null;
}

export function analysisToFormData(
  analysis: MsdsAnalysisResult,
  site?: Partial<Pick<ChemicalFormData, 'factory' | 'usage_process' | 'usage_purpose'>>
): ChemicalFormData {
  return {
    ...EMPTY_CHEMICAL_FORM,
    name_ko: analysis.name_ko || '',
    name_en: analysis.name_en || '',
    cas_number: analysis.cas_number || '',
    manufacturer: analysis.manufacturer || '',
    factory: site?.factory ?? '',
    usage_process: site?.usage_process ?? '',
    usage_purpose: site?.usage_purpose ?? '',
    supplier: analysis.supplier || '',
    signal_word: analysis.signal_word || '',
    h_codes: (analysis.h_codes || []).join(', '),
    p_codes: (analysis.p_codes || []).join(', '),
    ghs_pictograms: (analysis.ghs_pictograms || []).join(', '),
    physical_properties: JSON.stringify(
      analysis.physical_properties || {},
      null,
      2
    ),
    emergency_response:
      typeof analysis.emergency_response === 'object'
        ? JSON.stringify(analysis.emergency_response, null, 2)
        : String(analysis.emergency_response || ''),
    msds_date: analysis.msds_date || '',
    msds_revision: analysis.msds_revision || '',
    domestic_regulations: JSON.stringify(
      normalizeDomesticRegulations(analysis.domestic_regulations),
      null,
      2
    ),
    composition: JSON.stringify(
      normalizeComposition(analysis.composition),
      null,
      2
    ),
  };
}

export function formDataToPayload(
  form: ChemicalFormData,
  filePath?: string,
  koshaChemId?: string | null
) {
  const parseList = (s: string) => {
    const parts = s
      .split(/[,;\n|]/)
      .map((x) => x.trim())
      .filter(Boolean);
    const codes: string[] = [];
    for (const p of parts) {
      const h = p.match(/\bH\d{3}[A-Za-z]?\b/i);
      const pc = p.match(/\bP\d{3}(?:\+P\d{3})*\b/i);
      const g = p.match(/GHS\s*0?(\d{1,2})/i);
      if (h) codes.push(h[0].toUpperCase());
      else if (pc) codes.push(pc[0].toUpperCase());
      else if (g) {
        const n = parseInt(g[1], 10);
        if (n >= 1 && n <= 9) codes.push(`GHS0${n}`);
      }
      else codes.push(p);
    }
    return Array.from(new Set(codes));
  };

  let physical_properties = {};
  let emergency_response: Record<string, string> | string = {};

  try {
    physical_properties = JSON.parse(form.physical_properties || '{}');
  } catch {
    physical_properties = { note: form.physical_properties };
  }

  try {
    emergency_response = JSON.parse(form.emergency_response || '{}');
  } catch {
    emergency_response = form.emergency_response;
  }

  let domestic_regulations = {};
  try {
    domestic_regulations = normalizeDomesticRegulations(
      JSON.parse(form.domestic_regulations || '{}')
    );
  } catch {
    domestic_regulations = {};
  }

  let composition: MsdsCompositionItem[] = [];
  try {
    composition = normalizeComposition(
      JSON.parse(form.composition || '[]')
    );
  } catch {
    composition = [];
  }

  return {
    name_ko: form.name_ko,
    name_en: form.name_en || null,
    cas_number: form.cas_number || null,
    manufacturer: form.manufacturer || null,
    factory: form.factory.trim(),
    usage_process: form.usage_process.trim(),
    usage_purpose: form.usage_purpose.trim(),
    supplier: form.supplier || null,
    signal_word: form.signal_word || null,
    h_codes: parseList(form.h_codes),
    p_codes: parseList(form.p_codes),
    ghs_pictograms: parseList(form.ghs_pictograms),
    physical_properties,
    emergency_response,
    domestic_regulations,
    composition,
    msds_date: form.msds_date || null,
    msds_revision: form.msds_revision || null,
    original_file_path: filePath || null,
    kosha_chem_id: koshaChemId || null,
  };
}

interface ChemicalFormProps {
  data: ChemicalFormData;
  onChange: (data: ChemicalFormData) => void;
  readOnly?: boolean;
  /** 등록 시 공장·공정·용도 필수 표시 */
  requireSiteFields?: boolean;
}

export default function ChemicalForm({
  data,
  onChange,
  readOnly = false,
  requireSiteFields = false,
}: ChemicalFormProps) {
  const update = (field: keyof ChemicalFormData, value: string) => {
    onChange({ ...data, [field]: value });
  };

  const siteFields: {
    key: keyof ChemicalFormData;
    label: string;
    required?: boolean;
  }[] = [
    { key: 'factory', label: '공장', required: requireSiteFields },
    { key: 'usage_process', label: '사용공정', required: requireSiteFields },
    { key: 'usage_purpose', label: '용도', required: requireSiteFields },
  ];

  const fields: { key: keyof ChemicalFormData; label: string; rows?: number }[] = [
    { key: 'name_ko', label: '화학물질명 (국문) *' },
    { key: 'name_en', label: '화학물질명 (영문)' },
    { key: 'cas_number', label: 'CAS 번호' },
    { key: 'manufacturer', label: '제조사' },
    { key: 'supplier', label: '공급자' },
    { key: 'signal_word', label: '신호어 (위험/경고)' },
    { key: 'h_codes', label: '유해위험문구 (H-code, 쉼표 구분)' },
    { key: 'p_codes', label: '예방조치문구 (P-code, 쉼표 구분)' },
    { key: 'ghs_pictograms', label: 'GHS 픽토그램 (GHS01~09, 쉼표 구분)' },
    { key: 'msds_date', label: 'MSDS 작성일' },
    { key: 'msds_revision', label: '개정일' },
    { key: 'physical_properties', label: '물리화학적 특성 (JSON)', rows: 4 },
    { key: 'emergency_response', label: '응급처치 (JSON)', rows: 4 },
    {
      key: 'domestic_regulations',
      label: '국내 법규 (15항, JSON — 해당 항목만)',
      rows: 5,
    },
    {
      key: 'composition',
      label: '구성성분 (3항, JSON 배열)',
      rows: 6,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-primary-900 mb-3">
          사업장 정보{requireSiteFields ? ' (필수)' : ''}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {siteFields.map(({ key, label, required }) => (
            <div key={key}>
              <label className="label-text">
                {label}
                {required ? ' *' : ''}
              </label>
              <input
                type="text"
                className="input-field"
                value={data[key]}
                onChange={(e) => update(key, e.target.value)}
                readOnly={readOnly}
                required={required}
              />
            </div>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-primary-900 mb-3">
          MSDS 정보
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {fields.map(({ key, label, rows }) => (
            <div key={key} className={rows ? 'md:col-span-2' : ''}>
              <label className="label-text">{label}</label>
              {rows ? (
                <textarea
                  className="input-field font-mono text-xs"
                  rows={rows}
                  value={data[key]}
                  onChange={(e) => update(key, e.target.value)}
                  readOnly={readOnly}
                />
              ) : (
                <input
                  type="text"
                  className="input-field"
                  value={data[key]}
                  onChange={(e) => update(key, e.target.value)}
                  readOnly={readOnly}
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
