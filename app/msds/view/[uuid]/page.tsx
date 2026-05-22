'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { MSDSViewer } from '@/components/msds';
import { GHSPictogramList } from '@/components/ghs';
import { chemicalToDisplay } from '@/lib/types';

type DisplayChemical = ReturnType<typeof chemicalToDisplay>;

export default function PublicMsdsViewPage() {
  const { uuid } = useParams<{ uuid: string }>();
  const [chemical, setChemical] = useState<DisplayChemical | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch(`/api/chemicals/${uuid}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.chemical) {
          setChemical(chemicalToDisplay(data.chemical));
        } else {
          setError('MSDS 정보를 찾을 수 없습니다.');
        }
        setLoading(false);
      })
      .catch(() => {
        setError('조회에 실패했습니다.');
        setLoading(false);
      });
  }, [uuid]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-primary-950">
        <div className="text-white text-center">
          <div className="w-10 h-10 border-4 border-primary-400 border-t-white rounded-full animate-spin mx-auto mb-3" />
          <p>MSDS 로딩 중...</p>
        </div>
      </div>
    );
  }

  if (error || !chemical) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-primary-950 p-6">
        <div className="text-center text-white">
          <p className="text-xl mb-2">⚠️</p>
          <p>{error || '데이터 없음'}</p>
        </div>
      </div>
    );
  }

  const emergency =
    typeof chemical.emergency_response === 'object'
      ? chemical.emergency_response
      : null;

  const fileUrl = chemical.original_file_path || null;

  const isDanger = chemical.signal_word === '위험';

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Header */}
      <header className="bg-primary-950 text-white px-4 py-5 safe-area-top">
        <p className="text-xs text-primary-300 mb-1">물질안전보건자료 (MSDS)</p>
        <h1 className="text-xl font-bold leading-tight">{chemical.name_ko}</h1>
        {chemical.name_en && (
          <p className="text-primary-300 text-sm mt-0.5">{chemical.name_en}</p>
        )}
        {chemical.signal_word && (
          <span
            className={`inline-block mt-2 px-3 py-1 rounded-full text-sm font-bold ${
              isDanger ? 'bg-red-600' : 'bg-warning-600'
            }`}
          >
            {chemical.signal_word}
          </span>
        )}
      </header>

      <div className="max-w-lg mx-auto p-4 space-y-4 pb-8">
        {/* Quick info cards */}
        <div className="grid grid-cols-2 gap-3">
          {chemical.cas_number && (
            <div className="card p-3">
              <p className="text-xs text-slate-500">CAS</p>
              <p className="font-mono text-sm font-medium">{chemical.cas_number}</p>
            </div>
          )}
          {chemical.manufacturer && (
            <div className="card p-3">
              <p className="text-xs text-slate-500">제조사</p>
              <p className="text-sm font-medium truncate">{chemical.manufacturer}</p>
            </div>
          )}
        </div>

        {/* GHS Pictograms */}
        {chemical.ghs_pictograms.length > 0 && (
          <div className="card p-4">
            <h2 className="text-sm font-semibold text-primary-900 mb-3">
              GHS 그림문자
            </h2>
            <GHSPictogramList codes={chemical.ghs_pictograms} size={52} />
          </div>
        )}

        {/* H codes */}
        {chemical.h_codes.length > 0 && (
          <div className="card p-4 border-l-4 border-red-500">
            <h2 className="text-sm font-semibold text-red-800 mb-2">
              유해위험문구 (H)
            </h2>
            <p className="text-sm text-slate-700">{chemical.h_codes.join(' · ')}</p>
          </div>
        )}

        {/* Emergency */}
        {emergency && (
          <div className="card p-4 border-l-4 border-warning-500">
            <h2 className="text-sm font-semibold text-warning-800 mb-3">
              응급처치
            </h2>
            <div className="space-y-3">
              {(
                [
                  ['흡입', emergency.inhalation],
                  ['피부', emergency.skin],
                  ['눈', emergency.eyes],
                  ['섭취', emergency.ingestion],
                  ['일반', emergency.general],
                ] as [string, string | null | undefined][]
              ).map(
                ([label, text]) =>
                  text && (
                    <div key={label}>
                      <p className="text-xs font-bold text-warning-700">{label}</p>
                      <p className="text-sm text-slate-700 mt-0.5">{text}</p>
                    </div>
                  )
              )}
            </div>
          </div>
        )}

        {/* P codes - collapsed on mobile */}
        {chemical.p_codes.length > 0 && (
          <details className="card p-4">
            <summary className="text-sm font-semibold text-primary-900 cursor-pointer">
              예방조치문구 (P) — {chemical.p_codes.length}건
            </summary>
            <p className="text-sm text-slate-600 mt-3">
              {chemical.p_codes.join(' · ')}
            </p>
          </details>
        )}

        {/* PDF Viewer */}
        {fileUrl && (
          <div className="card p-4">
            <h2 className="text-sm font-semibold text-primary-900 mb-3">
              원본 MSDS
            </h2>
            <MSDSViewer fileUrl={fileUrl} />
            <a
              href={fileUrl}
              download
              className="mt-3 btn-primary w-full flex"
            >
              원본 파일 다운로드
            </a>
          </div>
        )}

        <p className="text-center text-xs text-slate-400 pt-2">
          MSDS Manager · QR 조회
        </p>
      </div>
    </div>
  );
}
