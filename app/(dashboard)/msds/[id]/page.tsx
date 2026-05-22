'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ChemicalForm,
  analysisToFormData,
  formDataToPayload,
  type ChemicalFormData,
} from '@/components/forms';
import { GHSPictogramList } from '@/components/ghs';
import { CompositionTable } from '@/components/msds';
import { getRegulationEntries } from '@/lib/domestic-regulations';
import { normalizeComposition } from '@/lib/composition';
import { chemicalToDisplay, type MsdsAnalysisResult } from '@/lib/types';

type DisplayChemical = ReturnType<typeof chemicalToDisplay>;

function chemicalToForm(c: DisplayChemical): ChemicalFormData {
  return {
    name_ko: c.name_ko,
    name_en: c.name_en || '',
    cas_number: c.cas_number || '',
    manufacturer: c.manufacturer || '',
    factory: c.factory || '',
    usage_process: c.usage_process || '',
    usage_purpose: c.usage_purpose || '',
    supplier: c.supplier || '',
    signal_word: c.signal_word || '',
    h_codes: c.h_codes.join(', '),
    p_codes: c.p_codes.join(', '),
    ghs_pictograms: c.ghs_pictograms.join(', '),
    physical_properties: JSON.stringify(c.physical_properties, null, 2),
    emergency_response:
      typeof c.emergency_response === 'object'
        ? JSON.stringify(c.emergency_response, null, 2)
        : String(c.emergency_response || ''),
    msds_date: c.msds_date || '',
    msds_revision: c.msds_revision || '',
    domestic_regulations: JSON.stringify(c.domestic_regulations, null, 2),
    composition: JSON.stringify(c.composition, null, 2),
  };
}

export default function MsdsDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [chemical, setChemical] = useState<DisplayChemical | null>(null);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState<ChemicalFormData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [reanalyzing, setReanalyzing] = useState(false);
  const [koshaSyncing, setKoshaSyncing] = useState(false);
  const [error, setError] = useState('');

  const fetchChemical = useCallback(async () => {
    const res = await fetch(`/api/chemicals/${id}`);
    const data = await res.json();
    if (res.ok) {
      setChemical(data.chemical);
    }
    setLoading(false);
  }, [id]);

  useEffect(() => {
    fetchChemical();
  }, [fetchChemical]);

  const handleSave = async () => {
    if (!formData) return;
    setSaving(true);
    const payload = formDataToPayload(formData, chemical?.original_file_path || undefined);
    const res = await fetch(`/api/chemicals/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      setEditing(false);
      fetchChemical();
    } else {
      const data = await res.json();
      setError(data.error);
    }
    setSaving(false);
  };

  const handleKoshaSync = async () => {
    let chemId = chemical?.kosha_chem_id || '';
    if (!chemId) {
      chemId = window.prompt('공단 DB chemId를 입력하세요 (예: 001067)')?.trim() || '';
    }
    if (!chemId) return;

    setKoshaSyncing(true);
    setError('');
    const res = await fetch(`/api/chemicals/${id}/kosha-sync`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chemId }),
    });
    const data = await res.json();
    if (res.ok) {
      setChemical(data.chemical);
    } else {
      setError(data.error || '공단 DB 동기화에 실패했습니다.');
    }
    setKoshaSyncing(false);
  };

  const handleReanalyze = async () => {
    if (!chemical?.original_file_path) {
      setError('원본 파일이 없어 재분석할 수 없습니다.');
      return;
    }
    setReanalyzing(true);
    setError('');
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filePath: chemical.original_file_path }),
    });
    const data = await res.json();
    if (res.ok) {
      setFormData(analysisToFormData(data.analysis as MsdsAnalysisResult));
      setEditing(true);
    } else {
      setError(data.error);
    }
    setReanalyzing(false);
  };

  const handleDelete = async () => {
    if (!chemical || !confirm(`"${chemical.name_ko}"을(를) 삭제하시겠습니까?`))
      return;
    await fetch(`/api/chemicals/${id}`, { method: 'DELETE' });
    router.push('/');
  };

  if (loading) {
    return (
      <div className="p-8 text-center text-slate-400">로딩 중...</div>
    );
  }

  if (!chemical) {
    return (
      <div className="p-8 text-center">
        <p className="text-slate-500">화학물질을 찾을 수 없습니다.</p>
        <Link href="/" className="btn-primary mt-4 inline-flex">
          목록으로
        </Link>
      </div>
    );
  }

  const emergency =
    typeof chemical.emergency_response === 'object'
      ? chemical.emergency_response
      : null;

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-start justify-between mb-6">
        <div>
          <Link href="/" className="text-sm text-primary-600 hover:underline">
            ← 목록
          </Link>
          <h1 className="text-2xl font-bold text-primary-950 mt-2">
            {chemical.name_ko}
          </h1>
          {chemical.name_en && (
            <p className="text-slate-500">{chemical.name_en}</p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/label/${id}`} className="btn-warning">
            경고표지 생성
          </Link>
          {!editing && (
            <button
              onClick={() => {
                setFormData(chemicalToForm(chemical));
                setEditing(true);
              }}
              className="btn-secondary"
            >
              수정
            </button>
          )}
          <button
            onClick={handleKoshaSync}
            disabled={koshaSyncing}
            className="btn-secondary"
          >
            {koshaSyncing ? '동기화 중...' : '공단 DB 동기화'}
          </button>
          <button
            onClick={handleReanalyze}
            disabled={reanalyzing}
            className="btn-secondary"
          >
            {reanalyzing ? '재분석 중...' : '재분석'}
          </button>
          <button onClick={handleDelete} className="btn-danger">
            삭제
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {editing && formData ? (
        <div className="card p-6 space-y-4">
          <ChemicalForm data={formData} onChange={setFormData} />
          <div className="flex gap-2">
            <button onClick={handleSave} disabled={saving} className="btn-primary">
              {saving ? '저장 중...' : '저장'}
            </button>
            <button onClick={() => setEditing(false)} className="btn-secondary">
              취소
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <InfoCard title="공장" value={chemical.factory} />
            <InfoCard title="사용공정" value={chemical.usage_process} />
            <InfoCard title="용도" value={chemical.usage_purpose} />
            <InfoCard title="신호어" value={chemical.signal_word} highlight />
            <InfoCard title="제조사" value={chemical.manufacturer} />
            <InfoCard title="공급자" value={chemical.supplier} />
            <InfoCard title="MSDS 작성일" value={chemical.msds_date} />
            <InfoCard title="개정일" value={chemical.msds_revision} />
          </div>

          {normalizeComposition(chemical.composition).length > 0 && (
            <Section title="구성성분 (3항)">
              <CompositionTable items={chemical.composition} />
            </Section>
          )}

          <Section title="GHS 픽토그램">
            <GHSPictogramList codes={chemical.ghs_pictograms} size={56} />
          </Section>

          <Section title="유해위험문구 (H)">
            <CodeList codes={chemical.h_codes} color="red" />
          </Section>

          <Section title="예방조치문구 (P)">
            <CodeList codes={chemical.p_codes} color="blue" />
          </Section>

          <Section title="물리화학적 특성">
            <PropertiesTable props={chemical.physical_properties} />
          </Section>

          {getRegulationEntries(chemical.domestic_regulations).length > 0 && (
            <Section title="국내 법규 (15항)">
              <div className="space-y-3">
                {getRegulationEntries(chemical.domestic_regulations).map(
                  ([law, detail]) => (
                    <div
                      key={law}
                      className="p-3 bg-violet-50 rounded-lg border border-violet-100"
                    >
                      <p className="text-sm font-semibold text-violet-900 mb-1">
                        {law}
                      </p>
                      <p className="text-sm text-slate-700 whitespace-pre-wrap">
                        {detail}
                      </p>
                    </div>
                  )
                )}
              </div>
            </Section>
          )}

          {emergency && (
            <Section title="응급처치">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {Object.entries(emergency).map(([key, val]) =>
                  val ? (
                    <div key={key} className="p-3 bg-red-50 rounded-lg">
                      <p className="text-xs font-bold text-red-800 uppercase mb-1">
                        {key}
                      </p>
                      <p className="text-sm text-slate-700">{String(val)}</p>
                    </div>
                  ) : null
                )}
              </div>
            </Section>
          )}

          {chemical.original_file_path && (
            <Section title="원본 MSDS">
              <a
                href={chemical.original_file_path}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary"
              >
                원본 PDF/이미지 보기
              </a>
            </Section>
          )}
        </div>
      )}
    </div>
  );
}

function InfoCard({
  title,
  value,
  highlight,
}: {
  title: string;
  value: string | null;
  highlight?: boolean;
}) {
  return (
    <div className="card p-4">
      <p className="text-xs text-slate-500 mb-1">{title}</p>
      <p
        className={`font-medium ${
          highlight && value === '위험'
            ? 'text-red-700'
            : highlight && value === '경고'
              ? 'text-orange-600'
              : 'text-slate-800'
        }`}
      >
        {value || '-'}
      </p>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="card p-6">
      <h2 className="text-lg font-semibold text-primary-900 mb-4">{title}</h2>
      {children}
    </div>
  );
}

function CodeList({
  codes,
  color,
}: {
  codes: string[];
  color: 'red' | 'blue';
}) {
  if (!codes.length) return <p className="text-slate-400 text-sm">없음</p>;
  return (
    <div className="flex flex-wrap gap-2">
      {codes.map((code) => (
        <span
          key={code}
          className={`px-2 py-1 rounded text-xs font-mono font-medium ${
            color === 'red'
              ? 'bg-red-100 text-red-800'
              : 'bg-blue-100 text-blue-800'
          }`}
        >
          {code}
        </span>
      ))}
    </div>
  );
}

function PropertiesTable({
  props,
}: {
  props: Record<string, string | null | undefined>;
}) {
  const entries = Object.entries(props).filter(([, v]) => v);
  if (!entries.length) return <p className="text-slate-400 text-sm">없음</p>;
  return (
    <table className="w-full text-sm">
      <tbody>
        {entries.map(([key, val]) => (
          <tr key={key} className="border-b border-slate-100">
            <td className="py-2 pr-4 text-slate-500 capitalize w-1/3">
              {key.replace(/_/g, ' ')}
            </td>
            <td className="py-2 font-medium">{val}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
