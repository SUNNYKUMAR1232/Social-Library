export const API_BASE = process.env.NEXT_PUBLIC_API_URL || '/api';

export interface UserProfile {
  id: string;
  name: string;
  username: string;
  email: string;
  role: string;
  trashRetentionDays: number | null;
  readerTheme: 'light' | 'dark' | 'sepia';
  readerFontSize: number;
  readerFontFamily: 'serif' | 'sans' | 'mono';
  readerLineSpacing: number;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string | null;
  description: string | null;
  category: string | null;
  tags: string | null;
  format: 'PDF' | 'EPUB';
  fileSizeBytes: number;
  licenseType: string;
  publicCatalog: boolean;
  allowDownload: boolean;
  uploadedById: string;
  createdAt: string;
}

export interface LibraryItem {
  libraryEntryId: string;
  book: Book;
  addedAt: string;
  deletedAt: string | null;
  expiresAt: string | null;
}

export interface BookCollection {
  id: string;
  name: string;
  description: string | null;
  bookCount: number;
  bookIds: string[];
  createdAt: string;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface ReadingProgress {
  location: string;
  percentage: number;
  currentPage: number;
  totalPages: number;
  updatedAt: string | null;
}

export interface BookmarkItem {
  id: string;
  location: string;
  pageNumber: number | null;
  label: string;
  createdAt: string;
}

export interface HighlightItem {
  id: string;
  location: string;
  selectedText: string;
  color: string;
  note: string | null;
  createdAt: string;
}

export interface NoteItem {
  id: string;
  location: string;
  pageNumber: number | null;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReaderState {
  progress: ReadingProgress;
  bookmarks: BookmarkItem[];
  highlights: HighlightItem[];
  notes: NoteItem[];
}

const TOKEN_KEY = 'openshelf_token';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers = new Headers(init.headers);
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  if (res.status === 204) {
    return undefined as T;
  }
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new Error(data?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const api = {
  register: (body: { name: string; username: string; email: string; password: string }) =>
    request<{ token: string; user: UserProfile }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  login: (body: { identifier: string; password: string }) =>
    request<{ token: string; user: UserProfile }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  me: () => request<UserProfile>('/users/me'),

  updateSettings: (body: {
    trashRetentionDays: number | null;
    readerTheme?: string;
    readerFontSize?: number;
    readerFontFamily?: string;
    readerLineSpacing?: number;
  }) =>
    request<UserProfile>('/users/me/settings', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  getLibrary: (params: { q?: string; format?: string; collectionId?: string; page?: number; size?: number }) => {
    const sp = new URLSearchParams();
    if (params.q) sp.set('q', params.q);
    if (params.format) sp.set('format', params.format);
    if (params.collectionId) sp.set('collectionId', params.collectionId);
    sp.set('page', String(params.page ?? 0));
    sp.set('size', String(params.size ?? 24));
    return request<PageResponse<LibraryItem>>(`/library?${sp.toString()}`);
  },

  uploadBook: (formData: FormData) =>
    request<Book>('/books/upload', {
      method: 'POST',
      body: formData,
    }),

  updateBook: (bookId: string, body: Partial<Pick<Book, 'title' | 'author' | 'isbn' | 'description' | 'category' | 'tags' | 'allowDownload'>>) =>
    request<Book>(`/books/${bookId}`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  getBook: (bookId: string) => request<Book>(`/books/${bookId}`),

  browseCatalog: (params: { q?: string; format?: string; page?: number }) => {
    const sp = new URLSearchParams();
    if (params.q) sp.set('q', params.q);
    if (params.format) sp.set('format', params.format);
    sp.set('page', String(params.page ?? 0));
    return request<PageResponse<Book>>(`/catalog?${sp.toString()}`);
  },

  addToLibrary: (bookId: string) =>
    request<LibraryItem>(`/library/${bookId}`, { method: 'POST' }),

  moveToTrash: (bookId: string) =>
    request<LibraryItem>(`/library/${bookId}`, { method: 'DELETE' }),

  getTrash: () => request<LibraryItem[]>('/library/trash'),

  restoreFromTrash: (bookId: string) =>
    request<LibraryItem>(`/library/${bookId}/restore`, { method: 'POST' }),

  permanentlyDelete: (bookId: string) =>
    request<void>(`/library/${bookId}/permanent`, { method: 'DELETE' }),

  getCollections: () => request<BookCollection[]>('/collections'),

  createCollection: (body: { name: string; description?: string }) =>
    request<BookCollection>('/collections', {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  deleteCollection: (id: string) =>
    request<void>(`/collections/${id}`, { method: 'DELETE' }),

  addBookToCollection: (collectionId: string, bookId: string) =>
    request<BookCollection>(`/collections/${collectionId}/books/${bookId}`, { method: 'POST' }),

  removeBookFromCollection: (collectionId: string, bookId: string) =>
    request<BookCollection>(`/collections/${collectionId}/books/${bookId}`, { method: 'DELETE' }),

  // Reader (Phase 2)
  getReaderState: (bookId: string) => request<ReaderState>(`/reader/${bookId}/state`),

  saveProgress: (bookId: string, body: { location: string; percentage: number; currentPage: number; totalPages: number }) =>
    request<ReadingProgress>(`/reader/${bookId}/progress`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),

  addBookmark: (bookId: string, body: { location: string; pageNumber?: number; label: string }) =>
    request<BookmarkItem>(`/reader/${bookId}/bookmarks`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  deleteBookmark: (bookId: string, bookmarkId: string) =>
    request<void>(`/reader/${bookId}/bookmarks/${bookmarkId}`, { method: 'DELETE' }),

  addHighlight: (bookId: string, body: { location: string; selectedText: string; color?: string; note?: string }) =>
    request<HighlightItem>(`/reader/${bookId}/highlights`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  deleteHighlight: (bookId: string, highlightId: string) =>
    request<void>(`/reader/${bookId}/highlights/${highlightId}`, { method: 'DELETE' }),

  addNote: (bookId: string, body: { location?: string; pageNumber?: number; content: string }) =>
    request<NoteItem>(`/reader/${bookId}/notes`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  deleteNote: (bookId: string, noteId: string) =>
    request<void>(`/reader/${bookId}/notes/${noteId}`, { method: 'DELETE' }),

  fetchBookArrayBuffer: async (bookId: string): Promise<ArrayBuffer> => {
    const token = getToken();
    const res = await fetch(`${API_BASE}/books/${bookId}/file`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      throw new Error('Failed to load book file');
    }
    return res.arrayBuffer();
  },

  downloadBookFile: async (bookId: string, filename: string): Promise<void> => {
    const token = getToken();
    const res = await fetch(`${API_BASE}/books/${bookId}/file?download=true`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) {
      throw new Error('Download not permitted or failed');
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};
