'use client';

import { useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  ChemicalForm,
  analysisToFormData,
  formDataToPayload,
  validateSiteFields,
  type ChemicalFormData,
} from '@/components/forms';
import { CompositionTable, KoshaSearch } from '@/components/msds';
import { GHSPictogramList } from '@/components/ghs';
import { normalizeComposition } from '@/lib/composition';
import type { MsdsAnalysisResult } from '@/lib/types';

function previewList(value: string): string[] {
  return value
    .split(/[,;\n|]/)
    .map((x) => x.trim())
    .filter(Boolean);
}

function parseCompositionField(json: string) {
  try {
    return normalizeComposition(JSON.parse(json || '[]'));
  } catch {
    return [];
  }
}

type Tab = 'file' | 'kosha';
type FileStep = 'idle' | 'uploading' | 'analyzing' | 'review' | 'saving' | 'done';
type KoshaStep = 'search' | 'review' | 'saving' | 'done';

const FILE_STEPS: { key: FileStep; label: string }[] = [
  { key: 'uploading', label: '업로드' },
  { key: 'analyzing', label: 'AI 분석' },
  { key: 'review', label: '검토' },
  { key: 'done', label: '저장 완료' },
];

export default function UploadPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('file');

  const [fileStep, setFileStep] = useState<FileStep>('idle');
  const [koshaStep, setKoshaStep] = useState<KoshaStep>('search');

  const [dragOver, setDragOver] = useState(false);
  const [filePath, setFilePath] = useState('');
  const [fileName, setFileName] = useState('');
  const [formData, setFormData] = useState<ChemicalFormData | null>(null);
  const [sourceLabel, setSourceLabel] = useState('');
  const [koshaChemId, setKoshaChemId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [siteInfo, setSiteInfo] = useState({
    factory: '',
    usage_process: '',
    usage_purpose: '',
  });

  const siteReady =
    siteInfo.factory.trim() &&
    siteInfo.usage_process.trim() &&
    siteInfo.usage_purpose.trim();

  const processFile = useCallback(async (file: File) => {
    if (!siteReady) {
      setError('공장, 사용공정, 용도를 먼저 입력해 주세요.');
      return;
    }
    setError('');
    setFileStep('uploading');
    setSourceLabel('PDF/이미지 AI 분석');

    const uploadForm = new FormData();
    uploadForm.append('file', file);

    const uploadRes = await fetch('/api/upload', {
      method: 'POST',
      body: uploadForm,
    });
    const uploadData = await uploadRes.json();

    if (!uploadRes.ok) {
      setError(uploadData.error || '업로드 실패');
      setFileStep('idle');
      return;
    }

    setFilePath(uploadData.filePath);
    setFileName(uploadData.originalName);
    setFileStep('analyzing');

    const analyzeRes = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ filePath: uploadData.filePath }),
    });
    const analyzeData = await analyzeRes.json();

    if (!analyzeRes.ok) {
      setError(analyzeData.error || 'AI 분석 실패');
      setFileStep('idle');
      return;
    }

    setFormData(
      analysisToFormData(analyzeData.analysis as MsdsAnalysisResult, siteInfo)
    );
    setFileStep('review');
  }, [siteInfo, siteReady]);

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragOver(false);
      const file = e.dataTransfer.files[0];
      if (file) processFile(file);
    },
    [processFile]
  );

  const onFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleKoshaSelect = (analysis: MsdsAnalysisResult, chemId: string) => {
    if (!siteReady) {
      setError('공장, 사용공정, 용도를 먼저 입력해 주세요.');
      return;
    }
    setFormData(analysisToFormData(analysis, siteInfo));
    setKoshaChemId(chemId);
    setSourceLabel('산업안전보건공단 MSDS DB');
    setFilePath('');
    setFileName('');
    setKoshaStep('review');
    setError('');
  };

  const handleSave = async () => {
    if (!formData?.name_ko.trim()) {
      setError('화학물질명(국문)은 필수입니다.');
      return;
    }
    const siteErr = validateSiteFields({
      ...formData,
      factory: formData.factory || siteInfo.factory,
      usage_process: formData.usage_process || siteInfo.usage_process,
      usage_purpose: formData.usage_purpose || siteInfo.usage_purpose,
    });
    if (siteErr) {
      setError(siteErr);
      return;
    }

    setError('');
    if (tab === 'file') setFileStep('saving');
    else setKoshaStep('saving');

    const payload = formDataToPayload(
      {
        ...formData,
        factory: formData.factory || siteInfo.factory,
        usage_process: formData.usage_process || siteInfo.usage_process,
        usage_purpose: formData.usage_purpose || siteInfo.usage_purpose,
      },
      filePath || undefined,
      tab === 'kosha' ? koshaChemId : null
    );
    const res = await fetch('/api/chemicals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();

    if (!res.ok) {
      setError(data.error || '저장 실패');
      if (tab === 'file') setFileStep('review');
      else setKoshaStep('review');
      return;
    }

    if (tab === 'file') setFileStep('done');
    else setKoshaStep('done');
    setTimeout(() => router.push(`/msds/${data.chemical.id}`), 1500);
  };

  const resetFile = () => {
    setFileStep('idle');
    setFormData(null);
    setFilePath('');
    setFileName('');
    setError('');
  };

  const resetKosha = () => {
    setKoshaStep('search');
    setFormData(null);
    setFilePath('');
    setError('');
  };

  const showReview =
    formData &&
    ((tab === 'file' && (fileStep === 'review' || fileStep === 'saving')) ||
      (tab === 'kosha' && (koshaStep === 'review' || koshaStep === 'saving')));

  const showDone =
    (tab === 'file' && fileStep === 'done') ||
    (tab === 'kosha' && koshaStep === 'done');

  const fileStepIndex = FILE_STEPS.findIndex((s) => s.key === fileStep);

  return (
    <div className="p-8 max-w-4xl">
      <h1 className="text-2xl font-bold text-primary-950 mb-2">MSDS 등록</h1>
      <p className="text-slate-500 text-sm mb-6">
        PDF 업로드(AI 분석) 또는 산업안전보건공단 DB 검색으로 MSDS를 등록할 수
        있습니다.
      </p>

      <div className="flex border-b border-slate-200 mb-6 no-print">
        <button
          type="button"
          onClick={() => {
            setTab('file');
            setError('');
          }}
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
            tab === 'file'
              ? 'border-primary-700 text-primary-800'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          파일 업로드
        </button>
        <button
          type="button"
          onClick={() => {
            setTab('kosha');
            setError('');
          }}
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
            tab === 'kosha'
              ? 'border-warning-600 text-warning-700'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          공단 DB 검색
        </button>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      <div className="card p-6 mb-6">
        <h2 className="font-semibold text-primary-900 mb-1">사업장 정보 (필수)</h2>
        <p className="text-xs text-slate-500 mb-4">
          파일 업로드·공단 검색 전에 입력해 주세요.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="label-text">공장 *</label>
            <input
              type="text"
              className="input-field"
              value={siteInfo.factory}
              onChange={(e) =>
                setSiteInfo((s) => ({ ...s, factory: e.target.value }))
              }
              required
            />
          </div>
          <div>
            <label className="label-text">사용공정 *</label>
            <input
              type="text"
              className="input-field"
              value={siteInfo.usage_process}
              onChange={(e) =>
                setSiteInfo((s) => ({ ...s, usage_process: e.target.value }))
              }
              required
            />
          </div>
          <div>
            <label className="label-text">용도 *</label>
            <input
              type="text"
              className="input-field"
              value={siteInfo.usage_purpose}
              onChange={(e) =>
                setSiteInfo((s) => ({ ...s, usage_purpose: e.target.value }))
              }
              required
            />
          </div>
        </div>
      </div>

      {tab === 'file' && !showReview && !showDone && (
        <>
          <div className="flex items-center gap-2 mb-8">
            {FILE_STEPS.map((s, i) => (
              <div key={s.key} className="flex items-center gap-2">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold ${
                    fileStepIndex >= i
                      ? 'bg-primary-700 text-white'
                      : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {i + 1}
                </div>
                <span
                  className={`text-sm ${
                    fileStepIndex >= i
                      ? 'text-primary-900 font-medium'
                      : 'text-slate-400'
                  }`}
                >
                  {s.label}
                </span>
                {i < FILE_STEPS.length - 1 && (
                  <div className="w-8 h-0.5 bg-slate-200 mx-1" />
                )}
              </div>
            ))}
          </div>

          {(fileStep === 'idle' ||
            fileStep === 'uploading' ||
            fileStep === 'analyzing') && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={onDrop}
              className={`card p-12 border-2 border-dashed text-center transition-colors ${
                !siteReady
                  ? 'opacity-60 border-slate-200'
                  : dragOver
                    ? 'border-warning-500 bg-warning-50'
                    : 'border-slate-300 hover:border-primary-400'
              }`}
            >
              {fileStep === 'uploading' || fileStep === 'analyzing' ? (
                <div className="space-y-3">
                  <div className="w-12 h-12 border-4 border-primary-200 border-t-primary-700 rounded-full animate-spin mx-auto" />
                  <p className="text-primary-800 font-medium">
                    {fileStep === 'uploading'
                      ? '파일 업로드 중...'
                      : 'AI 분석 중...'}
                  </p>
                  {fileName && (
                    <p className="text-slate-500 text-sm">{fileName}</p>
                  )}
                </div>
              ) : (
                <>
                  <div className="text-5xl mb-4">📄</div>
                  <p className="text-lg font-medium text-slate-700 mb-2">
                    파일을 드래그하거나 클릭하여 업로드
                  </p>
                  <p className="text-sm text-slate-500 mb-4">
                    PDF, JPG, PNG (최대 20MB)
                  </p>
                  <label
                    className={`btn-primary ${
                      siteReady ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'
                    }`}
                  >
                    파일 선택
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      className="hidden"
                      disabled={!siteReady}
                      onChange={onFileSelect}
                    />
                  </label>
                  {!siteReady && (
                    <p className="text-xs text-amber-700 mt-3">
                      위 사업장 정보를 모두 입력한 후 업로드할 수 있습니다.
                    </p>
                  )}
                </>
              )}
            </div>
          )}
        </>
      )}

      {tab === 'kosha' && koshaStep === 'search' && !showReview && !showDone && (
        <div
          className={`card p-6 ${siteReady ? '' : 'opacity-60 pointer-events-none'}`}
        >
          <p className="text-sm text-slate-600 mb-4">
            한국산업안전보건공단 화학물질정보시스템에서 MSDS를 검색하여
            등록합니다.
          </p>
          {!siteReady && (
            <p className="text-xs text-amber-700 mb-4">
              사업장 정보를 먼저 입력해 주세요.
            </p>
          )}
          <KoshaSearch onSelect={handleKoshaSelect} />
        </div>
      )}

      {showReview && formData && (
        <div className="space-y-6">
          <div className="card p-4 bg-primary-50 border-primary-200">
            <p className="text-sm text-primary-800">
              {sourceLabel} 데이터를 불러왔습니다. 내용을 검토·수정한 후
              저장하세요.
            </p>
            {fileName && (
              <p className="text-xs text-primary-600 mt-1">파일: {fileName}</p>
            )}
          </div>

          <div className="card p-6">
            <ChemicalForm
              data={formData}
              onChange={setFormData}
              requireSiteFields
            />
          </div>

          {parseCompositionField(formData.composition).length > 0 && (
            <div className="card p-6">
              <h3 className="font-semibold text-primary-900 mb-4">
                구성성분 (3항)
              </h3>
              <CompositionTable
                items={parseCompositionField(formData.composition)}
              />
            </div>
          )}

          {(previewList(formData.h_codes).length > 0 ||
            previewList(formData.p_codes).length > 0 ||
            previewList(formData.ghs_pictograms).length > 0) && (
            <div className="card p-6 space-y-4">
              <h3 className="font-semibold text-primary-900">추출 미리보기</h3>
              {previewList(formData.ghs_pictograms).length > 0 && (
                <div>
                  <p className="text-xs text-slate-500 mb-2">GHS 픽토그램</p>
                  <GHSPictogramList
                    codes={previewList(formData.ghs_pictograms)}
                    size={48}
                  />
                </div>
              )}
              {previewList(formData.h_codes).length > 0 && (
                <p className="text-sm">
                  <span className="font-bold text-red-800">H: </span>
                  {previewList(formData.h_codes).join(', ')}
                </p>
              )}
              {previewList(formData.p_codes).length > 0 && (
                <p className="text-sm">
                  <span className="font-bold text-blue-800">P: </span>
                  {previewList(formData.p_codes).join(', ')}
                </p>
              )}
            </div>
          )}

          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleSave}
              disabled={
                (tab === 'file' && fileStep === 'saving') ||
                (tab === 'kosha' && koshaStep === 'saving')
              }
              className="btn-primary"
            >
              {(tab === 'file' && fileStep === 'saving') ||
              (tab === 'kosha' && koshaStep === 'saving')
                ? '저장 중...'
                : '확인 후 저장'}
            </button>
            <button
              type="button"
              onClick={tab === 'file' ? resetFile : resetKosha}
              className="btn-secondary"
            >
              {tab === 'file' ? '다시 업로드' : '다시 검색'}
            </button>
          </div>
        </div>
      )}

      {showDone && (
        <div className="card p-12 text-center">
          <div className="text-5xl mb-4">✅</div>
          <p className="text-lg font-medium text-green-700">저장 완료!</p>
          <p className="text-slate-500 text-sm mt-2">상세 페이지로 이동합니다...</p>
        </div>
      )}
    </div>
  );
}
