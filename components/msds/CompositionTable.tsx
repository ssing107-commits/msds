import type { MsdsCompositionItem } from '@/lib/composition';
import { normalizeComposition } from '@/lib/composition';

export function CompositionTable({
  items,
  compact,
}: {
  items: MsdsCompositionItem[] | null | undefined;
  compact?: boolean;
}) {
  const rows = normalizeComposition(items);
  if (!rows.length) return null;

  const cell = compact ? 'px-2 py-1.5' : 'px-3 py-2';
  const text = compact ? 'text-xs' : 'text-sm';

  return (
    <div className="overflow-x-auto border border-slate-200 rounded-lg">
      <table className={`w-full ${text} border-collapse`}>
        <thead>
          <tr className="bg-slate-100 text-slate-800 border-b border-slate-200">
            <th className={`${cell} text-left font-semibold whitespace-nowrap`}>
              화학물질명
            </th>
            <th className={`${cell} text-left font-semibold whitespace-nowrap`}>
              관용명 및 이명
            </th>
            <th className={`${cell} text-left font-semibold whitespace-nowrap`}>
              CAS 번호
            </th>
            <th className={`${cell} text-left font-semibold whitespace-nowrap`}>
              식별번호
            </th>
            <th className={`${cell} text-left font-semibold whitespace-nowrap`}>
              함유량(%)
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr
              key={`${row.name_ko}-${row.cas_number}-${idx}`}
              className="border-b border-slate-100 last:border-0"
            >
              <td className={`${cell} font-medium text-slate-900`}>
                {row.name_ko || ''}
              </td>
              <td className={`${cell} text-slate-600`}>{row.synonyms || ''}</td>
              <td className={`${cell} font-mono text-slate-700`}>
                {row.cas_number || ''}
              </td>
              <td className={`${cell} font-mono text-slate-700`}>
                {row.identification_no || ''}
              </td>
              <td className={`${cell} text-slate-800`}>
                {row.content_percent || ''}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
