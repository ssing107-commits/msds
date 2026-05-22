'use client';

import { useState } from 'react';
import type { KoshaSearchResult, MsdsAnalysisResult } from '@/lib/types';

type SearchType = 'name' | 'cas' | 'en';

interface KoshaSearchProps {
  onSelect: (result: MsdsAnalysisResult, chemId: string) => void;
  onClose?: () => void;
}

export default function KoshaSearch({ onSelect, onClose }: KoshaSearchProps) {
  const [keyword, setKeyword] = useState('');
  const [searchType, setSearchType] = useState<SearchType>('name');
  const [results, setResults] = useState<KoshaSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);

  const handleSearch = async () => {
    const q = keyword.trim();
    if (!q) {
      setError('검색어를 입력하세요.');
      return;
    }

    setLoading(true);
    setError('');
    setSearched(true);
    setResults([]);

    try {
      const res = await fetch(
        `/api/kosha/search?q=${encodeURIComponent(q)}&type=${searchType}`
      );
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || '검색에 실패했습니다.');
        return;
      }

      setResults(data.results ?? []);
    } catch {
      setError('검색 중 오류가 발생했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const handleSelect = async (item: KoshaSearchResult) => {
    setDetailLoading(item.chemId);
    setError('');

    try {
      const res = await fetch(
        `/api/kosha/detail?chemId=${encodeURIComponent(item.chemId)}`
      );
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || '상세 조회에 실패했습니다.');
        return;
      }

      const analysis = data.analysis as MsdsAnalysisResult;
      if (!analysis.name_ko) {
        analysis.name_ko = item.nameKo;
      }
      if (!analysis.name_en && item.nameEn) {
        analysis.name_en = item.nameEn;
      }
      if (!analysis.cas_number && item.casNo) {
        analysis.cas_number = item.casNo;
      }

      onSelect(analysis, item.chemId);
    } catch {
      setError('상세 조회 중 오류가 발생했습니다.');
    } finally {
      setDetailLoading(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 items-end">
        <div className="flex-1 min-w-[200px]">
          <label className="label-text">검색어</label>
          <input
            className="input-field"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            placeholder="물질명 또는 CAS 번호"
          />
        </div>
        <div>
          <label className="label-text">검색 유형</label>
          <select
            className="input-field min-w-[120px]"
            value={searchType}
            onChange={(e) => setSearchType(e.target.value as SearchType)}
          >
            <option value="name">국문명</option>
            <option value="cas">CAS번호</option>
            <option value="en">영문명</option>
          </select>
        </div>
        <button
          type="button"
          onClick={handleSearch}
          disabled={loading}
          className="btn-primary"
        >
          {loading ? '검색 중...' : '검색'}
        </button>
        {onClose && (
          <button type="button" onClick={onClose} className="btn-secondary">
            닫기
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {loading && (
        <div className="flex items-center justify-center py-12 text-slate-500">
          <div className="w-8 h-8 border-4 border-primary-200 border-t-primary-700 rounded-full animate-spin mr-3" />
          공단 DB 검색 중...
        </div>
      )}

      {!loading && searched && results.length === 0 && (
        <div className="card p-8 text-center text-slate-500">
          검색 결과가 없습니다.
        </div>
      )}

      {!loading && results.length > 0 && (
        <div className="card overflow-hidden">
          <p className="px-4 py-2 bg-slate-50 text-xs text-slate-600 border-b">
            총 {results[0]?.totalCount ?? results.length}건 중 {results.length}
            건 표시
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-primary-50 text-primary-900">
                <tr>
                  <th className="text-left px-4 py-2">물질명(국문)</th>
                  <th className="text-left px-4 py-2">물질명(영문)</th>
                  <th className="text-left px-4 py-2">CAS번호</th>
                  <th className="px-4 py-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {results.map((row) => (
                  <tr key={row.chemId} className="hover:bg-slate-50">
                    <td className="px-4 py-2 font-medium">{row.nameKo || '-'}</td>
                    <td className="px-4 py-2 text-slate-600">
                      {row.nameEn || '-'}
                    </td>
                    <td className="px-4 py-2 font-mono text-xs">
                      {row.casNo || '-'}
                    </td>
                    <td className="px-4 py-2">
                      <button
                        type="button"
                        onClick={() => handleSelect(row)}
                        disabled={detailLoading !== null}
                        className="btn-warning text-xs py-1 px-2"
                      >
                        {detailLoading === row.chemId ? '불러오는 중...' : '선택'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
