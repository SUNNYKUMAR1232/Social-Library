'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft, Bookmark, ChevronLeft, ChevronRight, Download, Highlighter,
  MessageSquare, Search, Sun, Moon, BookOpen, Trash2,
} from 'lucide-react';
import {
  api, Book, BookmarkItem, getToken, HighlightItem, NoteItem,
} from '@/lib/api';

type ReaderTheme = 'light' | 'dark' | 'sepia';
type FontFamily = 'serif' | 'sans' | 'mono';

const THEME_CLASSES: Record<ReaderTheme, string> = {
  light: 'bg-white text-slate-900',
  sepia: 'bg-[#f4ecd8] text-[#433422]',
  dark: 'bg-slate-900 text-slate-100',
};

export default function ReaderPage() {
  const { bookId } = useParams<{ bookId: string }>();
  const router = useRouter();

  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Reader settings
  const [theme, setTheme] = useState<ReaderTheme>('light');
  const [fontSize, setFontSize] = useState(18);
  const [fontFamily, setFontFamily] = useState<FontFamily>('serif');
  const [lineSpacing, setLineSpacing] = useState(1.6);

  // Progress & annotations
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [currentLocation, setCurrentLocation] = useState('');
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [highlights, setHighlights] = useState<HighlightItem[]>([]);
  const [notes, setNotes] = useState<NoteItem[]>([]);

  // Sidebar & search
  const [activeTab, setActiveTab] = useState<'bookmarks' | 'highlights' | 'notes' | 'search' | null>('bookmarks');
  const [noteInput, setNoteInput] = useState('');
  const [selectedText, setSelectedText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{ label: string; page?: number; cfi?: string }[]>([]);

  // PDF refs
  const pdfDocRef = useRef<any>(null);
  const pdfCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pdfZoom, setPdfZoom] = useState(1.25);

  // EPUB refs
  const epubViewerRef = useRef<HTMLDivElement | null>(null);
  const epubBookRef = useRef<any>(null);
  const epubRenditionRef = useRef<any>(null);

  const saveProgressDebounced = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleProgressSave = useCallback(
    (loc: string, page: number, total: number) => {
      if (saveProgressDebounced.current) clearTimeout(saveProgressDebounced.current);
      saveProgressDebounced.current = setTimeout(() => {
        const pct = total > 0 ? Math.min(100, Math.round((page / total) * 10000) / 100) : 0;
        api.saveProgress(bookId, {
          location: loc,
          percentage: pct,
          currentPage: page,
          totalPages: total,
        }).catch(() => {});
      }, 600);
    },
    [bookId]
  );

  // Render a specific PDF page
  const renderPdfPage = useCallback(
    async (pageNum: number, zoom: number) => {
      const doc = pdfDocRef.current;
      const canvas = pdfCanvasRef.current;
      if (!doc || !canvas) return;
      const page = await doc.getPage(pageNum);
      const viewport = page.getViewport({ scale: zoom });
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      canvas.height = viewport.height;
      canvas.width = viewport.width;
      await page.render({ canvasContext: ctx, viewport }).promise;
    },
    []
  );

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }

    let cancelled = false;

    async function init() {
      setLoading(true);
      try {
        const [user, bookData, state, arrayBuffer] = await Promise.all([
          api.me(),
          api.getBook(bookId),
          api.getReaderState(bookId),
          api.fetchBookArrayBuffer(bookId),
        ]);
        if (cancelled) return;

        setBook(bookData);
        setTheme(user.readerTheme);
        setFontSize(user.readerFontSize);
        setFontFamily(user.readerFontFamily);
        setLineSpacing(Number(user.readerLineSpacing));

        setBookmarks(state.bookmarks);
        setHighlights(state.highlights);
        setNotes(state.notes);

        if (bookData.format === 'PDF') {
          const pdfjs = await import('pdfjs-dist');
          pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
          const doc = await pdfjs.getDocument({ data: arrayBuffer }).promise;
          if (cancelled) return;
          pdfDocRef.current = doc;
          setTotalPages(doc.numPages);
          const startPage = Math.min(Math.max(1, state.progress.currentPage || 1), doc.numPages);
          setCurrentPage(startPage);
          setCurrentLocation(`page:${startPage}`);
          setLoading(false);
          setTimeout(() => renderPdfPage(startPage, pdfZoom), 50);
        } else {
          const ePub = (await import('epubjs')).default;
          const epubBook = ePub(arrayBuffer);
          epubBookRef.current = epubBook;
          setLoading(false);

          setTimeout(() => {
            if (!epubViewerRef.current || cancelled) return;
            const rendition = epubBook.renderTo(epubViewerRef.current, {
              width: '100%',
              height: '100%',
              spread: 'none',
            });
            epubRenditionRef.current = rendition;
            rendition.display(state.progress.location || undefined);

            rendition.on('relocated', (loc: any) => {
              const cfi = loc?.start?.cfi || '';
              const displayedPage = loc?.start?.displayed?.page || 1;
              const displayedTotal = loc?.start?.displayed?.total || 1;
              setCurrentLocation(cfi);
              setCurrentPage(displayedPage);
              setTotalPages(displayedTotal);
              scheduleProgressSave(cfi, displayedPage, displayedTotal);
            });

            rendition.on('selected', (cfiRange: string, contents: any) => {
              const text = contents.window.getSelection()?.toString()?.trim();
              if (text) {
                setSelectedText(text);
                setCurrentLocation(cfiRange);
              }
            });
          }, 50);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to open book');
          setLoading(false);
        }
      }
    }

    init();
    return () => {
      cancelled = true;
      epubBookRef.current?.destroy?.();
    };
  }, [bookId, router, renderPdfPage, pdfZoom, scheduleProgressSave]);

  // Re-render PDF page when page or zoom changes
  useEffect(() => {
    if (book?.format === 'PDF' && pdfDocRef.current) {
      renderPdfPage(currentPage, pdfZoom);
      const loc = `page:${currentPage}`;
      setCurrentLocation(loc);
      scheduleProgressSave(loc, currentPage, totalPages);
    }
  }, [book?.format, currentPage, pdfZoom, totalPages, renderPdfPage, scheduleProgressSave]);

  // Apply EPUB theme & typography dynamically
  useEffect(() => {
    const rendition = epubRenditionRef.current;
    if (!rendition) return;
    const bg = theme === 'dark' ? '#0f172a' : theme === 'sepia' ? '#f4ecd8' : '#ffffff';
    const fg = theme === 'dark' ? '#f1f5f9' : theme === 'sepia' ? '#433422' : '#0f172a';
    const fontStack =
      fontFamily === 'sans'
        ? 'system-ui, sans-serif'
        : fontFamily === 'mono'
        ? 'ui-monospace, monospace'
        : 'Georgia, serif';

    rendition.themes.default({
      body: {
        background: `${bg} !important`,
        color: `${fg} !important`,
        'font-size': `${fontSize}px !important`,
        'font-family': `${fontStack} !important`,
        'line-height': `${lineSpacing} !important`,
      },
    });
  }, [theme, fontSize, fontFamily, lineSpacing]);

  const goPrev = () => {
    if (book?.format === 'PDF') {
      setCurrentPage((p) => Math.max(1, p - 1));
    } else {
      epubRenditionRef.current?.prev();
    }
  };

  const goNext = () => {
    if (book?.format === 'PDF') {
      setCurrentPage((p) => Math.min(totalPages, p + 1));
    } else {
      epubRenditionRef.current?.next();
    }
  };

  const handleAddBookmark = async () => {
    const created = await api.addBookmark(bookId, {
      location: currentLocation || `page:${currentPage}`,
      pageNumber: currentPage,
      label: `Page ${currentPage}`,
    });
    setBookmarks((prev) => [created, ...prev]);
  };

  const handleSaveHighlight = async () => {
    const text = selectedText || window.getSelection()?.toString()?.trim();
    if (!text) return;
    const created = await api.addHighlight(bookId, {
      location: currentLocation || `page:${currentPage}`,
      selectedText: text,
      color: 'yellow',
    });
    setHighlights((prev) => [created, ...prev]);
    setSelectedText('');
  };

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    const created = await api.addNote(bookId, {
      location: currentLocation || `page:${currentPage}`,
      pageNumber: currentPage,
      content: noteInput.trim(),
    });
    setNotes((prev) => [created, ...prev]);
    setNoteInput('');
  };

  const handleInBookSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    const q = searchQuery.toLowerCase();
    const matches: { label: string; page?: number; cfi?: string }[] = [];

    if (book?.format === 'PDF' && pdfDocRef.current) {
      const doc = pdfDocRef.current;
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i);
        const content = await page.getTextContent();
        const text = content.items.map((it: any) => it.str).join(' ');
        if (text.toLowerCase().includes(q)) {
          const idx = text.toLowerCase().indexOf(q);
          const snippet = text.slice(Math.max(0, idx - 30), idx + 60);
          matches.push({ label: `Page ${i}: ...${snippet}...`, page: i });
        }
        if (matches.length >= 20) break;
      }
    } else if (epubBookRef.current) {
      const spineItems = epubBookRef.current.spine?.spineItems || [];
      for (const item of spineItems) {
        await item.load(epubBookRef.current.load.bind(epubBookRef.current));
        const results = item.find(searchQuery);
        for (const r of results) {
          matches.push({ label: r.excerpt, cfi: r.cfi });
        }
        item.unload();
        if (matches.length >= 20) break;
      }
    }
    setSearchResults(matches);
  };

  return (
    <div className={`flex h-screen flex-col ${THEME_CLASSES[theme]}`}>
      {/* Top Reader Toolbar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-300/40 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <Link href="/library" className="rounded-lg p-1.5 hover:bg-black/5" title="Back to Library">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <h1 className="max-w-xs truncate text-sm font-bold sm:max-w-md">{book?.title || 'Loading...'}</h1>
            <p className="text-xs opacity-70">{book?.author}</p>
          </div>
        </div>

        {/* Theme & Typography Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-slate-300/50 p-0.5 text-xs">
            <button
              onClick={() => setTheme('light')}
              className={`rounded px-2 py-1 ${theme === 'light' ? 'bg-indigo-600 text-white' : ''}`}
              title="Light theme"
            >
              <Sun className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={() => setTheme('sepia')}
              className={`rounded px-2 py-1 ${theme === 'sepia' ? 'bg-amber-700 text-white' : ''}`}
              title="Sepia theme"
            >
              Sepia
            </button>
            <button
              onClick={() => setTheme('dark')}
              className={`rounded px-2 py-1 ${theme === 'dark' ? 'bg-slate-700 text-white' : ''}`}
              title="Dark theme"
            >
              <Moon className="h-3.5 w-3.5" />
            </button>
          </div>

          {book?.format === 'EPUB' ? (
            <>
              <select
                value={fontFamily}
                onChange={(e) => setFontFamily(e.target.value as FontFamily)}
                className="rounded-lg border border-slate-300/50 bg-transparent px-2 py-1 text-xs"
              >
                <option value="serif">Serif</option>
                <option value="sans">Sans</option>
                <option value="mono">Mono</option>
              </select>
              <div className="flex items-center gap-1 text-xs">
                <button onClick={() => setFontSize((s) => Math.max(12, s - 2))} className="rounded border px-2 py-0.5">
                  A-
                </button>
                <span>{fontSize}px</span>
                <button onClick={() => setFontSize((s) => Math.min(32, s + 2))} className="rounded border px-2 py-0.5">
                  A+
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-1 text-xs">
              <button onClick={() => setPdfZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))} className="rounded border px-2 py-0.5">
                -
              </button>
              <span>{Math.round(pdfZoom * 100)}%</span>
              <button onClick={() => setPdfZoom((z) => Math.min(2.5, +(z + 0.15).toFixed(2)))} className="rounded border px-2 py-0.5">
                +
              </button>
            </div>
          )}

          <button onClick={handleAddBookmark} className="rounded-lg border border-slate-300/50 p-1.5 hover:bg-black/5" title="Add Bookmark">
            <Bookmark className="h-4 w-4" />
          </button>
          <button
            onClick={handleSaveHighlight}
            className={`rounded-lg border border-slate-300/50 p-1.5 hover:bg-black/5 ${selectedText ? 'bg-yellow-300 text-slate-900' : ''}`}
            title="Highlight selected text"
          >
            <Highlighter className="h-4 w-4" />
          </button>
          {book?.allowDownload && (
            <button
              onClick={() => api.downloadBookFile(book.id, `${book.title}.${book.format.toLowerCase()}`)}
              className="rounded-lg border border-slate-300/50 p-1.5 hover:bg-black/5"
              title="Download book"
            >
              <Download className="h-4 w-4" />
            </button>
          )}
        </div>
      </header>

      {/* Main Reader Body */}
      <div className="flex flex-1 overflow-hidden">
        {/* Document Viewport */}
        <div className="relative flex flex-1 flex-col items-center justify-between overflow-auto p-4">
          {loading ? (
            <div className="my-auto text-sm opacity-70">Loading book...</div>
          ) : error ? (
            <div className="my-auto rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
          ) : book?.format === 'PDF' ? (
            <div className="flex flex-1 items-center justify-center overflow-auto">
              <canvas ref={pdfCanvasRef} className="max-w-full rounded shadow-md" />
            </div>
          ) : (
            <div ref={epubViewerRef} className="h-full w-full max-w-4xl" />
          )}

          {/* Bottom Page Navigation */}
          <div className="mt-3 flex items-center gap-4 text-xs">
            <button onClick={goPrev} className="inline-flex items-center gap-1 rounded-lg border border-slate-300/50 px-3 py-1.5 hover:bg-black/5">
              <ChevronLeft className="h-4 w-4" /> Prev
            </button>
            <span>
              Page {currentPage} of {totalPages}
            </span>
            <button onClick={goNext} className="inline-flex items-center gap-1 rounded-lg border border-slate-300/50 px-3 py-1.5 hover:bg-black/5">
              Next <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Annotations & Search Sidebar */}
        <aside className="hidden w-80 flex-col border-l border-slate-300/40 md:flex">
          <div className="flex border-b border-slate-300/40 text-xs font-semibold">
            {[
              { id: 'bookmarks', label: 'Bookmarks', icon: Bookmark },
              { id: 'highlights', label: 'Highlights', icon: Highlighter },
              { id: 'notes', label: 'Notes', icon: MessageSquare },
              { id: 'search', label: 'Search', icon: Search },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id as any)}
                  className={`flex flex-1 items-center justify-center gap-1 py-2.5 ${
                    activeTab === t.id ? 'border-b-2 border-indigo-600 text-indigo-600' : 'opacity-70'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="flex-1 overflow-y-auto p-3 text-xs">
            {activeTab === 'bookmarks' && (
              <div className="space-y-2">
                {bookmarks.length === 0 ? (
                  <p className="opacity-60">No bookmarks yet.</p>
                ) : (
                  bookmarks.map((b) => (
                    <div key={b.id} className="flex items-center justify-between rounded-lg border border-slate-300/40 p-2">
                      <button
                        onClick={() => {
                          if (book?.format === 'PDF' && b.pageNumber) {
                            setCurrentPage(b.pageNumber);
                          } else if (epubRenditionRef.current) {
                            epubRenditionRef.current.display(b.location);
                          }
                        }}
                        className="text-left font-medium hover:underline"
                      >
                        <BookOpen className="mr-1 inline h-3.5 w-3.5" />
                        {b.label}
                      </button>
                      <button
                        onClick={async () => {
                          await api.deleteBookmark(bookId, b.id);
                          setBookmarks((prev) => prev.filter((x) => x.id !== b.id));
                        }}
                        className="opacity-60 hover:text-red-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'highlights' && (
              <div className="space-y-2">
                {highlights.length === 0 ? (
                  <p className="opacity-60">Select text in EPUB and click the highlight icon to save.</p>
                ) : (
                  highlights.map((h) => (
                    <div key={h.id} className="rounded-lg border border-slate-300/40 p-2">
                      <p className="italic">&ldquo;{h.selectedText}&rdquo;</p>
                      <div className="mt-1 flex justify-end">
                        <button
                          onClick={async () => {
                            await api.deleteHighlight(bookId, h.id);
                            setHighlights((prev) => prev.filter((x) => x.id !== h.id));
                          }}
                          className="opacity-60 hover:text-red-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'notes' && (
              <div className="space-y-3">
                <form onSubmit={handleAddNote} className="space-y-2">
                  <textarea
                    rows={3}
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder={`Add a private note for page ${currentPage}...`}
                    className="w-full rounded-lg border border-slate-300/60 bg-transparent p-2 text-xs"
                  />
                  <button
                    type="submit"
                    className="w-full rounded-lg bg-indigo-600 py-1.5 font-semibold text-white hover:bg-indigo-700"
                  >
                    Save Note
                  </button>
                </form>
                <div className="space-y-2">
                  {notes.map((n) => (
                    <div key={n.id} className="rounded-lg border border-slate-300/40 p-2">
                      <div className="flex items-center justify-between opacity-60">
                        <span>{n.pageNumber ? `Page ${n.pageNumber}` : 'Note'}</span>
                        <button
                          onClick={async () => {
                            await api.deleteNote(bookId, n.id);
                            setNotes((prev) => prev.filter((x) => x.id !== n.id));
                          }}
                          className="hover:text-red-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="mt-1 whitespace-pre-wrap">{n.content}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'search' && (
              <div className="space-y-3">
                <form onSubmit={handleInBookSearch} className="flex gap-1.5">
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search in book..."
                    className="flex-1 rounded-lg border border-slate-300/60 bg-transparent px-2 py-1.5"
                  />
                  <button type="submit" className="rounded-lg bg-indigo-600 px-3 py-1.5 font-semibold text-white">
                    Go
                  </button>
                </form>
                <div className="space-y-2">
                  {searchResults.map((r, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        if (r.page) setCurrentPage(r.page);
                        if (r.cfi) epubRenditionRef.current?.display(r.cfi);
                      }}
                      className="block w-full rounded-lg border border-slate-300/40 p-2 text-left hover:bg-black/5"
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
