'use client';

interface MSDSViewerProps {
  fileUrl: string;
  className?: string;
}

export default function MSDSViewer({ fileUrl, className = '' }: MSDSViewerProps) {
  return (
    <div className={`w-full ${className}`}>
      <iframe
        src={fileUrl}
        className="w-full h-[70vh] min-h-[400px] border border-slate-200 rounded-lg bg-white"
        title="MSDS PDF Viewer"
      />
      <p className="text-xs text-slate-500 mt-2 text-center">
        PDF가 표시되지 않으면{' '}
        <a href={fileUrl} download className="text-primary-600 underline">
          다운로드
        </a>
        를 이용하세요.
      </p>
    </div>
  );
}
