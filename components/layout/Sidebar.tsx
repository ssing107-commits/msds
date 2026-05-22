'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const navItems = [
  { href: '/', label: '현황 대시보드', icon: '📊' },
  { href: '/upload', label: 'MSDS 업로드', icon: '📤' },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="no-print w-64 shrink-0 bg-primary-950 text-white flex flex-col min-h-screen">
      <div className="p-6 border-b border-primary-800">
        <h1 className="text-xl font-bold tracking-tight">MSDS Manager</h1>
        <p className="text-primary-300 text-xs mt-1">물질안전보건자료 통합관리</p>
      </div>
      <nav className="flex-1 p-4 space-y-1">
        {navItems.map((item) => {
          const active =
            item.href === '/'
              ? pathname === '/'
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-warning-600 text-white'
                  : 'text-primary-200 hover:bg-primary-800 hover:text-white'
              }`}
            >
              <span>{item.icon}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="p-4 border-t border-primary-800 text-xs text-primary-400">
        GHS 경고표지 · QR 연동
      </div>
    </aside>
  );
}
