import type { MsdsAnalysisResult } from '../types';
import { normalizeGhsPictogramCode } from '../ghs-codes';

export {
  normalizeGhsPictogramCode,
  normalizeGhsList,
  normalizeAnalysisResult,
} from '../ghs-codes';

export const MSDS_SYSTEM_PROMPT = `당신은 MSDS(물질안전보건자료) 전문 분석가입니다.
업로드된 문서에서 다음 항목을 정확히 추출하여 반드시 JSON 형식으로만 응답하세요.
문서에 해당 항목이 없으면 null로 표시하세요.
다른 설명 없이 JSON만 출력하세요.

반환 JSON 스키마:
{
  "name_ko": "화학물질명 국문",
  "name_en": "화학물질명 영문",
  "cas_number": "CAS 번호",
  "manufacturer": "제조사",
  "supplier": "공급자",
  "signal_word": "위험 또는 경고",
  "h_codes": ["H301", "H311"],
  "p_codes": ["P260", "P264"],
  "ghs_pictograms": ["GHS01", "GHS06"],
  "physical_properties": {
    "boiling_point": "끓는점",
    "flash_point": "인화점",
    "density": "밀도",
    "melting_point": "녹는점",
    "vapor_pressure": "증기압",
    "solubility": "용해도",
    "appearance": "외관",
    "odor": "냄새",
    "ph": "pH"
  },
  "emergency_response": {
    "inhalation": "흡입 시",
    "skin": "피부 접촉 시",
    "eyes": "눈 접촉 시",
    "ingestion": "섭취 시",
    "general": "일반 응급조치"
  },
  "msds_date": "MSDS 작성일",
  "msds_revision": "개정일",
  "composition": [
    {
      "name_ko": "화학물질명",
      "synonyms": "관용명 및 이명 (없으면 null)",
      "cas_number": "CAS 번호",
      "identification_no": "식별번호(KE 등)",
      "content_percent": "함유량 예: 10 - 20"
    }
  ],
  "domestic_regulations": {
    "화학물질관리법": "해당 시 규제·지정 내용만",
    "화학물질의 등록 및 평가 등에 관한 법률": "K-REACH 해당 내용",
    "산업안전보건법": "노출기준·허용농도 등",
    "위험물안전관리법": "위험물 분류·지정",
    "대기환경보전법": "해당 시",
    "수질 및 수생태계 보전에 관한 법률": "해당 시",
    "고압가스 안전관리법": "해당 시"
  }
}

composition은 MSDS 3항(구성성분의 명칭 및 함유량) 표에서 성분별로 모두 추출하세요.
단일 물질이면 배열에 1개, 혼합물이면 성분 수만큼 객체를 넣으세요.
「보고수준보다 낮은 기타성분」 등도 표에 있으면 포함합니다.

domestic_regulations는 MSDS 15항(법적 규제현황) 및 국내 관련 법규만 추출하세요.
「해당없음」「없음」「자료없음」「-」 등 비해당 항목은 키 자체를 넣지 마세요.
해당하는 법규만 법률명을 키로, 구체적 규제·분류·지정 내용을 값으로 넣으세요.

ghs_pictograms는 반드시 GHS01~GHS09 형식 배열로 표기하세요 (예: ["GHS02","GHS07"]).
h_codes, p_codes는 문서·그림문자·표에서 보이는 모든 코드를 빠짐없이 배열로 추출하세요 (예: ["H225","H319"]).
코드만 추출하고 설명 문장은 넣지 마세요.
PDF/이미지의 GHS 픽토그램(마름모 그림)도 반드시 식별하여 ghs_pictograms에 포함하세요.`;

export function buildUserMessage(extractedText: string): string {
  return `다음은 MSDS 문서에서 추출한 텍스트입니다. 위 스키마에 맞는 JSON만 반환하세요.

--- MSDS 텍스트 시작 ---
${extractedText.slice(0, 80000)}
--- MSDS 텍스트 끝 ---`;
}

export async function extractTextFromPdf(buffer: Buffer): Promise<string> {
  const pdfParse = (await import('pdf-parse')).default;
  const data = await pdfParse(buffer);
  return data.text || '';
}

export function getMediaType(
  filename: string
): 'application/pdf' | 'image/jpeg' | 'image/png' | null {
  const lower = filename.toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.png')) return 'image/png';
  return null;
}

/** @deprecated 픽토그램은 normalizeGhsPictogramCode (@/lib/ghs-codes) 사용 */
export function normalizeGhsCode(code: string): string {
  return normalizeGhsPictogramCode(code);
}

export function validateAnalysisResult(
  result: MsdsAnalysisResult
): string[] {
  const errors: string[] = [];
  if (!result.name_ko) {
    errors.push('화학물질명(국문)은 필수입니다.');
  }
  return errors;
}
