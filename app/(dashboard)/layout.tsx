import { AppLayout } from '@/components/layout';

/** Vercel에서 정적 404 방지 — 대시보드 구간 SSR */
export const dynamic = 'force-dynamic';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppLayout>{children}</AppLayout>;
}
