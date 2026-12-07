'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { BookOpen, Library, Highlighter, ShieldCheck } from 'lucide-react';
import { getToken } from '@/lib/api';

export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    if (getToken()) {
      router.replace('/library');
    }
  }, [router]);

  return (
    <main className="min-h-screen bg-gradient-to-b from-indigo-50/60 via-white to-slate-50">
      <div className="mx-auto max-w-5xl px-6 py-16">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-xl font-bold text-slate-900">
            <BookOpen className="h-7 w-7 text-indigo-600" />
            <span>OpenShelf</span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Get Started
            </Link>
          </div>
        </header>

        <section className="mt-20 text-center">
          <span className="inline-block rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-indigo-700">
            Personal Digital Library &amp; E-Reader
          </span>
          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Your books, your reading history, your notes.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-600">
            Store and organize PDF and EPUB books in personal collections, read comfortably in-browser
            with Light, Dark, and Sepia themes, and sync bookmarks, highlights, and notes across devices.
          </p>
          <div className="mt-8 flex justify-center gap-4">
            <Link
              href="/register"
              className="rounded-xl bg-indigo-600 px-6 py-3 text-base font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              Create Free Library
            </Link>
            <Link
              href="/catalog"
              className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-base font-semibold text-slate-700 hover:bg-slate-50"
            >
              Browse Public Catalog
            </Link>
          </div>
        </section>

        <section className="mt-20 grid gap-6 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <Library className="h-8 w-8 text-indigo-600" />
            <h2 className="mt-4 text-lg font-semibold text-slate-900">Smart Library &amp; Trash</h2>
            <p className="mt-2 text-sm text-slate-600">
              Deduplicated PDF/EPUB storage, custom collections, metadata editing, and recoverable trash
              with configurable auto-clean (7 to 90 days or manual).
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <Highlighter className="h-8 w-8 text-indigo-600" />
            <h2 className="mt-4 text-lg font-semibold text-slate-900">Built-in PDF &amp; EPUB Reader</h2>
            <p className="mt-2 text-sm text-slate-600">
              Customizable typography, Light/Dark/Sepia modes, in-book search, bookmarks, highlights,
              and private notes synced automatically.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <ShieldCheck className="h-8 w-8 text-indigo-600" />
            <h2 className="mt-4 text-lg font-semibold text-slate-900">Rights-Aware Downloads</h2>
            <p className="mt-2 text-sm text-slate-600">
              Separates private uploads from public-domain and open-license catalog books with
              permission-checked offline downloads.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
