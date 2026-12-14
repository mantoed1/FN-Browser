import { useState, type FormEvent } from 'react';
import {
  ArrowUpRight,
  Cpu,
  FileText,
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

export function HomePage({
  activeTab,
  settings,
  telemetry,
  isIncognito,
  onNavigate,
}: HomePageProps) {
  const [query, setQuery] = useState(activeTab.searchQuery ?? '');

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    onNavigate(query);
  };

  if (activeTab.route === 'search') {
    const q = activeTab.searchQuery ?? activeTab.url;
    const engineLabel = settings.searchEngine === 'duckduckgo' ? 'DuckDuckGo' : 'Google';
    const results = [
      {
        title: 'YouTube — Uji Pemutaran 1080p 60fps Intel Celeron N4020',
        url: 'https://youtube.com/watch?v=celeron-test',
        snippet:
          'Bandingkan dekoder perangkat keras H.264 (DXVA2) dengan fallback perangkat lunak AV1 serta mode YouTube Lite.',
      },
      {
        title: 'Berita Harian — Infrastruktur Kota & Transportasi Terintegrasi',
        url: 'https://berita-harian.id/ekonomi-digital',
        snippet:
          'Halaman uji pemblokir iklan & tracker bawaan EasyList Ringan untuk menghemat 30–40% CPU dan RAM.',
      },
      {
        title: 'FN Docs — Laporan Kinerja & Dokumen Ringan Q4',
        url: 'https://docs.fn/laporan-kerja',
        snippet:
          'Workspace catatan produktivitas ringan untuk menguji multitasking tab dan pemutar Picture-in-Picture.',
      },
      {
        title: 'Spesifikasi Arsitektur FN Browser (.NET 8 Native AOT + WebView2)',
        url: 'fn://architecture',
        snippet:
          'Dokumentasi teknis lengkap, matriks perangkat keras target, roadmap 6 minggu, dan kalkulator anggaran RAM 4GB.',
      },
    ];

    return (
      <div className="max-w-4xl mx-auto px-6 py-8 space-y-6">
        <form
          onSubmit={handleSearch}
          className="flex items-center gap-2 border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 px-3 py-2"
        >
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Cari ulang di Omnibox"
            className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 focus:outline-none"
          />
          <button
            type="submit"
            className="px-4 py-1.5 rounded-md text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 whitespace-nowrap shrink-0"
          >
            Cari
          </button>
        </form>

        <div className="border-b border-slate-200 dark:border-slate-800 pb-3">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Hasil simulasi pencarian {engineLabel} untuk <span className="font-semibold text-slate-900 dark:text-slate-100">{q}</span> · Skrip pelacak diblokir otomatis
          </p>
        </div>

        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {results.map((item) => (
            <article key={item.url} className="py-4 space-y-1">
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                {item.url}
              </p>
              <button
                type="button"
                onClick={() => onNavigate(item.url)}
                className="text-base font-display font-semibold text-sky-700 dark:text-sky-400 hover:underline text-left"
              >
                {item.title}
              </button>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                {item.snippet}
              </p>
            </article>
          ))}
        </div>
      </div>
    );
  }

  const quickDestinations = [
    {
      title: 'YouTube Optimizer 1080p60',
      subtitle: 'Uji H.264 Hardware vs AV1 & Lite Mode',
      url: 'https://youtube.com/watch?v=celeron-test',
      icon: Play,
    },
    {
      title: 'Berita Harian (Uji Ad-Blocker)',
      subtitle: 'Simulasi pemblokiran iklan & tracker berat',
      url: 'https://berita-harian.id/ekonomi-digital',
      icon: Newspaper,
    },
    {
      title: 'FN Docs — Laporan Kerja',
      subtitle: 'Tab produktivitas ringan dengan PiP aktif',
      url: 'https://docs.fn/laporan-kerja',
      icon: FileText,
    },
    {
      title: 'Arsitektur & PRD Lengkap',
      subtitle: 'WebView2, .NET 8 AOT, Roadmap & Kalkulator RAM',
      url: 'fn://architecture',
      icon: Cpu,
    },
    {
      title: 'Pengaturan Optimasi Celeron',
      subtitle: 'Auto-Sleep, flag Chromium & tema datar',
      url: 'fn://settings',
      icon: SlidersHorizontal,
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-6 py-10 space-y-10">
      {/* Hero Search Anchor */}
      <section className="space-y-4">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {isIncognito
              ? 'Sesi InPrivate WebView2 · Riwayat dan cache tidak disimpan ke disk'
              : 'WebView2 Evergreen Shared Runtime · Dirancang untuk Intel Celeron & RAM 4GB'}
          </p>
          <h1 className="text-3xl font-display font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
            Jelajah Web Cepat Tanpa Membebani RAM
          </h1>
        </div>

        <form
          onSubmit={handleSearch}
          className="flex items-center gap-2 max-w-2xl border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 px-3.5 py-2.5 focus-within:border-sky-600"
        >
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Cari di web atau masukkan URL"
            placeholder={`Cari lewat ${settings.searchEngine === 'duckduckgo' ? 'DuckDuckGo' : 'Google'} atau ketik alamat (mis. youtube.com)...`}
            className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="submit"
            className="px-4 py-1.5 rounded-md text-xs font-semibold bg-sky-600 text-white hover:bg-sky-700 whitespace-nowrap shrink-0 transition-colors"
          >
            Telusuri
          </button>
        </form>
      </section>

      {/* 4-Column Celeron 4GB Memory Budget KPI Strip */}
      <section aria-label="Ringkasan performa memori saat ini" className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
        <div className="p-4 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total RAM Browser</p>
          <p className="text-2xl font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {telemetry.totalRamMb} MB
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Target beban 5 tab: &lt; 600 MB
          </p>
        </div>

        <div className="p-4 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Status Tab</p>
          <p className="text-2xl font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums whitespace-nowrap">
            {telemetry.activeTabCount} Aktif
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {telemetry.sleepingTabCount} tidur · Hemat {telemetry.ramSavedBySleepMb} MB
          </p>
        </div>

        <div className="p-4 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Pemblokir Iklan</p>
          <p className="text-2xl font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {telemetry.blockedRequestsCount} Diblokir
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Hemat RAM iklan: {telemetry.ramSavedByAdBlockMb} MB
          </p>
        </div>

        <div className="p-4 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Estimasi CPU Celeron</p>
          <p className="text-2xl font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {telemetry.estimatedCpuPercent}%
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            YouTube {telemetry.ytCpuPercent}% · Drop {telemetry.ytDroppedFramesPerSec}/dtk
          </p>
        </div>
      </section>

      {/* Quick Destinations Grid */}
      <section className="space-y-3">
        <h2 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
          Modul Pengujian &amp; Halaman Cepat
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {quickDestinations.map((dest) => {
            const Icon = dest.icon;
            return (
              <button
                key={dest.url}
                type="button"
                onClick={() => onNavigate(dest.url)}
                className="group flex items-start justify-between gap-3 p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-600 dark:hover:border-sky-500 text-left transition-colors"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
                    <Icon className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                    <span className="text-sm font-semibold truncate">{dest.title}</span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    {dest.subtitle}
                  </p>
                </div>
                <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-sky-600 shrink-0 mt-0.5" />
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
