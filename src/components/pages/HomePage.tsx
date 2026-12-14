import { useEffect, useState, type FormEvent } from 'react';
import {
  Cpu,
  ExternalLink,
  Globe,
  Newspaper,
  Play,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import type {
  BrowserSettings,
  BrowserTab,
  TelemetrySummary,
} from '../../engine/browserModel';

interface HomePageProps {
  activeTab: BrowserTab;
  settings: BrowserSettings;
  telemetry: TelemetrySummary;
  isIncognito: boolean;
  onNavigate: (input: string) => void;
}

interface SearchResultItem {
  title: string;
  url: string;
  snippet: string;
}

export function HomePage({
  activeTab,
  settings,
  telemetry,
  isIncognito,
  onNavigate,
}: HomePageProps) {
  const [query, setQuery] = useState(activeTab.searchQuery ?? '');
  const [searchResults, setSearchResults] = useState<SearchResultItem[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchLive, setSearchLive] = useState(true);

  useEffect(() => {
    setQuery(activeTab.searchQuery ?? '');
  }, [activeTab.id, activeTab.searchQuery]);

  useEffect(() => {
    if (activeTab.route !== 'search') return;
    const q = (activeTab.searchQuery ?? '').trim();
    if (!q) return;

    let cancelled = false;
    setSearchLoading(true);

    fetch(`/api/search?q=${encodeURIComponent(q)}`)
      .then((res) => res.json())
      .then((data: { results?: SearchResultItem[]; live?: boolean }) => {
        if (cancelled) return;
        setSearchResults(Array.isArray(data.results) ? data.results : []);
        setSearchLive(Boolean(data.live));
      })
      .catch(() => {
        if (cancelled) return;
        setSearchResults([]);
        setSearchLive(false);
      })
      .finally(() => {
        if (!cancelled) setSearchLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeTab.route, activeTab.searchQuery]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    onNavigate(query);
  };

  if (activeTab.route === 'search') {
    const q = activeTab.searchQuery ?? activeTab.url;
    const engineLabel = settings.searchEngine === 'duckduckgo' ? 'DuckDuckGo' : 'Google';
    const externalSearchHref =
      settings.searchEngine === 'duckduckgo'
        ? `https://duckduckgo.com/?q=${encodeURIComponent(q)}`
        : `https://www.google.com/search?q=${encodeURIComponent(q)}`;

    return (
      <div className="max-w-4xl mx-auto px-6 py-6 space-y-6">
        <form
          onSubmit={handleSearch}
          className="flex items-center gap-2 border border-slate-300 dark:border-slate-700 rounded-full bg-white dark:bg-slate-900 px-4 py-2 shadow-xs focus-within:border-sky-600"
        >
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Cari ulang di bilah pencarian"
            placeholder="Telusuri web atau ketik URL..."
            className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
          />
          <button
            type="submit"
            className="px-4 py-1.5 rounded-full text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 whitespace-nowrap shrink-0 transition-colors"
          >
            Cari
          </button>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 pb-2 border-b border-slate-200 dark:border-slate-800">
          <span>
            Hasil penelusuran untuk <strong className="text-slate-800 dark:text-slate-200">{q}</strong> · Mesin: {engineLabel}
          </span>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`)}
              className="text-red-600 dark:text-red-400 hover:underline font-medium"
            >
              Cari di YouTube
            </button>
            <a
              href={externalSearchHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-400 hover:underline font-medium"
            >
              <span>Buka di {engineLabel}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {searchLoading ? (
          <div className="space-y-4" aria-label="Memuat hasil penelusuran">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="space-y-2 animate-pulse">
                <div className="h-3 w-48 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-5 w-80 bg-slate-200 dark:bg-slate-800 rounded" />
                <div className="h-3.5 w-full max-w-xl bg-slate-200 dark:bg-slate-800 rounded" />
              </div>
            ))}
          </div>
        ) : searchResults.length > 0 ? (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {searchResults.map((item) => (
              <article key={item.url} className="py-4 space-y-1">
                <p className="text-xs font-mono text-emerald-700 dark:text-emerald-400 truncate">
                  {item.url}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate(item.url)}
                  className="text-base font-display font-semibold text-sky-700 dark:text-sky-400 hover:underline text-left block"
                >
                  {item.title}
                </button>
                {item.snippet && (
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                    {item.snippet}
                  </p>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {searchLive
                ? `Tidak ada hasil yang cocok untuk "${q}".`
                : `Koneksi pencarian langsung untuk "${q}" sedang dibatasi jaringan.`}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Anda dapat langsung mencari video di YouTube, mengetik alamat situs lengkap (mis. wikipedia.org), atau membuka hasil di tab baru.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigate(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`)}
                className="px-3.5 py-2 rounded-md bg-red-600 hover:bg-red-700 text-xs font-semibold text-white"
              >
                Cari &ldquo;{q}&rdquo; di YouTube
              </button>
              <button
                type="button"
                onClick={() => onNavigate(`https://id.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(q)}`)}
                className="px-3.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cari di Wikipedia
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  const shortcuts = [
    {
      title: 'YouTube',
      url: 'https://www.youtube.com',
      icon: Play,
      accent: 'text-red-600 dark:text-red-500 bg-red-50 dark:bg-red-950/40',
    },
    {
      title: 'Wikipedia',
      url: 'https://id.wikipedia.org',
      icon: Globe,
      accent: 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/40',
    },
    {
      title: 'Detikcom',
      url: 'https://www.detik.com',
      icon: Newspaper,
      accent: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40',
    },
    {
      title: 'Berita Uji',
      url: 'https://berita-harian.id/ekonomi-digital',
      icon: Newspaper,
      accent: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40',
    },
    {
      title: 'Pengaturan',
      url: 'fn://settings',
      icon: SlidersHorizontal,
      accent: 'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800',
    },
    {
      title: 'Arsitektur',
      url: 'fn://architecture',
      icon: Cpu,
      accent: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40',
    },
  ];

  return (
    <div className="min-h-[calc(100vh-130px)] flex flex-col justify-between px-6 py-5 bg-white dark:bg-[#202124]">
      {/* Chrome New Tab top-right shortcuts */}
      <div className="flex items-center justify-end gap-4 text-xs text-[#444746] dark:text-[#e8eaed]">
        <button
          type="button"
          onClick={() => onNavigate('https://www.youtube.com')}
          className="hover:underline"
        >
          YouTube
        </button>
        <button
          type="button"
          onClick={() => onNavigate('fn://bookmarks')}
          className="hover:underline"
        >
          Penanda
        </button>
        <button
          type="button"
          onClick={() => onNavigate('fn://history')}
          className="hover:underline"
        >
          Riwayat
        </button>
        <button
          type="button"
          onClick={() => onNavigate('fn://settings')}
          className="hover:underline"
        >
          Pengaturan
        </button>
      </div>

      <div className="w-full max-w-xl mx-auto text-center space-y-7 my-auto py-8">
        {/* Clean Google Chrome Start Wordmark */}
        <div className="space-y-2">
          {isIncognito && (
            <p className="text-xs font-medium text-amber-400">
              Mode Penyamaran InPrivate · Riwayat dan cache tidak disimpan
            </p>
          )}
          <h1 className="text-6xl font-display font-bold tracking-tight select-none">
            <span className="text-[#4285F4]">G</span>
            <span className="text-[#EA4335]">o</span>
            <span className="text-[#FBBC05]">o</span>
            <span className="text-[#4285F4]">g</span>
            <span className="text-[#34A853]">l</span>
            <span className="text-[#EA4335]">e</span>
          </h1>
        </div>

        {/* Rounded Chrome Search Input */}
        <form
          onSubmit={handleSearch}
          className="flex items-center gap-3 border border-slate-300 dark:border-slate-700 rounded-full bg-white dark:bg-[#292a2d] px-5 py-3 shadow-xs hover:shadow-sm focus-within:border-[#0b57d0] transition-shadow"
        >
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Telusuri di Google atau ketik URL"
            placeholder="Telusuri di Google atau ketik URL (mis. youtube.com, wikipedia.org)"
            className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="submit"
            className="px-4 py-1.5 rounded-full text-xs font-semibold bg-[#0b57d0] text-white hover:bg-[#0842a0] whitespace-nowrap shrink-0 transition-colors"
          >
            Telusuri
          </button>
        </form>

        {/* Clean Chrome Shortcut Icons Row */}
        <div
          aria-label="Pintasan situs cepat"
          className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-2"
        >
          {shortcuts.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.url}
                type="button"
                onClick={() => onNavigate(item.url)}
                className="group flex flex-col items-center gap-2 p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-[#35363a] transition-colors"
              >
                <div
                  className={`w-11 h-11 rounded-full flex items-center justify-center ${item.accent}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate max-w-full">
                  {item.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <p className="text-center text-xs text-slate-400 dark:text-slate-500 tabular-nums">
        FN Browser (Rust Engine) · {telemetry.totalRamMb} MB RAM aktif · Optimal untuk Intel Celeron &amp; 4GB RAM
      </p>
    </div>
  );
}
