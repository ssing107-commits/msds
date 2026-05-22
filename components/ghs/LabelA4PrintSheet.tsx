'use client';

import GHSLabel, { type LabelData } from './GHSLabel';
import { LABELS_PER_A4 } from './label-config';
import { LABEL_DIMENSIONS, type LabelSize } from '@/lib/types';

interface LabelA4PrintSheetProps {
  data: LabelData;
  size: LabelSize;
  /** A4 한 장에 인쇄할 라벨 개수 (최대 LABELS_PER_A4[size].count 권장) */
  count: number;
}

/** A4 중앙에 라벨 격자 배치 (대형만 용지 가로) */
export default function LabelA4PrintSheet({
  data,
  size,
  count,
}: LabelA4PrintSheetProps) {
  const dim = LABEL_DIMENSIONS[size];
  const { cols } = LABELS_PER_A4[size];
  const landscapeSheet = size === 'large';
  const n = Math.max(1, Math.min(count, 99));

  return (
    <div
      className={`print-a4-sheet${landscapeSheet ? ' print-a4-sheet--landscape' : ''}`}
      data-label-size={size}
    >
      <div
        className="print-a4-sheet__grid"
        style={{
          gridTemplateColumns: `repeat(${cols}, ${dim.width}mm)`,
          gridAutoRows: `minmax(${dim.height}mm, auto)`,
          alignItems: 'start',
        }}
      >
        {Array.from({ length: n }, (_, i) => (
          <GHSLabel key={i} data={data} size={size} printExpand />
        ))}
      </div>
    </div>
  );
}

export function isA4LandscapePrint(size: LabelSize): boolean {
  return size === 'large';
}
