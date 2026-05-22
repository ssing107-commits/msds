import type { LabelSize } from '@/lib/types';

export const LABELS_PER_A4: Record<
  LabelSize,
  { count: number; cols: number; rows: number; description: string }
> = {
  small: { count: 9, cols: 3, rows: 3, description: 'A4 1장당 9개 (3×3, 60×70mm)' },
  medium: { count: 4, cols: 2, rows: 2, description: 'A4 1장당 4개 (2×2)' },
  large: { count: 2, cols: 2, rows: 1, description: 'A4 가로 2개 (2×1)' },
};

export interface LabelScale {
  pictogramMm: number;
  headerQrMm: number;
  titlePt: number;
  bodyPt: number;
  footerPt: number;
  signalPt: number;
  sectionTitlePt: number;
  paddingMm: number;
  leftColWidthPercent: number;
}

/** 60×70 / 70×100 / 105×148mm 참고 비율 */
export const LABEL_SCALE: Record<LabelSize, LabelScale> = {
  small: {
    pictogramMm: 10,
    headerQrMm: 6,
    titlePt: 7,
    bodyPt: 4.2,
    footerPt: 3.8,
    signalPt: 6,
    sectionTitlePt: 4.5,
    paddingMm: 1,
    leftColWidthPercent: 30,
  },
  medium: {
    pictogramMm: 18,
    headerQrMm: 8,
    titlePt: 10,
    bodyPt: 4.8,
    footerPt: 4.5,
    signalPt: 8,
    sectionTitlePt: 5.2,
    paddingMm: 1.8,
    leftColWidthPercent: 28,
  },
  large: {
    pictogramMm: 24,
    headerQrMm: 10,
    titlePt: 12,
    bodyPt: 5.5,
    footerPt: 5,
    signalPt: 9,
    sectionTitlePt: 6,
    paddingMm: 2.2,
    leftColWidthPercent: 26,
  },
};

export function mmToPx(mm: number): number {
  return Math.round(mm * 3.7795275591);
}
