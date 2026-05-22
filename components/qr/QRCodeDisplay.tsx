'use client';

import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

interface QRCodeDisplayProps {
  url: string;
  size?: number;
  className?: string;
}

export default function QRCodeDisplay({
  url,
  size = 120,
  className = '',
}: QRCodeDisplayProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    QRCode.toDataURL(url, {
      width: size,
      margin: 1,
      color: { dark: '#121a57', light: '#ffffff' },
    }).then(setDataUrl);
  }, [url, size]);

  if (!dataUrl) {
    return (
      <div
        className={`bg-slate-100 animate-pulse ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={dataUrl}
      alt="MSDS QR Code"
      width={size}
      height={size}
      className={className}
    />
  );
}

/** MSDS 공개 조회 URL (QR용). 브라우저에서는 현재 사이트 origin 사용 */
export function getMsdsViewUrl(id: string): string {
  const base = resolvePublicBaseUrl();
  return `${base.replace(/\/$/, '')}/msds/view/${id}`;
}

function resolvePublicBaseUrl(): string {
  if (typeof window !== 'undefined') {
    return window.location.origin;
  }
  const fromEnv = process.env.NEXT_PUBLIC_BASE_URL?.trim();
  if (fromEnv) return fromEnv;
  return 'http://localhost:3000';
}
