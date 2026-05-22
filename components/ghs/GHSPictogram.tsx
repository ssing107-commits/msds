import { normalizeGhsPictogramCode } from '@/lib/ghs-codes';

const GHS_MAP: Record<string, { file: string; label: string }> = {
  GHS01: { file: 'ghs01.gif', label: '폭발성' },
  GHS02: { file: 'ghs02.gif', label: '인화성' },
  GHS03: { file: 'ghs03.gif', label: '산화성' },
  GHS04: { file: 'ghs04.gif', label: '고압가스' },
  GHS05: { file: 'ghs05.gif', label: '부식성' },
  GHS06: { file: 'ghs06.gif', label: '급성독성' },
  GHS07: { file: 'ghs07.gif', label: '유해·경고' },
  GHS08: { file: 'ghs08.gif', label: '건강유해' },
  GHS09: { file: 'ghs09.gif', label: '수환경유해' },
};

interface GHSPictogramProps {
  code: string;
  size?: number;
  className?: string;
}

export function normalizeGhsPictogram(code: string): string {
  return normalizeGhsPictogramCode(code);
}

export default function GHSPictogram({
  code,
  size = 48,
  className = '',
}: GHSPictogramProps) {
  const normalized = normalizeGhsPictogramCode(code);
  const info = GHS_MAP[normalized];

  if (!info) {
    return (
      <div
        className={`flex items-center justify-center bg-slate-100 border border-slate-300 rounded ${className}`}
        style={{ width: size, height: size }}
        title={code}
      >
        <span className="text-xs text-slate-500">{code}</span>
      </div>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/ghs-icons/${info.file}`}
      alt={info.label}
      width={size}
      height={size}
      className={`block object-contain ${className}`}
      style={{ width: size, height: size, minWidth: size, minHeight: size }}
      title={`${normalized}: ${info.label}`}
    />
  );
}

export function GHSPictogramList({
  codes,
  size = 48,
}: {
  codes: string[];
  size?: number;
}) {
  const normalized = Array.from(
    new Set(codes.map((c) => normalizeGhsPictogramCode(c)).filter((c) => GHS_MAP[c]))
  );

  return (
    <div className="flex flex-wrap gap-1 items-center">
      {normalized.map((code) => (
        <GHSPictogram key={code} code={code} size={size} />
      ))}
    </div>
  );
}
