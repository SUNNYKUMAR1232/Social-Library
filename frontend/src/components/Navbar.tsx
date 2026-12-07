'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { BookOpen, Library, Globe, Trash2, Settings, LogOut } from 'lucide-react';
import { clearToken } from '@/lib/api';

export function Navbar({ userName }: { userName?: string }) {
  const pathname = usePathname();
  const router = useRouter();

  const links = [
    { href: '/library', label: 'My Library', icon: Library },
    { href: '/catalog', label: 'Catalog', icon: Globe },
    { href: '/trash', label: 'Trash', icon: Trash2 },
    { href: '/settings', label: 'Settings', icon: Settings },
  ];

  const handleLogout = () => {
    clearToken();
    router.push('/login');
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link href="/library" className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <BookOpen className="h-6 w-6 text-indigo-600" />
            <span>OpenShelf</span>
          </Link>
          <nav className="hidden items-center gap-1 sm:flex">
            {links.map((item) => {
              const Icon = item.icon;
              const active = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                    active
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          {userName && <span className="hidden text-sm text-slate-600 md:inline">Hi, {userName}</span>}
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sign out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
