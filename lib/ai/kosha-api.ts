import https from 'https';
import { parseStringPromise } from 'xml2js';
import { normalizeAnalysisResult } from '../ghs-codes';
import { parseCompositionFromKoshaSection } from '../composition';
import {
  compactRegulations,
  hasRegulationContent,
} from '../domestic-regulations';
import type {
  KoshaSearchResult,
  MsdsAnalysisResult,
  PhysicalProperties,
  EmergencyResponse,
} from '../types';

const BASE_URL = 'https://apis.data.go.kr/B552468/msdschem';

/** 섹션당 fetch 상한 (병렬 호출 시 전체 시간 단축) */
const KOSHA_FETCH_TIMEOUT_MS = 20_000;

const httpsAgent = new https.Agent({
  rejectUnauthorized: false,
  timeout: KOSHA_FETCH_TIMEOUT_MS,
});

const SEARCH_CND: Record<'name' | 'cas' | 'en', string> = {
  name: '0',
  cas: '1',
  en: '4',
};

type XmlRecord = Record<string, unknown>;

function getApiKey(): string {
  const key = process.env.KOSHA_API_KEY;
  if (!key) {
    throw new Error('KOSHA_API_KEY 환경변수가 설정되지 않았습니다.');
  }
  return key;
}

function asArray<T>(value: T | T[] | undefined | null): T[] {
  if (value === undefined || value === null) return [];
  return Array.isArray(value) ? value : [value];
}

function textValue(value: unknown): string {
  if (value === undefined || value === null) return '';
  if (typeof value === 'string' || typeof value === 'number') {
    return String(value).trim();
  }
  if (typeof value === 'object' && value !== null && '_' in value) {
    return String((value as { _: unknown })._).trim();
  }
  return '';
}

function getItemDetail(body: XmlRecord, code: string): string {
  const itemArr = getSectionItems(body);
  const codeNorm = code.trim().toUpperCase();

  const found = itemArr.find(
    (i) => textValue(i.msdsItemCode).trim().toUpperCase() === codeNorm
  );
  if (found) return textValue(found.itemDetail);

  const byPrefix = itemArr.find((i) =>
    textValue(i.msdsItemCode).trim().toUpperCase().startsWith(codeNorm)
  );
  return byPrefix ? textValue(byPrefix.itemDetail) : '';
}

function getItemDetailByName(body: XmlRecord, namePart: string): string {
  const itemArr = getSectionItems(body);
  const found = itemArr.find((i) =>
    textValue(i.msdsItemNameKor).includes(namePart)
  );
  return found ? textValue(found.itemDetail) : '';
}

function extractHCodes(raw: string): string[] {
  if (!raw) return [];
  const fromParts = raw
    .split('|')
    .map((s) => {
      const m = s.trim().match(/^(H\d{3}[A-Za-z]?)/);
      return m ? m[1].toUpperCase() : '';
    })
    .filter(Boolean);
  const fromText = raw.match(/\bH\d{3}[A-Za-z]?\b/gi) ?? [];
  return Array.from(
    new Set([...fromParts, ...fromText.map((m) => m.toUpperCase())])
  );
}

function extractPCodes(raw: string): string[] {
  if (!raw) return [];
  const fromParts = raw
    .split('|')
    .map((s) => {
      const m = s.trim().match(/^(P\d{3}(?:\+P\d{3})*)/);
      return m ? m[1].toUpperCase() : '';
    })
    .filter(Boolean);
  const fromText = raw.match(/\bP\d{3}(?:\+P\d{3})*\b/gi) ?? [];
  return Array.from(
    new Set([...fromParts, ...fromText.map((m) => m.toUpperCase())])
  );
}

function extractGhsFromDetail(raw: string): string[] {
  if (!raw) return [];
  return Array.from(
    new Set(
      raw
        .split('|')
        .map((s) => s.trim())
        .filter((s) => /GHS\d+/i.test(s))
        .map((s) => {
          const m = s.match(/GHS0?(\d{1,2})/i);
          if (!m) return '';
          const n = parseInt(m[1], 10);
          return n >= 1 && n <= 9 ? `GHS0${n}` : '';
        })
        .filter((s) => /^GHS0[1-9]$/.test(s))
    )
  );
}

function getItemsByCodePrefix(body: XmlRecord, prefix: string): XmlRecord[] {
  const items = body.items as XmlRecord | undefined;
  if (!items) return [];
  const itemArr = asArray((items.item ?? items) as unknown);
  return itemArr.filter((i) =>
    textValue((i as XmlRecord).msdsItemCode).startsWith(prefix)
  ) as XmlRecord[];
}

function getSectionItems(body: XmlRecord): XmlRecord[] {
  const items = body.items as XmlRecord | undefined;
  if (!items) return [];
  return asArray((items.item ?? items) as unknown) as XmlRecord[];
}

/** 공단 MSDS 15항(법적 규제현황) 항목 추출 */
function parseDomesticRegulationsFromSection(
  body: XmlRecord
): Record<string, string> {
  const regs: Record<string, string> = {};
  for (const item of getSectionItems(body)) {
    const name = textValue(item.msdsItemNameKor).trim();
    const detail = textValue(item.itemDetail).trim();
    if (!name || !hasRegulationContent(detail)) continue;
    regs[name] = detail;
  }
  return compactRegulations(regs);
}

async function fetchXml(
  endpoint: string,
  params: Record<string, string>
): Promise<XmlRecord> {
  const url = new URL(`${BASE_URL}/${endpoint}`);
  url.searchParams.set('serviceKey', getApiKey());
  for (const [k, v] of Object.entries(params)) {
    if (v) url.searchParams.set(k, v);
  }

  const res = await fetch(url.toString(), {
    cache: 'no-store',
    signal: AbortSignal.timeout(KOSHA_FETCH_TIMEOUT_MS),
    // @ts-expect-error Node https agent (node-fetch 호환)
    agent: httpsAgent,
  });
  const xml = await res.text();

  if (!res.ok) {
    throw new Error(`공단 API 오류 (${res.status})`);
  }

  const parsed = (await parseStringPromise(xml, {
    explicitArray: false,
    trim: true,
    normalizeTags: false,
  })) as XmlRecord;

  const header = (parsed.response as XmlRecord)?.header as XmlRecord | undefined;
  const resultCode = textValue(header?.resultCode);
  if (resultCode && resultCode !== '00') {
    const msg = textValue(header?.resultMsg) || '공단 API 응답 오류';
    throw new Error(msg);
  }

  return parsed;
}

function getBody(parsed: XmlRecord): XmlRecord {
  const response = parsed.response as XmlRecord | undefined;
  return (response?.body as XmlRecord) ?? {};
}

export async function searchChemicals(
  keyword: string,
  searchType: 'name' | 'cas' | 'en' = 'name'
): Promise<KoshaSearchResult[]> {
  const q = keyword.trim();
  if (!q) return [];

  const parsed = await fetchXml('getChemList', {
    searchWrd: q,
    searchCnd: SEARCH_CND[searchType],
    numOfRows: '20',
    pageNo: '1',
  });

  const body = getBody(parsed);
  const totalCount = Number(textValue(body.totalCount) || 0);
  const items = asArray(
    (body.items as XmlRecord | undefined)?.item ??
      (body.items as XmlRecord | undefined)
  );

  return items
    .map((item) => {
      const row = item as XmlRecord;
      const chemId = textValue(row.chemId ?? row.chemid ?? row.ChemId);
      if (!chemId) return null;
      return {
        chemId,
        nameKo: textValue(
          row.chemNameKor ?? row.chemnamekor ?? row.chemNameKo ?? row.국문명
        ),
        nameEn:
          textValue(
            row.chemNameEng ?? row.chemnameeng ?? row.chemNameEn ?? row.영문명
          ) || null,
        casNo: textValue(row.casNo ?? row.casno ?? row.CASNo) || null,
        totalCount,
      };
    })
    .filter((x): x is KoshaSearchResult => x !== null);
}

async function fetchChemDetailSection(
  endpoint: string,
  chemId: string
): Promise<XmlRecord> {
  const parsed = await fetchXml(endpoint, { chemId });
  return getBody(parsed);
}

async function safeSection(
  endpoint: string,
  chemId: string
): Promise<XmlRecord> {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      return await fetchChemDetailSection(endpoint, chemId);
    } catch (e) {
      console.warn(
        `[KOSHA] ${endpoint} 시도 ${attempt} 실패:`,
        e instanceof Error ? e.message : e
      );
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 400));
      }
    }
  }
  return {};
}

export async function debugGetRawSections(chemId: string) {
  const id = chemId.trim();
  const [d01, d02, d09, d16] = await Promise.all([
    safeSection('getChemDetail01', id),
    safeSection('getChemDetail02', id),
    safeSection('getChemDetail09', id),
    safeSection('getChemDetail16', id),
  ]);
  return { d01, d02, d09, d16 };
}

const KOSHA_SECTION_ENDPOINTS = [
  'getChemDetail01',
  'getChemDetail02',
  'getChemDetail03',
  'getChemDetail04',
  'getChemDetail09',
  'getChemDetail15',
  'getChemDetail16',
] as const;

async function fetchAllKoshaSections(
  chemId: string
): Promise<XmlRecord[]> {
  if (process.env.KOSHA_SEQUENTIAL === '1') {
    const sections: XmlRecord[] = [];
    for (const endpoint of KOSHA_SECTION_ENDPOINTS) {
      sections.push(await safeSection(endpoint, chemId));
    }
    return sections;
  }
  return Promise.all(
    KOSHA_SECTION_ENDPOINTS.map((endpoint) => safeSection(endpoint, chemId))
  );
}

export async function getChemDetail(chemId: string): Promise<MsdsAnalysisResult> {
  const id = chemId.trim();
  if (!id) throw new Error('chemId가 필요합니다.');

  const [d01, d02, d03, d04, d09, d15, d16] =
    await fetchAllKoshaSections(id);
  const domestic_regulations = parseDomesticRegulationsFromSection(d15);
  const composition = parseCompositionFromKoshaSection(
    d03,
    getSectionItems,
    textValue
  );

  const name_ko = getItemDetail(d01, 'A02') || null;
  const name_en = getItemDetail(d03, 'C0204') || null;
  const cas_number =
    getItemDetail(d03, 'C0206') ||
    composition[0]?.cas_number ||
    null;

  const manufacturer = getItemDetail(d01, 'A0602') || null;
  const supplier = getItemDetail(d01, 'A0602') || null;

  const signal_word_raw =
    getItemDetail(d02, 'B0404') || getItemDetailByName(d02, '신호어');
  const signal_word = signal_word_raw.includes('위험')
    ? '위험'
    : signal_word_raw.includes('경고')
      ? '경고'
      : null;

  const pictogramRaw =
    getItemDetail(d02, 'B0402') || getItemDetailByName(d02, '그림문자');
  const ghs_pictograms = extractGhsFromDetail(pictogramRaw);

  const hRaw =
    getItemDetail(d02, 'B0406') || getItemDetailByName(d02, '유해');
  const h_codes = extractHCodes(hRaw);

  const pRaw = [
    getItemDetail(d02, 'B040802'),
    getItemDetail(d02, 'B040804'),
    getItemDetail(d02, 'B040806'),
    getItemDetail(d02, 'B040808'),
    getItemDetailByName(d02, '예방'),
  ]
    .filter(Boolean)
    .join('|');
  const p_codes = extractPCodes(pRaw);

  const physical_properties: PhysicalProperties = {
    appearance:
      [getItemDetail(d09, 'I0202'), getItemDetail(d09, 'I0204')]
        .filter(Boolean)
        .join(', ') || undefined,
    odor: getItemDetail(d09, 'I04') || undefined,
    ph: getItemDetail(d09, 'I08') || undefined,
    melting_point: getItemDetail(d09, 'I10') || undefined,
    boiling_point: getItemDetail(d09, 'I12') || undefined,
    flash_point: getItemDetail(d09, 'I14') || undefined,
    vapor_pressure: getItemDetail(d09, 'I22') || undefined,
    solubility: getItemDetail(d09, 'I24') || undefined,
    density: getItemDetail(d09, 'I28') || undefined,
  };

  (Object.keys(physical_properties) as (keyof PhysicalProperties)[]).forEach(
    (k) => {
      if (!physical_properties[k]) {
        delete physical_properties[k];
      }
    }
  );

  const d04Items = getSectionItems(d04);

  function findEmergency(keyword: string): string | undefined {
    const found = d04Items.find((i) =>
      textValue(i.msdsItemNameKor).includes(keyword)
    );
    const val = found ? textValue(found.itemDetail) : '';
    return val && val !== '자료없음' ? val : undefined;
  }

  const emergency_response: EmergencyResponse = {
    inhalation: findEmergency('흡입'),
    skin: findEmergency('피부'),
    eyes: findEmergency('눈'),
    ingestion: findEmergency('섭취'),
  };
  const hasEmergency = Object.values(emergency_response).some(Boolean);

  const msds_date = getItemDetail(d16, 'P04') || null;
  const msds_revision = getItemDetail(d16, 'P0604') || null;

  return normalizeAnalysisResult({
    name_ko,
    name_en,
    cas_number,
    manufacturer,
    supplier,
    signal_word,
    h_codes,
    p_codes,
    ghs_pictograms,
    physical_properties,
    emergency_response: hasEmergency ? emergency_response : null,
    domestic_regulations,
    composition,
    msds_date,
    msds_revision,
  });
}
