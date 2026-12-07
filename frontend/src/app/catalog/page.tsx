'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Search, Globe } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { api, Book, getToken, UserProfile } from '@/lib/api';

export default function CatalogPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [books, setBooks] = useState<Book[]>([]);
  const [query, setQuery] = useState('');
  const [format, setFormat] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.browseCatalog({ q: query || undefined, format: format || undefined });
      setBooks(res.content);
    } finally {
      setLoading(false);
    }
  }, [query, format]);

  useEffect(() => {
    if (getToken()) {
      api.me().then(setUser).catch(() => {});
    }
    loadCatalog();
  }, [loadCatalog]);

  const handleAdd = async (bookId: string) => {
    if (!getToken()) {
      router.push('/login');
      return;
    }
    try {
      await api.addToLibrary(bookId);
      setMessage('Book added to your personal library.');
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Could not add book');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar userName={user?.name} />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex items-center gap-2.5">
          <Globe className="h-6 w-6 text-indigo-600" />
          <h1 className="text-2xl font-bold text-slate-900">Public Catalog</h1>
        </div>
        <p className="mt-1 text-sm text-slate-600">
          Discover public-domain and open-license books and add them to your library without duplicating storage.
        </p>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search catalog by title, author, ISBN..."
              className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm"
            />
          </div>
          <select
            value={format}
            onChange={(e) => setFormat(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Formats</option>
            <option value="PDF">PDF</option>
            <option value="EPUB">EPUB</option>
          </select>
        </div>

        {message && (
          <div className="mt-4 rounded-xl bg-indigo-50 px-4 py-2.5 text-sm text-indigo-800">{message}</div>
        )}

        {loading ? (
          <div className="mt-10 text-center text-sm text-slate-500">Loading catalog...</div>
        ) : books.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
            No public catalog books yet. Upload a book with Public Domain or Open License to share it here.
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {books.map((book) => (
              <div key={book.id} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div>
                  <span className="inline-flex rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                    {book.format} · {book.licenseType.replace('_', ' ')}
                  </span>
                  <h3 className="mt-3 text-base font-bold text-slate-900">{book.title}</h3>
                  <p className="mt-1 text-sm text-slate-600">{book.author}</p>
                </div>
                <button
                  onClick={() => handleAdd(book.id)}
                  className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-700"
                >
                  <Plus className="h-4 w-4" />
                  Add to My Library
                </button>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
