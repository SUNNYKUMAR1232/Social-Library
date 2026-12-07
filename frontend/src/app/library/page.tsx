'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  BookOpen, Download, FolderPlus, Pencil, Plus, Search, Trash2, Upload, X,
} from 'lucide-react';
import { Navbar } from '@/components/Navbar';
import { api, Book, BookCollection, getToken, LibraryItem, UserProfile } from '@/lib/api';

export default function LibraryPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [collections, setCollections] = useState<BookCollection[]>([]);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>('');
  const [query, setQuery] = useState('');
  const [formatFilter, setFormatFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Upload modal
  const [showUpload, setShowUpload] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadAuthor, setUploadAuthor] = useState('');
  const [uploadIsbn, setUploadIsbn] = useState('');
  const [uploadCategory, setUploadCategory] = useState('');
  const [uploadLicense, setUploadLicense] = useState('USER_PRIVATE');
  const [uploadPublic, setUploadPublic] = useState(false);
  const [uploading, setUploading] = useState(false);

  // New collection
  const [newColName, setNewColName] = useState('');

  // Edit metadata modal
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editAuthor, setEditAuthor] = useState('');
  const [editIsbn, setEditIsbn] = useState('');
  const [editCategory, setEditCategory] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [libRes, colsRes] = await Promise.all([
        api.getLibrary({
          q: query || undefined,
          format: formatFilter || undefined,
          collectionId: selectedCollectionId || undefined,
        }),
        api.getCollections(),
      ]);
      setItems(libRes.content);
      setCollections(colsRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load library');
    } finally {
      setLoading(false);
    }
  }, [query, formatFilter, selectedCollectionId]);

  useEffect(() => {
    if (!getToken()) {
      router.replace('/login');
      return;
    }
    api.me().then(setUser).catch(() => router.replace('/login'));
  }, [router]);

  useEffect(() => {
    if (getToken()) {
      loadData();
    }
  }, [loadData]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadFile) return;
    setUploading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', uploadFile);
      if (uploadTitle) fd.append('title', uploadTitle);
      if (uploadAuthor) fd.append('author', uploadAuthor);
      if (uploadIsbn) fd.append('isbn', uploadIsbn);
      if (uploadCategory) fd.append('category', uploadCategory);
      fd.append('licenseType', uploadLicense);
      fd.append('publicCatalog', String(uploadPublic));
      await api.uploadBook(fd);
      setShowUpload(false);
      setUploadFile(null);
      setUploadTitle('');
      setUploadAuthor('');
      setUploadIsbn('');
      setUploadCategory('');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColName.trim()) return;
    try {
      await api.createCollection({ name: newColName.trim() });
      setNewColName('');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create collection');
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBook) return;
    try {
      await api.updateBook(editingBook.id, {
        title: editTitle,
        author: editAuthor,
        isbn: editIsbn || null,
        category: editCategory || null,
      });
      setEditingBook(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update metadata');
    }
  };

  const handleMoveToTrash = async (bookId: string) => {
    try {
      await api.moveToTrash(bookId);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to move book to trash');
    }
  };

  const handleAssignCollection = async (bookId: string, collectionId: string) => {
    if (!collectionId) return;
    try {
      await api.addBookToCollection(collectionId, bookId);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add book to collection');
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar userName={user?.name} />

      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row">
        {/* Collections Sidebar */}
        <aside className="w-full shrink-0 lg:w-64">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">Collections</h2>
            <ul className="mt-3 space-y-1">
              <li>
                <button
                  onClick={() => setSelectedCollectionId('')}
                  className={`w-full rounded-lg px-3 py-2 text-left text-sm font-medium ${
                    selectedCollectionId === '' ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  All Books
                </button>
              </li>
              {collections.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-1">
                  <button
                    onClick={() => setSelectedCollectionId(c.id)}
                    className={`flex-1 truncate rounded-lg px-3 py-2 text-left text-sm font-medium ${
                      selectedCollectionId === c.id
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {c.name} <span className="text-xs text-slate-400">({c.bookCount})</span>
                  </button>
                  <button
                    onClick={async () => {
                      await api.deleteCollection(c.id);
                      if (selectedCollectionId === c.id) setSelectedCollectionId('');
                      loadData();
                    }}
                    title="Delete collection"
                    className="rounded p-1 text-slate-400 hover:text-red-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>

            <form onSubmit={handleCreateCollection} className="mt-4 flex gap-1.5">
              <input
                type="text"
                placeholder="New collection..."
                value={newColName}
                onChange={(e) => setNewColName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                title="Create collection"
                className="rounded-lg bg-slate-900 p-1.5 text-white hover:bg-slate-700"
              >
                <FolderPlus className="h-4 w-4" />
              </button>
            </form>
          </div>
        </aside>

        {/* Main Library Area */}
        <main className="flex-1">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h1 className="text-2xl font-bold text-slate-900">Personal Library</h1>
            <button
              onClick={() => setShowUpload(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              <Upload className="h-4 w-4" />
              Upload Book
            </button>
          </div>

          {/* Search & Filter */}
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by title, author, or ISBN..."
                className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <select
              value={formatFilter}
              onChange={(e) => setFormatFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
            >
              <option value="">All Formats</option>
              <option value="PDF">PDF</option>
              <option value="EPUB">EPUB</option>
            </select>
          </div>

          {error && <div className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

          {loading ? (
            <div className="mt-10 text-center text-sm text-slate-500">Loading library...</div>
          ) : items.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
              <BookOpen className="mx-auto h-10 w-10 text-slate-400" />
              <h3 className="mt-3 text-base font-semibold text-slate-900">No books found</h3>
              <p className="mt-1 text-sm text-slate-500">
                Upload a PDF or EPUB book, or add one from the public catalog.
              </p>
            </div>
          ) : (
            <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {items.map(({ book }) => (
                <div
                  key={book.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex rounded-md bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700">
                        {book.format}
                      </span>
                      <span className="text-xs text-slate-400">{formatBytes(book.fileSizeBytes)}</span>
                    </div>
                    <h3 className="mt-3 line-clamp-2 text-base font-bold text-slate-900">{book.title}</h3>
                    <p className="mt-1 text-sm text-slate-600">{book.author}</p>
                    {book.category && (
                      <span className="mt-2 inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
                        {book.category}
                      </span>
                    )}
                  </div>

                  <div className="mt-5 space-y-2 border-t border-slate-100 pt-3">
                    {collections.length > 0 && (
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          handleAssignCollection(book.id, e.target.value);
                          e.target.value = '';
                        }}
                        className="w-full rounded-lg border border-slate-200 px-2 py-1 text-xs text-slate-600"
                      >
                        <option value="" disabled>
                          + Add to collection...
                        </option>
                        {collections.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    )}

                    <div className="flex items-center justify-between gap-2">
                      <Link
                        href={`/read/${book.id}`}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                      >
                        <BookOpen className="h-3.5 w-3.5" />
                        Read
                      </Link>
                      {(book.allowDownload || book.uploadedById === user?.id) && (
                        <button
                          onClick={() =>
                            api.downloadBookFile(book.id, `${book.title}.${book.format.toLowerCase()}`)
                          }
                          title="Download for offline reading"
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                        >
                          <Download className="h-4 w-4" />
                        </button>
                      )}
                      {book.uploadedById === user?.id && (
                        <button
                          onClick={() => {
                            setEditingBook(book);
                            setEditTitle(book.title);
                            setEditAuthor(book.author);
                            setEditIsbn(book.isbn || '');
                            setEditCategory(book.category || '');
                          }}
                          title="Edit metadata"
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                      )}
                      <button
                        onClick={() => handleMoveToTrash(book.id)}
                        title="Move to trash"
                        className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>

      {/* Upload Modal */}
      {showUpload && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">Upload Book (PDF / EPUB)</h2>
              <button onClick={() => setShowUpload(false)} className="text-slate-400 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleUpload} className="mt-4 space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700">Book File *</label>
                <input
                  type="file"
                  accept=".pdf,.epub,application/pdf,application/epub+zip"
                  required
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="mt-1 w-full text-sm"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Title</label>
                  <input
                    type="text"
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    placeholder="Auto-detected from filename if blank"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Author</label>
                  <input
                    type="text"
                    value={uploadAuthor}
                    onChange={(e) => setUploadAuthor(e.target.value)}
                    placeholder="Unknown Author"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">ISBN</label>
                  <input
                    type="text"
                    value={uploadIsbn}
                    onChange={(e) => setUploadIsbn(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Category</label>
                  <input
                    type="text"
                    value={uploadCategory}
                    onChange={(e) => setUploadCategory(e.target.value)}
                    placeholder="e.g. Science, Fiction"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Distribution Rights / License</label>
                <select
                  value={uploadLicense}
                  onChange={(e) => {
                    setUploadLicense(e.target.value);
                    if (e.target.value === 'USER_PRIVATE') setUploadPublic(false);
                  }}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                >
                  <option value="USER_PRIVATE">User Private Upload (Personal only)</option>
                  <option value="PUBLIC_DOMAIN">Public Domain</option>
                  <option value="OPEN_LICENSE">Open License (CC / Open Access)</option>
                  <option value="PUBLISHER_LICENSED">Publisher Authorized</option>
                </select>
              </div>
              {uploadLicense !== 'USER_PRIVATE' && (
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={uploadPublic}
                    onChange={(e) => setUploadPublic(e.target.checked)}
                  />
                  Publish to Shared Public Catalog
                </label>
              )}
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowUpload(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                >
                  <Plus className="h-4 w-4" />
                  {uploading ? 'Uploading...' : 'Upload Book'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Metadata Modal */}
      {editingBook && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <h2 className="text-lg font-bold text-slate-900">Edit Book Metadata</h2>
            <form onSubmit={handleSaveEdit} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700">Title</label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Author</label>
                <input
                  type="text"
                  required
                  value={editAuthor}
                  onChange={(e) => setEditAuthor(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">ISBN</label>
                <input
                  type="text"
                  value={editIsbn}
                  onChange={(e) => setEditIsbn(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700">Category</label>
                <input
                  type="text"
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingBook(null)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
