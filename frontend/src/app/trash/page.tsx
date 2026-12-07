'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { RotateCcw, Trash2 } from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { api, getToken, LibraryItem, UserProfile } from '@/lib/api';

export default function TrashPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadTrash = async () => {
    setLoading(true);
    try {
      const data = await api.getTrash();
      setItems(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    api.me().then(setUser).catch(() => router.replace('/login'));
    loadTrash();
  }, [router]);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar userName={user?.name} />
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Trash</h1>
            <p className="mt-1 text-sm text-slate-600">
              Current auto-clean policy:{' '}
              <strong>
                {user?.trashRetentionDays ? `${user.trashRetentionDays} days` : 'Manual cleanup only'}
              </strong>
            </p>
          </div>
        </div>

        {loading ? (
          <div className="mt-10 text-center text-sm text-slate-500">Loading trash...</div>
        ) : items.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-sm text-slate-500">
            Trash is empty.
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {items.map((item) => (
              <div
                key={item.libraryEntryId}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center"
              >
                <div>
                  <h3 className="font-semibold text-slate-900">{item.book.title}</h3>
                  <p className="text-sm text-slate-600">{item.book.author} · {item.book.format}</p>
                  <p className="mt-1 text-xs text-slate-400">
                    Deleted {item.deletedAt ? new Date(item.deletedAt).toLocaleDateString() : ''}
                    {item.expiresAt
                      ? ` · Auto-deletes ${new Date(item.expiresAt).toLocaleDateString()}`
                      : ' · Kept until manually deleted'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={async () => {
                      await api.restoreFromTrash(item.book.id);
                      loadTrash();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Restore
                  </button>
                  <button
                    onClick={async () => {
                      await api.permanentlyDelete(item.book.id);
                      loadTrash();
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete Forever
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
