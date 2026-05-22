import type { LabelSize } from '@/lib/types';
import { LABEL_SCALE, type LabelScale } from './label-config';

export interface LabelTypography {
  scale: LabelScale;
  bodyPt: number;
  sectionTitlePt: number;
  titlePt: number;
  footerPt: number;
  signalPt: number;
  pictogramMm: number;
  headerQrMm: number;
  headerStacked: boolean;
  headerHeightMm: number;
  footerHeightMm: number;
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/** 섹션(유해위험/예방조치) 항목이 이 줄 수를 넘으면 본문 글자 2pt 축소 */
export const SECTION_LINE_SHRINK_THRESHOLD = 15;
export const SECTION_LINE_SHRINK_PT = 2;

export function minBodyPt(size: LabelSize): number {
  return size === 'small' ? 3.5 : size === 'medium' ? 4 : 4.5;
}

/** 섹션별 줄(항목) 수에 따른 본문 pt (15줄 초과 시 -2pt) */
export function bodyPtForSection(
  baseBodyPt: number,
  lineCount: number,
  size: LabelSize
): number {
  if (lineCount > SECTION_LINE_SHRINK_THRESHOLD) {
    return clamp(baseBodyPt - SECTION_LINE_SHRINK_PT, minBodyPt(size), baseBodyPt);
  }
  return baseBodyPt;
}

export function computeLabelTypography(
  size: LabelSize,
  _hCount: number,
  _pCount: number,
  pictogramCount: number
): LabelTypography {
  const scale = LABEL_SCALE[size];
  const bodyPt = scale.bodyPt;

  let pictogramMm = scale.pictogramMm;
  if (pictogramCount >= 4) pictogramMm *= 0.75;
  else if (pictogramCount >= 3) pictogramMm *= 0.85;

  /** 소형도 제품명·QR·신호어를 한 줄에 배치해 상단 여백 최소화 */
  const headerStacked = false;
  const headerHeightMm =
    size === 'small'
      ? Math.max(scale.headerQrMm + 1.2, 7)
      : Math.max(scale.headerQrMm + 1.5, 7.5);
  const footerHeightMm = size === 'small' ? 10 : size === 'medium' ? 11 : 12;

  return {
    scale,
    bodyPt,
    sectionTitlePt: scale.sectionTitlePt,
    titlePt: scale.titlePt,
    footerPt: scale.footerPt,
    signalPt: scale.signalPt,
    pictogramMm,
    headerQrMm: scale.headerQrMm,
    headerStacked,
    headerHeightMm,
    footerHeightMm,
  };
}
