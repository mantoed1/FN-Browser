import { useState, type FormEvent } from 'react';
import { Bookmark, Check, Clock, ExternalLink, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import type { BookmarkItem, HistoryEntry } from '../../engine/browserModel';

interface LibraryPageProps {
  mode: 'bookmarks' | 'history';
  bookmarks: BookmarkItem[];
  history: HistoryEntry[];
  isIncognito: boolean;
  onNavigate: (url: string) => void;
  onAddBookmark: (title: string, url: string, folder?: string) => void;
  onEditBookmark: (
    id: string,
    patch: { title: string; url: string; folder: string }
  ) => void;
  onDeleteBookmark: (id: string) => void;
  onDeleteHistoryItem: (id: string) => void;
  onClearHistory: () => void;
  onSwitchMode: (url: string) => void;
}

export function LibraryPage({
  mode,
  bookmarks,
  history,
  isIncognito,
  onNavigate,
  onAddBookmark,
  onEditBookmark,
  onDeleteBookmark,
  onDeleteHistoryItem,
  onClearHistory,
  onSwitchMode,
}: LibraryPageProps) {
  const [search, setSearch] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editUrl, setEditUrl] = useState('');
  const [editFolder, setEditFolder] = useState('');

  const normalizedSearch = search.trim().toLowerCase();

  const filteredBookmarks = bookmarks.filter(
    (b) =>
      b.title.toLowerCase().includes(normalizedSearch) ||
      b.url.toLowerCase().includes(normalizedSearch) ||
      b.folder.toLowerCase().includes(normalizedSearch)
  );

  const filteredHistory = history.filter(
    (h) =>
      h.title.toLowerCase().includes(normalizedSearch) ||
      h.url.toLowerCase().includes(normalizedSearch)
  );

  const handleAddSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newUrl.trim()) {
      setFormError('Judul dan alamat URL wajib diisi.');
      return;
    }
    setFormError(null);
    onAddBookmark(newTitle.trim(), newUrl.trim());
    setNewTitle('');
    setNewUrl('');
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="space-y-1">
          <h1 className="text-xl font-display font-bold text-slate-900 dark:text-slate-100">
            {mode === 'bookmarks' ? 'Penanda Halaman (Bookmarks)' : 'Riwayat Penjelajahan'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Pencarian instan berbasis SQLite FTS · Jejak memori minimal
          </p>
        </div>

        <div
          role="group"
          aria-label="Pilih daftar pustaka"
          className="inline-flex items-center p-1 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
        >
          <button
            type="button"
            onClick={() => onSwitchMode('fn://bookmarks')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap transition-colors ${
              mode === 'bookmarks'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>Penanda ({bookmarks.length})</span>
          </button>
          <button
            type="button"
            onClick={() => onSwitchMode('fn://history')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap transition-colors ${
              mode === 'history'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Riwayat ({history.length})</span>
          </button>
        </div>
      </div>

      {/* Instant Search + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-[240px] border border-slate-200 dark:border-slate-800 rounded-md bg-white dark:bg-slate-900 px-3 py-2">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label={mode === 'bookmarks' ? 'Cari penanda halaman' : 'Cari riwayat penjelajahan'}
            placeholder={
              mode === 'bookmarks'
                ? 'Cari penanda berdasarkan judul atau URL...'
                : 'Cari riwayat berdasarkan judul atau URL...'
            }
            className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
        </div>

        {mode === 'history' && history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-red-200 dark:border-red-900 text-xs font-semibold text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Hapus Semua Riwayat</span>
          </button>
        )}
      </div>

      {mode === 'history' && isIncognito && (
        <div className="p-3.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-900 dark:text-amber-200">
          Mode Penyamaran sedang aktif. Kunjungan halaman selama sesi ini tidak dicatat ke daftar riwayat.
        </div>
      )}

      {mode === 'bookmarks' && (
        <form
          onSubmit={handleAddSubmit}
          className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3"
        >
          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            Tambah Penanda Baru
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              aria-label="Judul penanda baru"
              placeholder="Judul halaman"
              className="px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-600"
            />
            <input
              type="text"
              value={newUrl}
              onChange={(e) => setNewUrl(e.target.value)}
              aria-label="URL penanda baru"
              placeholder="https://contoh.id atau fn://..."
              className="px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-600"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-sky-600 hover:bg-sky-700 text-xs font-semibold text-white whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Simpan Penanda</span>
            </button>
          </div>
          {formError && (
            <p role="alert" className="text-xs text-red-600 dark:text-red-400">
              {formError}
            </p>
          )}
        </form>
      )}

      {/* List Table */}
      <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
        {mode === 'bookmarks' ? (
          filteredBookmarks.length === 0 ? (
            <div className="px-6 py-10 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Tidak ada penanda yang cocok.
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Tambahkan penanda melalui formulir di atas atau klik ikon bintang di bilah alamat.
              </p>
            </div>
          ) : (
            filteredBookmarks.map((bm) => {
              const isEditing = editingId === bm.id;
              if (isEditing) {
                return (
                  <div
                    key={bm.id}
                    className="px-4 py-3 bg-slate-50 dark:bg-slate-800/40 space-y-2.5"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        aria-label="Edit nama penanda"
                        placeholder="Nama penanda"
                        className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-600"
                      />
                      <input
                        type="text"
                        value={editFolder}
                        onChange={(e) => setEditFolder(e.target.value)}
                        aria-label="Edit folder penanda"
                        placeholder="Folder"
                        className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-600"
                      />
                      <input
                        type="text"
                        value={editUrl}
                        onChange={(e) => setEditUrl(e.target.value)}
                        aria-label="Edit URL penanda"
                        placeholder="https://..."
                        className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-sky-600"
                      />
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Batal</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!editTitle.trim() || !editUrl.trim()) return;
                          onEditBookmark(bm.id, {
                            title: editTitle.trim(),
                            url: editUrl.trim(),
                            folder: editFolder.trim() || 'Tersimpan',
                          });
                          setEditingId(null);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-sky-600 hover:bg-sky-700 text-xs font-semibold text-white"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Simpan Perubahan</span>
                      </button>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={bm.id}
                  className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <div className="min-w-0 space-y-0.5">
                    <button
                      type="button"
                      onClick={() => onNavigate(bm.url)}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-900 dark:text-slate-100 hover:text-sky-600 dark:hover:text-sky-400 text-left"
                    >
                      <span className="truncate">{bm.title}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                    </button>
                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                      {bm.folder} · {bm.url}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(bm.id);
                        setEditTitle(bm.title);
                        setEditFolder(bm.folder);
                        setEditUrl(bm.url);
                      }}
                      aria-label={`Edit penanda ${bm.title}`}
                      title="Edit penanda"
                      className="p-2 rounded text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteBookmark(bm.id)}
                      aria-label={`Hapus penanda ${bm.title}`}
                      title="Hapus penanda"
                      className="p-2 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )
        ) : filteredHistory.length === 0 ? (
          <div className="px-6 py-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              Riwayat penjelajahan kosong.
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Kunjungi halaman dalam mode normal untuk mencatat riwayat di penyimpanan lokal.
            </p>
          </div>
        ) : (
          filteredHistory.map((item) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
            >
              <div className="min-w-0 space-y-0.5">
                <button
                  type="button"
                  onClick={() => onNavigate(item.url)}
                  className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-900 dark:text-slate-100 hover:text-sky-600 dark:hover:text-sky-400 text-left"
                >
                  <span className="truncate">{item.title}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                </button>
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate tabular-nums">
                  {new Date(item.visitedAt).toLocaleTimeString('id-ID', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}{' '}
                  · {item.url}
                </p>
              </div>

              <button
                type="button"
                onClick={() => onDeleteHistoryItem(item.id)}
                aria-label={`Hapus riwayat ${item.title}`}
                className="p-2 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
