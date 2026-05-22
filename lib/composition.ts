/** MSDS 3항 구성성분 (화학물질명·CAS·함유량 등) */
export interface MsdsCompositionItem {
  name_ko: string | null;
  synonyms: string | null;
  cas_number: string | null;
  identification_no: string | null;
  content_percent: string | null;
}

const SKIP_VALUE =
  /^(해당\s*없음|해당\s*사항\s*없음|없음|자료\s*없음|n\/a|na|-+|\.)$/i;

/** C02 + 필드번호(2자리) → 필드 키 (공단 MSDS 3항) */
const KOSHA_FIELD_BY_CODE: Record<string, keyof MsdsCompositionItem> = {
  '02': 'name_ko',
  '03': 'synonyms',
  '04': 'name_ko', // 일부 데이터는 영문명 칸에 국문명이 들어옴 → name_ko 보조
  '06': 'cas_number',
  '08': 'identification_no',
  '10': 'content_percent',
  '12': 'content_percent',
};

function cleanValue(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const s = String(value).trim();
  if (!s || SKIP_VALUE.test(s)) return null;
  if (/^해당\s*없음/i.test(s)) return null;
  return s;
}

function hasComponentData(item: MsdsCompositionItem): boolean {
  return !!(
    item.name_ko ||
    item.cas_number ||
    item.content_percent ||
    item.identification_no
  );
}

function mergeField(
  target: MsdsCompositionItem,
  key: keyof MsdsCompositionItem,
  value: string | null
) {
  if (!value) return;
  const cur = target[key];
  if (!cur) {
    target[key] = value;
    return;
  }
  if (key === 'name_ko' && cur !== value) {
    // C0204 등 보조 소스는 기존 국문명이 없을 때만
    return;
  }
  if (cur !== value && key !== 'name_ko') {
    target[key] = value;
  }
}

function fieldKeyFromItemName(nameKor: string): keyof MsdsCompositionItem | null {
  const n = nameKor.trim();
  if (/화학물질명|성분명|화학물질\s*명칭/i.test(n)) return 'name_ko';
  if (/관용명|이명|동의어/i.test(n)) return 'synonyms';
  if (/^CAS|cas\s*번호/i.test(n)) return 'cas_number';
  if (/식별번호|KE[-\s]?|등록번호/i.test(n)) return 'identification_no';
  if (/함유량|함유율|농도/i.test(n)) return 'content_percent';
  return null;
}

function splitParts(raw: string): string[] {
  return raw
    .split('|')
    .map((s) => s.trim())
    .filter((s) => s && !SKIP_VALUE.test(s));
}

/** 공단 XML 3항 → 구성성분 행 목록 */
export function parseCompositionFromKoshaSection(
  body: Record<string, unknown>,
  getSectionItems: (b: Record<string, unknown>) => Record<string, unknown>[],
  textValue: (v: unknown) => string
): MsdsCompositionItem[] {
  const items = getSectionItems(body).filter((i) =>
    textValue(i.msdsItemCode).toUpperCase().startsWith('C02')
  );

  const rowMap = new Map<string, MsdsCompositionItem>();
  const flatByField = new Map<string, string[]>();

  for (const item of items) {
    const code = textValue(item.msdsItemCode).toUpperCase().trim();
    const detail = cleanValue(textValue(item.itemDetail));
    if (!detail) continue;

    const nameKor = textValue(item.msdsItemNameKor);

    const indexed = code.match(/^C02(\d{2})(\d{2})$/);
    if (indexed) {
      const fieldId = indexed[1];
      const rowId = indexed[2];
      const key = KOSHA_FIELD_BY_CODE[fieldId] ?? fieldKeyFromItemName(nameKor);
      if (!key) continue;
      const row = rowMap.get(rowId) ?? {
        name_ko: null,
        synonyms: null,
        cas_number: null,
        identification_no: null,
        content_percent: null,
      };
      mergeField(row, key, detail);
      rowMap.set(rowId, row);
      continue;
    }

    const flat = code.match(/^C02(\d{2})$/);
    if (flat) {
      const fieldId = flat[1];
      const parts = splitParts(detail);
      if (parts.length > 1) {
        flatByField.set(fieldId, parts);
      } else {
        const key =
          KOSHA_FIELD_BY_CODE[fieldId] ?? fieldKeyFromItemName(nameKor);
        if (!key) continue;
        const rowId = '0';
        const row = rowMap.get(rowId) ?? {
          name_ko: null,
          synonyms: null,
          cas_number: null,
          identification_no: null,
          content_percent: null,
        };
        mergeField(row, key, detail);
        rowMap.set(rowId, row);
      }
      continue;
    }

    const key = fieldKeyFromItemName(nameKor);
    if (key) {
      const rowId = '0';
      const row = rowMap.get(rowId) ?? {
        name_ko: null,
        synonyms: null,
        cas_number: null,
        identification_no: null,
        content_percent: null,
      };
      mergeField(row, key, detail);
      rowMap.set(rowId, row);
    }
  }

  if (flatByField.size > 0) {
    const maxLen = Math.max(
      ...Array.from(flatByField.values()).map((a) => a.length),
      0
    );
    for (let i = 0; i < maxLen; i++) {
      const rowId = String(i + 1).padStart(2, '0');
      const row: MsdsCompositionItem = {
        name_ko: null,
        synonyms: null,
        cas_number: null,
        identification_no: null,
        content_percent: null,
      };
      for (const [fieldId, parts] of Array.from(flatByField.entries())) {
        const key = KOSHA_FIELD_BY_CODE[fieldId];
        if (!key || !parts[i]) continue;
        mergeField(row, key, cleanValue(parts[i]));
      }
      if (hasComponentData(row)) rowMap.set(rowId, row);
    }
  }

  const rows = Array.from(rowMap.entries())
    .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
    .map(([, row]) => row)
    .filter(hasComponentData);

  return normalizeComposition(rows);
}

export function normalizeComposition(
  raw: MsdsCompositionItem[] | null | undefined
): MsdsCompositionItem[] {
  if (!Array.isArray(raw)) return [];

  const out: MsdsCompositionItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const row: MsdsCompositionItem = {
      name_ko: cleanValue(item.name_ko),
      synonyms: cleanValue(item.synonyms),
      cas_number: cleanValue(item.cas_number),
      identification_no: cleanValue(item.identification_no),
      content_percent: cleanValue(item.content_percent),
    };
    if (hasComponentData(row)) out.push(row);
  }
  return out;
}

export function compositionSummary(
  items: MsdsCompositionItem[] | null | undefined
): string {
  const list = normalizeComposition(items);
  if (!list.length) return '';
  const first = list[0].name_ko || list[0].cas_number || '';
  if (list.length === 1) return first;
  return `${first} 외 ${list.length - 1}종`;
}
