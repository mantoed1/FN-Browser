import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Clock,
  Cpu,
  Download,
  EyeOff,
  Home,
  Lock,
  Moon,
  MoreVertical,
  Pencil,
  Plus,
  RotateCw,
  Shield,
  ShieldOff,
  SlidersHorizontal,
  Star,
  Sun,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import type {
  BookmarkItem,
  BrowserSettings,
  BrowserTab,
  DownloadItem,
  TelemetrySummary,
} from '../engine/browserModel';

interface NavToolbarProps {
  activeTab: BrowserTab;
  settings: BrowserSettings;
  telemetry: TelemetrySummary;
  isBookmarked: boolean;
  activeBookmark?: BookmarkItem;
  isIncognito: boolean;
  downloads: DownloadItem[];
  downloadsOpen: boolean;
  boostFeedback: string | null;
  onBack: () => void;
  onForward: () => void;
  onReload: () => void;
  onHome: () => void;
  onNewTab: () => void;
  onNavigateOmnibox: (value: string) => void;
  onToggleSearchEngine: () => void;
  onSaveBookmark: (input: {
    id?: string;
    title: string;
    url: string;
    folder?: string;
  }) => void;
  onDeleteBookmark: (id: string) => void;
  onBoostRam: () => void;
  onToggleAdBlocker: () => void;
  onToggleDownloads: () => void;
  onToggleIncognito: () => void;
  onToggleTheme: () => void;
  onOpenSettings: () => void;
}

export function NavToolbar({
  activeTab,
  settings,
  telemetry,
  isBookmarked,
  activeBookmark,
  isIncognito,
  downloads,
  downloadsOpen,
  boostFeedback,
  onBack,
  onForward,
  onReload,
  onHome,
  onNewTab,
  onNavigateOmnibox,
  onToggleSearchEngine,
  onSaveBookmark,
  onDeleteBookmark,
  onBoostRam,
  onToggleAdBlocker,
  onToggleDownloads,
  onToggleIncognito,
  onToggleTheme,
  onOpenSettings,
}: NavToolbarProps) {
  const [omniboxValue, setOmniboxValue] = useState(activeTab.url);
  const [menuOpen, setMenuOpen] = useState(false);
  const [bookmarkPopoverOpen, setBookmarkPopoverOpen] = useState(false);
  const [bmTitleDraft, setBmTitleDraft] = useState('');
  const [bmFolderDraft, setBmFolderDraft] = useState('Tersimpan');
  const [bmUrlDraft, setBmUrlDraft] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);
  const bookmarkRef = useRef<HTMLDivElement>(null);
  const bmTitleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setOmniboxValue(activeTab.url);
    setBookmarkPopoverOpen(false);
  }, [activeTab.id, activeTab.url]);

  useEffect(() => {
    if (!bookmarkPopoverOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (bookmarkRef.current && !bookmarkRef.current.contains(e.target as Node)) {
        setBookmarkPopoverOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setBookmarkPopoverOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [bookmarkPopoverOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [menuOpen]);

  const canGoBack = activeTab.historyIndex > 0;
  const canGoForward = activeTab.historyIndex < activeTab.historyStack.length - 1;
  const activeDownloads = downloads.filter((d) => d.status === 'downloading').length;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onNavigateOmnibox(omniboxValue);
  };

  const handleOpenBookmarkEditor = () => {
    if (bookmarkPopoverOpen) {
      setBookmarkPopoverOpen(false);
      return;
    }
    setBmTitleDraft(activeBookmark?.title ?? activeTab.title ?? activeTab.url);
    setBmFolderDraft(activeBookmark?.folder ?? 'Tersimpan');
    setBmUrlDraft(activeBookmark?.url ?? activeTab.url);
    setBookmarkPopoverOpen(true);
    window.setTimeout(() => {
      bmTitleInputRef.current?.focus();
      bmTitleInputRef.current?.select();
    }, 10);
  };

  const handleCommitBookmark = () => {
    const cleanUrl = bmUrlDraft.trim() || activeTab.url;
    onSaveBookmark({
      id: activeBookmark?.id,
      title: bmTitleDraft.trim() || cleanUrl,
      url: cleanUrl,
      folder: bmFolderDraft.trim() || 'Tersimpan',
    });
    setBookmarkPopoverOpen(false);
  };

  const ramStatusTone =
    telemetry.totalRamMb <= 450
      ? 'text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/50'
      : telemetry.totalRamMb <= 600
        ? 'text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/50'
        : 'text-red-700 dark:text-red-400 border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/50';

  return (
    <div
      className={`flex flex-wrap lg:flex-nowrap items-center gap-2 px-3 py-1.5 border-b ${
        isIncognito
          ? 'bg-[#28292e] border-slate-800 text-slate-100'
          : 'bg-white dark:bg-[#35363a] border-slate-200 dark:border-[#202124] text-[#1f1f1f] dark:text-[#e8eaed]'
      }`}
    >
      {/* Navigation Controls */}
      <div className="flex items-center gap-0.5 shrink-0">
        <button
          type="button"
          onClick={onBack}
          disabled={!canGoBack}
          aria-label="Kembali ke halaman sebelumnya"
          title="Kembali"
          className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[#444746] dark:text-[#e8eaed] hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b57d0] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onForward}
          disabled={!canGoForward}
          aria-label="Maju ke halaman berikutnya"
          title="Maju"
          className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[#444746] dark:text-[#e8eaed] hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b57d0] transition-colors"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onReload}
          aria-label="Muat ulang halaman"
          title="Muat Ulang"
          className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[#444746] dark:text-[#e8eaed] hover:bg-black/5 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b57d0] transition-colors"
        >
          <RotateCw className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onHome}
          aria-label="Buka beranda Google"
          title="Beranda"
          className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[#444746] dark:text-[#e8eaed] hover:bg-black/5 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b57d0] transition-colors"
        >
          <Home className="w-4 h-4" />
        </button>
      </div>

      {/* Chrome Refresh Pill Omnibox */}
      <form
        onSubmit={handleSubmit}
        className={`flex items-center flex-1 min-w-[200px] h-8 rounded-full border-2 pl-2.5 pr-1 gap-2 transition-colors ${
          isIncognito
            ? 'bg-[#1b1c20] border-transparent focus-within:border-amber-400'
            : 'bg-[#edf2fa] dark:bg-[#202124] border-transparent focus-within:bg-white dark:focus-within:bg-[#292a2d] focus-within:border-[#0b57d0] dark:focus-within:border-[#8ab4f8]'
        }`}
      >
        <Lock className="w-3.5 h-3.5 text-[#444746] dark:text-[#9aa0a6] shrink-0" aria-hidden="true" />

        <input
          type="text"
          value={omniboxValue}
          onChange={(e) => setOmniboxValue(e.target.value)}
          onFocus={(e) => e.currentTarget.select()}
          aria-label="Bilah alamat dan pencarian Omnibox"
          placeholder="Telusuri di Google atau ketik URL (mis. youtube.com, wikipedia.org)"
          className="w-full bg-transparent text-sm text-[#1f1f1f] dark:text-[#e8eaed] placeholder:text-slate-500 focus:outline-none"
        />

        <button
          type="button"
          onClick={onToggleSearchEngine}
          aria-label={`Mesin pencari aktif: ${settings.searchEngine === 'google' ? 'Google' : 'DuckDuckGo'}. Klik untuk ganti`}
          title="Ganti Mesin Pencari (Google / DuckDuckGo)"
          className="hidden sm:inline-flex px-2 py-0.5 text-[11px] font-medium rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#292a2d] text-slate-600 dark:text-slate-300 hover:border-[#0b57d0] whitespace-nowrap shrink-0 transition-colors"
        >
          {settings.searchEngine === 'google' ? 'Google' : 'DuckDuckGo'}
        </button>

        <div className="relative shrink-0" ref={bookmarkRef}>
          <button
            type="button"
            onClick={handleOpenBookmarkEditor}
            aria-expanded={bookmarkPopoverOpen}
            aria-label={
              isBookmarked
                ? 'Edit penanda halaman ini'
                : 'Simpan halaman ini ke penanda (ubah nama)'
            }
            title={isBookmarked ? 'Edit Penanda' : 'Simpan Penanda'}
            className={`p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 shrink-0 transition-colors ${
              isBookmarked
                ? 'text-amber-500'
                : 'text-[#444746] dark:text-[#9aa0a6] hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            {isBookmarked ? (
              <Star className="w-4 h-4" fill="currentColor" />
            ) : (
              <Star className="w-4 h-4" fill="none" />
            )}
          </button>

          {bookmarkPopoverOpen && (
            <div
              role="dialog"
              aria-label={isBookmarked ? 'Edit penanda' : 'Tambahkan penanda'}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  e.stopPropagation();
                  handleCommitBookmark();
                }
              }}
              className="absolute right-0 top-9 z-50 w-80 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#292a2d] p-4 shadow-xl text-xs text-[#1f1f1f] dark:text-[#e8eaed] space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                  {isBookmarked ? (
                    <Pencil className="w-3.5 h-3.5 text-[#0b57d0] dark:text-[#8ab4f8]" />
                  ) : (
                    <Star className="w-3.5 h-3.5 text-amber-500" />
                  )}
                  <span>{isBookmarked ? 'Edit penanda' : 'Tambahkan penanda'}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setBookmarkPopoverOpen(false)}
                  aria-label="Tutup dialog penanda"
                  className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 text-slate-500"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-2.5">
                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Nama penanda
                  </span>
                  <input
                    ref={bmTitleInputRef}
                    type="text"
                    value={bmTitleDraft}
                    onChange={(e) => setBmTitleDraft(e.target.value)}
                    placeholder="Masukkan nama penanda"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-[#202124] text-xs text-[#1f1f1f] dark:text-[#e8eaed] focus:outline-none focus:border-[#0b57d0] dark:focus:border-[#8ab4f8]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Folder
                  </span>
                  <input
                    type="text"
                    value={bmFolderDraft}
                    onChange={(e) => setBmFolderDraft(e.target.value)}
                    placeholder="Tersimpan"
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-[#202124] text-xs text-[#1f1f1f] dark:text-[#e8eaed] focus:outline-none focus:border-[#0b57d0] dark:focus:border-[#8ab4f8]"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Alamat URL
                  </span>
                  <input
                    type="text"
                    value={bmUrlDraft}
                    onChange={(e) => setBmUrlDraft(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-[#202124] text-xs font-mono text-[#1f1f1f] dark:text-[#e8eaed] focus:outline-none focus:border-[#0b57d0] dark:focus:border-[#8ab4f8]"
                  />
                </label>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                {activeBookmark ? (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteBookmark(activeBookmark.id);
                      setBookmarkPopoverOpen(false);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-red-200 dark:border-red-900/70 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 font-medium"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Hapus</span>
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setBookmarkPopoverOpen(false)}
                    className="px-3 py-1.5 rounded-full border border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700/60 font-medium"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={handleCommitBookmark}
                    className="px-3.5 py-1.5 rounded-full bg-[#0b57d0] hover:bg-[#0842a0] text-white font-semibold"
                  >
                    {isBookmarked ? 'Simpan' : 'Simpan'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </form>

      {/* Optimization & Chrome Utility Controls */}
      <div className="flex items-center gap-1.5 w-full lg:w-auto flex-wrap lg:flex-nowrap justify-between lg:justify-end">
        <button
          type="button"
          onClick={onBoostRam}
          aria-label="Boost RAM: bersihkan cache dan tidurkan tab latar belakang"
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#0b57d0] text-white hover:bg-[#0842a0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b57d0] whitespace-nowrap shrink-0 transition-colors"
        >
          <Zap className="w-3.5 h-3.5" />
          <span>{boostFeedback ?? 'Boost RAM'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleAdBlocker}
          aria-pressed={settings.adBlockerEnabled}
          aria-label={`Pemblokir iklan dan pelacak: ${settings.adBlockerEnabled ? 'Aktif' : 'Nonaktif'}`}
          title="Blokir Iklan & Tracker Ringan (EasyList)"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
            settings.adBlockerEnabled
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300'
              : 'bg-slate-100 dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-400'
          }`}
        >
          {settings.adBlockerEnabled ? (
            <Shield className="w-3.5 h-3.5" />
          ) : (
            <ShieldOff className="w-3.5 h-3.5" />
          )}
          <span className="tabular-nums">
            {settings.adBlockerEnabled ? `Blokir: ${telemetry.blockedRequestsCount}` : 'Iklan Off'}
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleDownloads}
          aria-expanded={downloadsOpen}
          aria-label="Buka manajer unduhan"
          title="Unduhan"
          className={`inline-flex items-center gap-1 px-2 h-7 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
            downloadsOpen
              ? 'bg-black/10 dark:bg-white/15'
              : 'hover:bg-black/5 dark:hover:bg-white/10'
          }`}
        >
          <Download className="w-4 h-4" />
          {activeDownloads > 0 && (
            <span className="font-mono tabular-nums text-[#0b57d0] dark:text-[#8ab4f8]">
              {activeDownloads}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleIncognito}
          aria-pressed={isIncognito}
          aria-label={isIncognito ? 'Keluar dari Mode Penyamaran' : 'Aktifkan Mode Penyamaran'}
          title="Mode Penyamaran (InPrivate)"
          className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
            isIncognito
              ? 'bg-amber-500/20 text-amber-300'
              : 'text-[#444746] dark:text-[#e8eaed] hover:bg-black/5 dark:hover:bg-white/10'
          }`}
        >
          <EyeOff className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={settings.theme === 'dark' ? 'Ubah ke Mode Terang' : 'Ubah ke Mode Gelap'}
          title={settings.theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
          className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[#444746] dark:text-[#e8eaed] hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0"
        >
          {settings.theme === 'dark' ? (
            <Sun className="w-4 h-4" />
          ) : (
            <Moon className="w-4 h-4" />
          )}
        </button>

        <div
          data-testid="ram-indicator"
          aria-label={`Penggunaan memori saat ini ${telemetry.totalRamMb} megabita`}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-mono font-semibold tabular-nums whitespace-nowrap shrink-0 ${ramStatusTone}`}
        >
          <span>RAM: {telemetry.totalRamMb} MB</span>
        </div>

        {/* Chrome 3-Dot Menu */}
        <div className="relative shrink-0" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-label="Sesuaikan dan kendalikan FN Browser"
            title="Menu Chrome"
            className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[#444746] dark:text-[#e8eaed] hover:bg-black/5 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b57d0] transition-colors"
          >
            <MoreVertical className="w-4 h-4" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              aria-label="Menu utama FN Browser"
              className="absolute right-0 top-9 z-50 w-64 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#292a2d] py-1.5 shadow-lg text-xs text-[#1f1f1f] dark:text-[#e8eaed]"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onNewTab();
                }}
                className="w-full flex items-center justify-between px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-700/60"
              >
                <span className="inline-flex items-center gap-2.5">
                  <Plus className="w-4 h-4 text-slate-500" />
                  <span>Tab Baru</span>
                </span>
                <span className="text-[11px] text-slate-400 font-mono">Ctrl+T</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onToggleIncognito();
                }}
                className="w-full flex items-center justify-between px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-700/60"
              >
                <span className="inline-flex items-center gap-2.5">
                  <EyeOff className="w-4 h-4 text-slate-500" />
                  <span>{isIncognito ? 'Keluar Mode Penyamaran' : 'Mode Penyamaran Baru'}</span>
                </span>
              </button>
              <div className="my-1 border-t border-slate-200 dark:border-slate-700" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onNavigateOmnibox('fn://bookmarks');
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-700/60"
              >
                <Bookmark className="w-4 h-4 text-slate-500" />
                <span>Penanda (Bookmarks)</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onNavigateOmnibox('fn://history');
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-700/60"
              >
                <Clock className="w-4 h-4 text-slate-500" />
                <span>Riwayat Penjelajahan</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onToggleDownloads();
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-700/60"
              >
                <Download className="w-4 h-4 text-slate-500" />
                <span>Unduhan</span>
              </button>
              <div className="my-1 border-t border-slate-200 dark:border-slate-700" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onBoostRam();
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-700/60 text-[#0b57d0] dark:text-[#8ab4f8] font-medium"
              >
                <Zap className="w-4 h-4" />
                <span>Boost RAM Sekarang</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onNavigateOmnibox('fn://architecture');
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-700/60"
              >
                <Cpu className="w-4 h-4 text-slate-500" />
                <span>Arsitektur Rust &amp; WebView2</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenSettings();
                }}
                className="w-full flex items-center gap-2.5 px-3.5 py-2 hover:bg-slate-100 dark:hover:bg-slate-700/60"
              >
                <SlidersHorizontal className="w-4 h-4 text-slate-500" />
                <span>Pengaturan Celeron</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
