import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Download,
  EyeOff,
  Home,
  Moon,
  RotateCw,
  Shield,
  ShieldOff,
  SlidersHorizontal,
  Star,
  Sun,
  Zap,
} from 'lucide-react';
import type {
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
  isIncognito: boolean;
  downloads: DownloadItem[];
  downloadsOpen: boolean;
  boostFeedback: string | null;
  onBack: () => void;
  onForward: () => void;
  onReload: () => void;
  onHome: () => void;
  onNavigateOmnibox: (value: string) => void;
  onToggleSearchEngine: () => void;
  onToggleBookmark: () => void;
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
  isIncognito,
  downloads,
  downloadsOpen,
  boostFeedback,
  onBack,
  onForward,
  onReload,
  onHome,
  onNavigateOmnibox,
  onToggleSearchEngine,
  onToggleBookmark,
  onBoostRam,
  onToggleAdBlocker,
  onToggleDownloads,
  onToggleIncognito,
  onToggleTheme,
  onOpenSettings,
}: NavToolbarProps) {
  const [omniboxValue, setOmniboxValue] = useState(activeTab.url);

  useEffect(() => {
    setOmniboxValue(activeTab.url);
  }, [activeTab.id, activeTab.url]);

  const canGoBack = activeTab.historyIndex > 0;
  const canGoForward = activeTab.historyIndex < activeTab.historyStack.length - 1;
  const activeDownloads = downloads.filter((d) => d.status === 'downloading').length;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onNavigateOmnibox(omniboxValue);
  };

  const ramStatusTone =
    telemetry.totalRamMb <= 450
      ? 'text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-900/60 bg-emerald-50 dark:bg-emerald-950/50'
      : telemetry.totalRamMb <= 600
        ? 'text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/50'
        : 'text-red-700 dark:text-red-400 border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/50';

  return (
    <div
      className={`flex flex-wrap lg:flex-nowrap items-center gap-2 px-3 py-2 border-b ${
        isIncognito
          ? 'bg-slate-900 border-slate-800 text-slate-100'
          : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100'
      }`}
    >
      {/* Navigation Controls */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onBack}
          disabled={!canGoBack}
          aria-label="Kembali ke halaman sebelumnya"
          title="Kembali"
          className="inline-flex items-center justify-center w-8 h-8 rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onForward}
          disabled={!canGoForward}
          aria-label="Maju ke halaman berikutnya"
          title="Maju"
          className="inline-flex items-center justify-center w-8 h-8 rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 transition-colors"
        >
          <ArrowRight className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onReload}
          aria-label="Muat ulang halaman"
          title="Muat Ulang"
          className="inline-flex items-center justify-center w-8 h-8 rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 transition-colors"
        >
          <RotateCw className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={onHome}
          aria-label="Buka halaman beranda FN"
          title="Beranda"
          className="inline-flex items-center justify-center w-8 h-8 rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 transition-colors"
        >
          <Home className="w-4 h-4" />
        </button>
      </div>

      {/* Omnibox */}
      <form
        onSubmit={handleSubmit}
        className={`flex items-center flex-1 min-w-[220px] rounded-md border px-2 py-1 gap-2 ${
          isIncognito
            ? 'bg-slate-950 border-slate-700 focus-within:border-sky-500'
            : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 focus-within:bg-white dark:focus-within:bg-slate-950 focus-within:border-sky-600'
        }`}
      >
        <button
          type="button"
          onClick={onToggleSearchEngine}
          aria-label={`Mesin pencari aktif: ${settings.searchEngine === 'google' ? 'Google' : 'DuckDuckGo'}. Klik untuk ganti`}
          title="Ganti Mesin Pencari (Google / DuckDuckGo)"
          className="px-2 py-0.5 text-xs font-medium rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-sky-600 whitespace-nowrap shrink-0 transition-colors"
        >
          {settings.searchEngine === 'google' ? 'Google' : 'DuckDuckGo'}
        </button>

        <input
          type="text"
          value={omniboxValue}
          onChange={(e) => setOmniboxValue(e.target.value)}
          aria-label="Bilah alamat dan pencarian Omnibox"
          placeholder="Ketik URL (misal youtube.com, berita-harian.id) atau cari..."
          className="w-full bg-transparent text-sm font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
        />

        <button
          type="button"
          onClick={onToggleBookmark}
          aria-label={isBookmarked ? 'Hapus halaman ini dari penanda' : 'Simpan halaman ini ke penanda'}
          title={isBookmarked ? 'Hapus Penanda' : 'Simpan Penanda'}
          className={`p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 shrink-0 transition-colors ${
            isBookmarked ? 'text-amber-500' : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
          }`}
        >
          <Star className="w-4 h-4" fill={isBookmarked ? 'currentColor' : 'none'} />
        </button>
      </form>

      {/* Optimization & Utility Controls */}
      <div className="flex items-center gap-1.5 w-full lg:w-auto flex-wrap lg:flex-nowrap justify-between lg:justify-end">
        <button
          type="button"
          onClick={onBoostRam}
          aria-label="Boost RAM: bersihkan cache dan tidurkan tab latar belakang"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 whitespace-nowrap shrink-0 transition-colors"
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
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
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
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
            downloadsOpen
              ? 'bg-slate-200 dark:bg-slate-800 border-slate-400 dark:border-slate-600'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Download className="w-3.5 h-3.5" />
          {activeDownloads > 0 && (
            <span className="font-mono tabular-nums text-sky-600 dark:text-sky-400">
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
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
            isIncognito
              ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <EyeOff className="w-3.5 h-3.5" />
          <span className="hidden xl:inline">Penyamaran</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={settings.theme === 'dark' ? 'Ubah ke Mode Terang' : 'Ubah ke Mode Gelap'}
          title={settings.theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
          className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
        >
          {settings.theme === 'dark' ? (
            <Sun className="w-4 h-4" />
          ) : (
            <Moon className="w-4 h-4" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Buka pengaturan dan optimasi Celeron"
          title="Pengaturan"
          className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
        >
          <SlidersHorizontal className="w-4 h-4" />
        </button>

        {/* PRD §6: Compact RAM usage indicator in top-right */}
        <div
          data-testid="ram-indicator"
          aria-label={`Penggunaan memori saat ini ${telemetry.totalRamMb} megabita`}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-mono font-semibold tabular-nums whitespace-nowrap shrink-0 ${ramStatusTone}`}
        >
          <span>RAM: {telemetry.totalRamMb} MB</span>
        </div>
      </div>
    </div>
  );
}
