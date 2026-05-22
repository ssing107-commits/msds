'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  GHSLabel,
  LabelA4PrintSheet,
  isA4LandscapePrint,
  type LabelData,
} from '@/components/ghs';
import { LABELS_PER_A4 } from '@/components/ghs/label-config';
import { LABEL_DIMENSIONS, chemicalToDisplay, type LabelSize } from '@/lib/types';

export default function LabelPage() {
  const { id } = useParams<{ id: string }>();
  const [chemical, setChemical] = useState<ReturnType<
    typeof chemicalToDisplay
  > | null>(null);
  const [size, setSize] = useState<LabelSize>('medium');
  const [productName, setProductName] = useState('');
  const [subdividedDate, setSubdividedDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [subdividedBy, setSubdividedBy] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('119');
  const [printMode, setPrintMode] = useState<'a4' | 'single'>('a4');
  const [labelsOnSheet, setLabelsOnSheet] = useState(6);
  const [loading, setLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    fetch(`/api/chemicals/${id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.chemical) {
          const c = chemicalToDisplay(data.chemical);
          setChemical(c);
          setProductName(c.name_ko);
        }
        setLoading(false);
      });
  }, [id]);

  useEffect(() => {
    setLabelsOnSheet(LABELS_PER_A4[size].count);
  }, [size]);

  if (loading) {
    return <div className="p-8 text-center text-slate-400">로딩 중...</div>;
  }

  if (!chemical) {
    return (
      <div className="p-8 text-center">
        <p>화학물질을 찾을 수 없습니다.</p>
      </div>
    );
  }

  const labelData: LabelData = {
    productName,
    signalWord: chemical.signal_word || '경고',
    hCodes: chemical.h_codes,
    pCodes: chemical.p_codes,
    ghsPictograms: chemical.ghs_pictograms,
    manufacturer: chemical.manufacturer || '',
    supplier: chemical.supplier || '',
    emergencyContact,
    subdividedDate,
    subdividedBy,
    chemicalId: chemical.id,
  };

  const dim = LABEL_DIMENSIONS[size];
  const a4Info = LABELS_PER_A4[size];
  const a4Landscape = printMode === 'a4' && isA4LandscapePrint(size);

  const handlePrint = () => {
    const styleId = 'print-page-orientation';
    document.getElementById(styleId)?.remove();
    if (a4Landscape) {
      const style = document.createElement('style');
      style.id = styleId;
      style.textContent =
        '@media print { @page { size: A4 landscape; margin: 0; } }';
      document.head.appendChild(style);
    }
    document.documentElement.classList.toggle('print-a4-landscape', a4Landscape);
    const cleanup = () => {
      document.getElementById(styleId)?.remove();
      document.documentElement.classList.remove('print-a4-landscape');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
  };

  return (
    <>
      <div className="no-print p-8">
      <div className="mb-6">
        <Link
          href={`/msds/${id}`}
          className="text-sm text-primary-600 hover:underline"
        >
          ← 상세로
        </Link>
        <h1 className="text-2xl font-bold text-primary-950 mt-2">
          경고표지 생성
        </h1>
        <p className="text-slate-500 text-sm">{chemical.name_ko}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="card p-6 space-y-4">
          <h2 className="font-semibold text-primary-900">라벨 설정</h2>

          <div>
            <label className="label-text">용기 크기</label>
            <div className="space-y-2">
              {(Object.keys(LABEL_DIMENSIONS) as LabelSize[]).map((s) => (
                <label
                  key={s}
                  className="flex items-center gap-2 cursor-pointer"
                >
                  <input
                    type="radio"
                    name="size"
                    checked={size === s}
                    onChange={() => setSize(s)}
                    className="text-primary-600"
                  />
                  <span className="text-sm">
                    {LABEL_DIMENSIONS[s].label}
                  </span>
                </label>
              ))}
            </div>
            <p className="text-xs text-slate-500 mt-2 bg-slate-50 p-2 rounded">
              A4 시트 배치 참고: {a4Info.description}
            </p>
          </div>

          <div>
            <label className="label-text">인쇄 방식</label>
            <div className="space-y-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="printMode"
                  checked={printMode === 'a4'}
                  onChange={() => setPrintMode('a4')}
                  className="text-primary-600"
                />
                <span className="text-sm">
                  A4 한 장에 여러 개 ({a4Info.description})
                </span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="printMode"
                  checked={printMode === 'single'}
                  onChange={() => setPrintMode('single')}
                  className="text-primary-600"
                />
                <span className="text-sm">
                  라벨 1장 ({dim.width}×{dim.height}mm 용지/재단)
                </span>
              </label>
            </div>
            {printMode === 'a4' && (
              <div className="mt-2">
                <label className="label-text">A4 한 장당 개수</label>
                <input
                  type="number"
                  min={1}
                  max={a4Info.count}
                  className="input-field"
                  value={labelsOnSheet}
                  onChange={(e) =>
                    setLabelsOnSheet(
                      Math.min(
                        a4Info.count,
                        Math.max(1, parseInt(e.target.value, 10) || 1)
                      )
                    )
                  }
                />
                <p className="text-xs text-slate-500 mt-1">
                  최대 {a4Info.count}개까지 권장 (더 필요하면 인쇄를 반복하세요)
                </p>
              </div>
            )}
          </div>

          <div>
            <label className="label-text">제품명 (소분 후 표기명)</label>
            <input
              className="input-field"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
            />
          </div>

          <div>
            <label className="label-text">소분일</label>
            <input
              type="date"
              className="input-field"
              value={subdividedDate}
              onChange={(e) => setSubdividedDate(e.target.value)}
            />
          </div>

          <div>
            <label className="label-text">소분자</label>
            <input
              className="input-field"
              value={subdividedBy}
              onChange={(e) => setSubdividedBy(e.target.value)}
              placeholder="소분 담당자명"
            />
          </div>

          <div>
            <label className="label-text">비상연락처</label>
            <input
              className="input-field"
              value={emergencyContact}
              onChange={(e) => setEmergencyContact(e.target.value)}
            />
          </div>

          <p className="text-xs text-slate-500">
            공급자/제조사는 MSDS 등록 정보에서 자동 반영됩니다.
            {chemical.supplier && ` (공급자: ${chemical.supplier})`}
            {chemical.manufacturer && ` (제조사: ${chemical.manufacturer})`}
          </p>

          {(chemical.h_codes.length === 0 ||
            chemical.ghs_pictograms.length === 0) && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-900">
              H/P 코드 또는 GHS 픽토그램이 비어 있습니다. MSDS 상세에서{' '}
              <strong>공단 DB 동기화</strong> 후 다시 확인하세요.
              <Link
                href={`/msds/${id}`}
                className="block mt-1 text-primary-600 hover:underline"
              >
                → MSDS 상세로 이동
              </Link>
            </div>
          )}

          <div className="p-4 bg-primary-50 border border-primary-200 rounded-lg space-y-2">
            <p className="text-sm font-semibold text-primary-900">
              PDF 저장 방법 (브라우저 인쇄)
            </p>
            <ol className="text-xs text-primary-800 space-y-1 list-decimal list-inside">
              <li>아래 <strong>인쇄 / PDF 저장</strong> 버튼 클릭</li>
              <li>대상 프린터: <strong>PDF로 저장</strong> 또는 실제 프린터</li>
              {printMode === 'a4' ? (
                <>
                  <li>
                    용지: <strong>A4{a4Landscape ? ' 가로' : ''}</strong> · 여백{' '}
                    <strong>없음</strong> · 배율 <strong>100%</strong>
                    {a4Landscape && (
                      <>
                        {' '}
                        · 방향 <strong>가로(랜드스케이프)</strong>
                      </>
                    )}
                  </li>
                  <li>
                    한 장에 <strong>{labelsOnSheet}개</strong> 배치되어 인쇄됩니다
                  </li>
                  <li>
                    인쇄 후 라벨 크기({dim.width}×{dim.height}mm)로 재단
                    {a4Landscape && ' (대형: A4 용지만 가로 방향)'}
                  </li>
                </>
              ) : (
                <>
                  <li>
                    용지: <strong>{dim.width} × {dim.height} mm</strong> (사용자
                    지정 가능)
                  </li>
                  <li>여백: <strong>없음</strong> · 배율: <strong>100%</strong></li>
                </>
              )}
            </ol>
          </div>

          <button
            type="button"
            onClick={handlePrint}
            className="btn-primary w-full"
          >
            인쇄 / PDF 저장
          </button>
        </div>

        <div className="card p-6">
          <h2 className="font-semibold text-primary-900 mb-1">미리보기</h2>
          <p className="text-xs text-slate-500 mb-4">
            {dim.width}×{dim.height}mm · H {chemical.h_codes.length}개 · P{' '}
            {chemical.p_codes.length}개
          </p>
          <div className="flex justify-center items-start bg-slate-100 p-6 rounded-lg overflow-auto max-h-[80vh]">
            <GHSLabel data={labelData} size={size} printExpand />
          </div>
        </div>
      </div>
      </div>

      {mounted &&
        createPortal(
          <div
            className={`hidden print:block print-area ${
              printMode === 'a4' ? 'print-area--a4' : 'print-area--single'
            }${a4Landscape ? ' print-area--a4-landscape' : ''}`}
          >
            {printMode === 'a4' ? (
              <LabelA4PrintSheet
                data={labelData}
                size={size}
                count={labelsOnSheet}
              />
            ) : (
              <GHSLabel data={labelData} size={size} printExpand />
            )}
          </div>,
          document.body
        )}
    </>
  );
}
