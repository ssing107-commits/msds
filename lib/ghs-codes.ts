import { normalizeComposition } from './composition';
import { normalizeDomesticRegulations } from './domestic-regulations';
import type { MsdsAnalysisResult } from './types';

/** GHS01~GHS09 픽토그램 코드 정규화 (GHS08 등 두 자리 번호 지원) */
export function normalizeGhsPictogramCode(code: string): string {
  const cleaned = code.toUpperCase().replace(/\s/g, '').replace(/\.GIF$/, '');
  const m = cleaned.match(/GHS0?(\d{1,2})/);
  if (m) {
    const n = parseInt(m[1], 10);
    if (n >= 1 && n <= 9) return `GHS0${n}`;
  }
  const bare = cleaned.match(/^(\d{1,2})$/);
  if (bare) {
    const n = parseInt(bare[1], 10);
    if (n >= 1 && n <= 9) return `GHS0${n}`;
  }
  return cleaned;
}

export function normalizeGhsList(codes: string[]): string[] {
  return Array.from(
    new Set(
      codes
        .map((code) => normalizeGhsPictogramCode(code))
        .filter((c) => /^GHS0[1-9]$/.test(c))
    )
  );
}

function toStringParts(value: unknown): string[] {
  if (value === null || value === undefined) return [];
  if (Array.isArray(value)) {
    return value.flatMap((item) => {
      if (typeof item === 'string' || typeof item === 'number') {
        return [String(item)];
      }
      if (item && typeof item === 'object') {
        const row = item as Record<string, unknown>;
        const code = row.code ?? row.h_code ?? row.p_code ?? row.ghs;
        if (code) return [String(code)];
        return [JSON.stringify(item)];
      }
      return [];
    });
  }
  if (typeof value === 'string' || typeof value === 'number') {
    return [String(value)];
  }
  return [];
}

function extractHCodes(...parts: string[]): string[] {
  const all: string[] = [];
  for (const p of parts) {
    const matches = p.match(/\bH\d{3}[A-Za-z]?\b/gi) ?? [];
    all.push(...matches.map((m) => m.toUpperCase()));
  }
  return Array.from(new Set(all));
}

function extractPCodes(...parts: string[]): string[] {
  const all: string[] = [];
  for (const p of parts) {
    const matches = p.match(/\bP\d{3}(?:\+P\d{3})*\b/gi) ?? [];
    all.push(...matches.map((m) => m.toUpperCase()));
  }
  return Array.from(new Set(all));
}

function extractGhsPictograms(...parts: string[]): string[] {
  const codes: string[] = [];
  for (const p of parts) {
    const re = /GHS\s*0?(\d{1,2})/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(p)) !== null) {
      const n = parseInt(m[1], 10);
      if (n >= 1 && n <= 9) codes.push(`GHS0${n}`);
    }
    if (/^\d{1,2}$/.test(p.trim())) {
      const n = Number(p.trim());
      if (n >= 1 && n <= 9) codes.push(`GHS0${n}`);
    }
  }
  return normalizeGhsList(codes);
}

/** Claude/KOSHA 등 다양한 형식의 분석 결과를 라벨·DB용으로 정규화 */
export function normalizeAnalysisResult(
  parsed: Partial<MsdsAnalysisResult>
): MsdsAnalysisResult {
  const hParts = toStringParts(parsed.h_codes);
  const pParts = toStringParts(parsed.p_codes);
  const ghsParts = toStringParts(parsed.ghs_pictograms);

  const scanBlob = JSON.stringify(parsed);
  const h_codes = extractHCodes(...hParts, scanBlob);
  const p_codes = extractPCodes(...pParts, scanBlob);
  const ghs_pictograms = extractGhsPictograms(...ghsParts, scanBlob);

  return {
    name_ko: parsed.name_ko ?? null,
    name_en: parsed.name_en ?? null,
    cas_number: parsed.cas_number ?? null,
    manufacturer: parsed.manufacturer ?? null,
    factory: parsed.factory ?? null,
    usage_process: parsed.usage_process ?? null,
    usage_purpose: parsed.usage_purpose ?? null,
    supplier: parsed.supplier ?? null,
    signal_word: parsed.signal_word ?? null,
    h_codes,
    p_codes,
    ghs_pictograms,
    physical_properties: parsed.physical_properties ?? {},
    emergency_response: parsed.emergency_response ?? null,
    domestic_regulations: normalizeDomesticRegulations(
      parsed.domestic_regulations
    ),
    composition: normalizeComposition(parsed.composition),
    msds_date: parsed.msds_date ?? null,
    msds_revision: parsed.msds_revision ?? null,
  };
}
