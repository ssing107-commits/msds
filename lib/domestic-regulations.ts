/** MSDS 15항(법적 규제현황) 등 국내 법규별 해당 내용 — 해당 없는 항목은 저장·표시하지 않음 */
export type DomesticRegulations = Record<string, string>;

const SKIP_PATTERN =
  /^(해당\s*없음|해당\s*사항\s*없음|없음|자료\s*없음|n\/a|na|미해당|비해당|-+|\.)$/i;

/** 공단·MSDS 항목명 → 대시보드 짧은 표기 */
export const LAW_SHORT_LABELS: Record<string, string> = {
  화학물질관리법: '화관법',
  '화학물질의 등록 및 평가 등에 관한 법률': 'K-REACH',
  '화학물질등록평가법': 'K-REACH',
  산업안전보건법: '산안법',
  위험물안전관리법: '위험물',
  폐기물관리법: '폐기물',
  대기환경보전법: '대기',
  '수질 및 수생태계 보전에 관한 법률': '수질',
  '고압가스 안전관리법': '고압가스',
  '잔류성유기오염물질 관리법': '잔류성유기',
};

export function hasRegulationContent(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  const s = String(value).trim();
  if (!s) return false;
  if (SKIP_PATTERN.test(s)) return false;
  if (/^해당\s*없음/i.test(s)) return false;
  return true;
}

export function compactRegulations(
  raw: DomesticRegulations | null | undefined
): DomesticRegulations {
  if (!raw || typeof raw !== 'object') return {};
  const out: DomesticRegulations = {};
  for (const [law, detail] of Object.entries(raw)) {
    const key = law.trim();
    if (!key || !hasRegulationContent(detail)) continue;
    out[key] = String(detail).trim();
  }
  return out;
}

export function getRegulationEntries(
  raw: DomesticRegulations | null | undefined
): [string, string][] {
  return Object.entries(compactRegulations(raw));
}

export function shortLawLabel(lawName: string): string {
  for (const [key, short] of Object.entries(LAW_SHORT_LABELS)) {
    if (lawName.includes(key)) return short;
  }
  if (lawName.length > 12) return `${lawName.slice(0, 11)}…`;
  return lawName;
}

export function regulationLawNames(
  raw: DomesticRegulations | null | undefined
): string[] {
  return getRegulationEntries(raw).map(([law]) => shortLawLabel(law));
}

/** AI/공단 혼합 객체를 국내 법규 맵으로 정규화 */
export function normalizeDomesticRegulations(
  value: unknown
): DomesticRegulations {
  if (!value || typeof value !== 'object') return {};
  return compactRegulations(value as DomesticRegulations);
}
