'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '@/components/Navbar';
import { api, getToken, UserProfile } from '@/lib/api';

export default function SettingsPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [retention, setRetention] = useState<string>('30');
  const [theme, setTheme] = useState<'light' | 'dark' | 'sepia'>('light');
  const [fontSize, setFontSize] = useState<number>(18);
  const [fontFamily, setFontFamily] = useState<'serif' | 'sans' | 'mono'>('serif');
  const [lineSpacing, setLineSpacing] = useState<number>(1.6);
  const [savedMsg, setSavedMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    api.me().then((u) => {
      setUser(u);
      setRetention(u.trashRetentionDays === null ? 'manual' : String(u.trashRetentionDays));
      setTheme(u.readerTheme);
      setFontSize(u.readerFontSize);
      setFontFamily(u.readerFontFamily);
      setLineSpacing(Number(u.readerLineSpacing));
    }).catch(() => router.replace('/login'));
  }, [router]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavedMsg('');
    setError('');
    try {
      const updated = await api.updateSettings({
        trashRetentionDays: retention === 'manual' ? null : Number(retention),
        readerTheme: theme,
        readerFontSize: fontSize,
        readerFontFamily: fontFamily,
        readerLineSpacing: lineSpacing,
      });
      setUser(updated);
      setSavedMsg('Settings saved successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar userName={user?.name} />
      <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <h1 className="text-2xl font-bold text-slate-900">Library &amp; Reader Settings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Configure automatic trash cleanup retention and default e-reader preferences.
        </p>

        {savedMsg && <div className="mt-4 rounded-lg bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">{savedMsg}</div>}
        {error && <div className="mt-4 rounded-lg bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</div>}

        <form onSubmit={handleSave} className="mt-6 space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <label className="block text-sm font-semibold text-slate-800">Trash Auto-Clean Retention</label>
            <p className="mt-0.5 text-xs text-slate-500">
              Deleted books remain recoverable in Trash until this period expires.
            </p>
            <select
              value={retention}
              onChange={(e) => setRetention(e.target.value)}
              className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="7">7 days</option>
              <option value="30">30 days (default)</option>
              <option value="60">60 days</option>
              <option value="90">90 days</option>
              <option value="manual">Manual cleanup only</option>
            </select>
          </div>

          <hr className="border-slate-200" />

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-semibold text-slate-800">Default Reader Theme</label>
              <select
                value={theme}
                onChange={(e) => setTheme(e.target.value as 'light' | 'dark' | 'sepia')}
                className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="light">Light</option>
                <option value="sepia">Sepia</option>
                <option value="dark">Dark</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800">Default Font Family (EPUB)</label>
              <select
                value={fontFamily}
                onChange={(e) => setFontFamily(e.target.value as 'serif' | 'sans' | 'mono')}
                className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="serif">Serif</option>
                <option value="sans">Sans-serif</option>
                <option value="mono">Monospace</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800">Font Size ({fontSize}px)</label>
              <input
                type="range"
                min={12}
                max={32}
                value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="mt-3 w-full"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-800">Line Spacing ({lineSpacing})</label>
              <input
                type="range"
                min={1.1}
                max={2.4}
                step={0.1}
                value={lineSpacing}
                onChange={(e) => setLineSpacing(Number(e.target.value))}
                className="mt-3 w-full"
              />
            </div>
          </div>

          <button
            type="submit"
            className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Save Preferences
          </button>
        </form>
      </main>
    </div>
  );
}
