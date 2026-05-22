'use client';

import { useEffect, useState } from 'react';
import GHSPictogram from './GHSPictogram';
import QRCodeDisplay, { getMsdsViewUrl } from '@/components/qr/QRCodeDisplay';
import { LABEL_DIMENSIONS, type LabelSize } from '@/lib/types';
import { mmToPx } from './label-config';
import { bodyPtForSection, computeLabelTypography } from './label-layout';
import {
  getHCodeDescription,
  getPCodeDescription,
  normalizeGhsCode,
} from './ghs-code-mappings';

export interface LabelData {
  productName: string;
  signalWord: string;
  hCodes: string[];
  pCodes: string[];
  ghsPictograms: string[];
  manufacturer: string;
  supplier: string;
  emergencyContact: string;
  subdividedDate: string;
  subdividedBy: string;
  chemicalId: string;
}

interface GHSLabelProps {
  data: LabelData;
  size: LabelSize;
  printId?: string;
  /** 인쇄 시 높이 자동 확장(전체 문구 표시) */
  printExpand?: boolean;
  className?: string;
}

function CodeSection({
  title,
  codes,
  getDescription,
  bodyPt,
  sectionTitlePt,
  flexGrow = 1,
}: {
  title: string;
  codes: string[];
  getDescription: (code: string) => string;
  bodyPt: number;
  sectionTitlePt: number;
  /** 유해위험 1 : 예방조치 2 → 예방조치 시작 위치를 유해위험 높이의 1/3만큼 위로 */
  flexGrow?: number;
}) {
  return (
    <div
      className="flex flex-col min-h-0 min-w-0"
      style={{ flex: `${flexGrow} 1 0` }}
    >
      <p
        className="font-bold border-b border-black/25 shrink-0 m-0 pb-0"
        style={{ fontSize: `${sectionTitlePt}pt`, lineHeight: 1.05 }}
      >
        {title}
      </p>
      <div
        className="flex-1 min-h-0"
        style={{ fontSize: `${bodyPt}pt`, lineHeight: 1.08 }}
      >
        {codes.length === 0 ? (
          <p className="m-0 text-slate-600">해당없음</p>
        ) : (
          <ul className="m-0 p-0 list-none space-y-0">
            {codes.map((raw) => {
              const code = normalizeGhsCode(raw);
              return (
                <li key={`${title}-${code}`} className="break-words leading-tight">
                  <span className="font-bold">{code}</span>:{' '}
                  {getDescription(code)}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

function SignalBadge({
  word,
  signalPt,
  isDanger,
  minWidthMm,
}: {
  word: string;
  signalPt: number;
  isDanger: boolean;
  minWidthMm: number;
}) {
  return (
    <div
      className="font-black text-white text-center leading-none shrink-0 px-1 py-0.5 rounded-sm"
      style={{
        fontSize: `${signalPt}pt`,
        backgroundColor: isDanger ? '#dc2626' : '#ea580c',
        minWidth: `${minWidthMm}mm`,
      }}
    >
      {word}
    </div>
  );
}

export default function GHSLabel({
  data,
  size,
  printId,
  printExpand = false,
  className = '',
}: GHSLabelProps) {
  const dim = LABEL_DIMENSIONS[size];
  const typo = computeLabelTypography(
    size,
    data.hCodes.length,
    data.pCodes.length,
    data.ghsPictograms.length
  );
  const isDanger = data.signalWord === '위험';
  const isWarning = data.signalWord === '경고';
  const [qrUrl, setQrUrl] = useState('');
  useEffect(() => {
    setQrUrl(getMsdsViewUrl(data.chemicalId));
  }, [data.chemicalId]);
  const pictogramPx = mmToPx(typo.pictogramMm);
  const headerQrPx = mmToPx(typo.headerQrMm);
  const supplierLine = data.supplier || data.manufacturer || '-';
  const hBodyPt = bodyPtForSection(typo.bodyPt, data.hCodes.length, size);
  const pBodyPt = bodyPtForSection(typo.bodyPt, data.pCodes.length, size);

  const heightStyle = printExpand
    ? { minHeight: `${dim.height}mm`, height: 'auto' as const }
    : { height: `${dim.height}mm` };

  return (
    <div
      id={printId}
      data-label-size={size}
      data-print-expand={printExpand ? 'true' : 'false'}
      className={`ghs-label-unit bg-white border-2 border-black box-border ${
        printExpand ? 'ghs-label-unit--expand' : ''
      } ${className}`}
      style={{
        width: `${dim.width}mm`,
        ...heightStyle,
        padding: `${typo.scale.paddingMm}mm`,
        fontFamily: 'Malgun Gothic, Apple SD Gothic Neo, sans-serif',
        overflow: printExpand ? 'visible' : 'hidden',
        display: 'grid',
        gridTemplateRows: printExpand
          ? `auto 1fr auto`
          : `${typo.headerHeightMm}mm minmax(0,1fr) ${typo.footerHeightMm}mm`,
        gap: size === 'small' ? '0.25mm' : '0.5mm',
        boxSizing: 'border-box',
      }}
    >
      <header
        className={`border-b-2 border-black shrink-0 overflow-hidden flex gap-0.5 ${
          size === 'small' ? 'items-start' : 'items-center'
        }`}
      >
        <h2
          className="font-black m-0 flex-1 min-w-0 break-words"
          style={{
            fontSize: `${typo.titlePt}pt`,
            lineHeight: 1.1,
          }}
        >
          {data.productName}
        </h2>
        <div className="flex items-center gap-0.5 shrink-0">
          <div
            className="shrink-0 leading-none"
            style={size === 'small' ? { marginTop: '-0.8mm' } : undefined}
          >
            {qrUrl ? (
              <QRCodeDisplay url={qrUrl} size={headerQrPx} />
            ) : (
              <div
                className="bg-slate-100 animate-pulse shrink-0"
                style={{ width: headerQrPx, height: headerQrPx }}
              />
            )}
          </div>
          {(isDanger || isWarning) && (
            <SignalBadge
              word={data.signalWord}
              signalPt={typo.signalPt}
              isDanger={isDanger}
              minWidthMm={size === 'large' ? 12 : size === 'small' ? 8 : 10}
            />
          )}
        </div>
      </header>

      <div className="flex min-h-0 min-w-0 gap-0.5 overflow-hidden">
        <div
          className="shrink-0 border-r border-black/30 flex items-start justify-center pr-0.5"
          style={{ width: `${typo.scale.leftColWidthPercent}%` }}
        >
          {data.ghsPictograms.length > 0 ? (
            <div className="flex flex-wrap justify-center items-start gap-0.5 w-full">
              {data.ghsPictograms.map((code) => (
                <GHSPictogram key={code} code={code} size={pictogramPx} />
              ))}
            </div>
          ) : (
            <div
              className="border border-dashed border-slate-300 flex items-center justify-center text-slate-400"
              style={{
                width: pictogramPx,
                height: pictogramPx,
                fontSize: `${typo.footerPt}pt`,
              }}
            >
              —
            </div>
          )}
        </div>

        <div className="flex flex-col flex-1 min-w-0 min-h-0 gap-0">
          <CodeSection
            title="유해위험문구"
            codes={data.hCodes}
            getDescription={getHCodeDescription}
            bodyPt={hBodyPt}
            sectionTitlePt={typo.sectionTitlePt}
            flexGrow={1}
          />
          <CodeSection
            title="예방조치문구"
            codes={data.pCodes}
            getDescription={getPCodeDescription}
            bodyPt={pBodyPt}
            sectionTitlePt={typo.sectionTitlePt}
            flexGrow={2}
          />
        </div>
      </div>

      <footer
        className="border-t-2 border-black min-h-0 flex flex-col justify-end leading-tight"
        style={{
          fontSize: `${typo.footerPt}pt`,
          lineHeight: 1.08,
          paddingTop: size === 'small' ? '1.2mm' : size === 'medium' ? '1.5mm' : '1.8mm',
        }}
      >
        <div className="flex justify-between gap-0.5 flex-wrap">
          <span className="break-words">
            <span className="font-bold">공급자:</span> {supplierLine}
          </span>
          <span className="shrink-0">
            <span className="font-bold">비상연락처:</span>{' '}
            {data.emergencyContact || '119'}
          </span>
        </div>
        <div className="flex justify-between gap-0.5 mt-0 flex-wrap">
          <span>
            <span className="font-bold">소분일:</span> {data.subdividedDate}
          </span>
          <span className="break-words text-right">
            <span className="font-bold">소분자:</span>{' '}
            {data.subdividedBy || '-'}
          </span>
        </div>
      </footer>
    </div>
  );
}
