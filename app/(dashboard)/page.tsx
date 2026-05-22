'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { GHSPictogramList } from '@/components/ghs';
import { regulationLawNames } from '@/lib/domestic-regulations';
import { chemicalToDisplay } from '@/lib/types';

type DisplayChemical = ReturnType<typeof chemicalToDisplay>;

export default function DashboardPage() {
  const [chemicals, setChemicals] = useState<DisplayChemical[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [signalFilter, setSignalFilter] = useState('');
  const [sort, setSort] = useState<
    'created_at' | 'name_ko' | 'msds_revision' | 'factory'
  >('created_at');
  const [order, setOrder] = useState<'asc' | 'desc'>('desc');

  const fetchChemicals = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set('search', search);
    if (signalFilter) params.set('signal_word', signalFilter);
    params.set('sort', sort);
    params.set('order', order);

    const res = await fetch(`/api/chemicals?${params}`);
    const data = await res.json();
    setChemicals(data.chemicals || []);
    setLoading(false);
  }, [search, signalFilter, sort, order]);

  useEffect(() => {
    fetchChemicals();
  }, [fetchChemicals]);

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`"${name}" 항목을 삭제하시겠습니까?`)) return;
    await fetch(`/api/chemicals/${id}`, { method: 'DELETE' });
    fetchChemicals();
  };

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-primary-950">MSDS 현황</h1>
          <p className="text-slate-500 text-sm mt-1">
            등록된 화학물질 {chemicals.length}건
          </p>
        </div>
        <Link href="/upload" className="btn-warning">
          + MSDS 업로드
        </Link>
      </div>

      <div className="card p-4 mb-6">
        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            placeholder="물질명 / 공장 / 공정 / 용도 검색..."
            className="input-field max-w-xs"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            className="input-field max-w-[140px]"
            value={signalFilter}
            onChange={(e) => setSignalFilter(e.target.value)}
          >
            <option value="">전체 신호어</option>
            <option value="위험">위험</option>
            <option value="경고">경고</option>
          </select>
          <select
            className="input-field max-w-[160px]"
            value={sort}
            onChange={(e) =>
              setSort(e.target.value as typeof sort)
            }
          >
            <option value="name_ko">물질명</option>
            <option value="factory">공장</option>
            <option value="msds_revision">개정일</option>
            <option value="created_at">등록일</option>
          </select>
          <select
            className="input-field max-w-[120px]"
            value={order}
            onChange={(e) => setOrder(e.target.value as 'asc' | 'desc')}
          >
            <option value="desc">내림차순</option>
            <option value="asc">오름차순</option>
          </select>
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400">로딩 중...</div>
        ) : chemicals.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-slate-500 mb-4">등록된 MSDS가 없습니다.</p>
            <Link href="/upload" className="btn-primary">
              첫 MSDS 업로드하기
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-primary-50 text-primary-900">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">물질명</th>
                  <th className="text-left px-4 py-3 font-semibold">공장</th>
                  <th className="text-left px-4 py-3 font-semibold">사용공정</th>
                  <th className="text-left px-4 py-3 font-semibold">용도</th>
                  <th className="text-left px-4 py-3 font-semibold">제조사</th>
                  <th className="text-left px-4 py-3 font-semibold">국내 법규</th>
                  <th className="text-left px-4 py-3 font-semibold">개정일</th>
                  <th className="text-left px-4 py-3 font-semibold">경고표지</th>
                  <th className="text-left px-4 py-3 font-semibold">원본</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {chemicals.map((c) => {
                  const lawTags = regulationLawNames(c.domestic_regulations);
                  return (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Link
                        href={`/msds/${c.id}`}
                        className="font-medium text-primary-700 hover:underline"
                      >
                        {c.name_ko}
                      </Link>
                      {c.signal_word && (
                        <span
                          className={`ml-2 text-xs px-1.5 py-0.5 rounded ${
                            c.signal_word === '위험'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-orange-100 text-orange-700'
                          }`}
                        >
                          {c.signal_word}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {c.factory || '-'}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {c.usage_process || '-'}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {c.usage_purpose || '-'}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {c.manufacturer || '-'}
                    </td>
                    <td className="px-4 py-3">
                      {lawTags.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {lawTags.map((tag) => (
                            <span
                              key={tag}
                              className="text-xs px-1.5 py-0.5 rounded bg-violet-100 text-violet-800"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-4 py-3 text-slate-500 text-xs">
                      {c.msds_revision || '-'}
                    </td>
                    <td className="px-4 py-3">
                      <GHSPictogramList codes={c.ghs_pictograms} size={28} />
                    </td>
                    <td className="px-4 py-3">
                      {c.original_file_path ? (
                        <a
                          href={c.original_file_path}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary-600 hover:underline text-xs"
                        >
                          보기
                        </a>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <Link
                          href={`/label/${c.id}`}
                          className="text-xs text-warning-700 hover:underline"
                        >
                          라벨
                        </Link>
                        <button
                          onClick={() => handleDelete(c.id, c.name_ko)}
                          className="text-xs text-red-600 hover:underline"
                        >
                          삭제
                        </button>
                      </div>
                    </td>
                  </tr>
                );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
