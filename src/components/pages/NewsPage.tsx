import { Shield, ShieldAlert } from 'lucide-react';
import type { BrowserSettings } from '../../engine/browserModel';

interface NewsPageProps {
  settings: BrowserSettings;
  onToggleAdBlocker: () => void;
}

export function NewsPage({ settings, onToggleAdBlocker }: NewsPageProps) {
  const blocked = settings.adBlockerEnabled;

  return (
    <div className="max-w-5xl mx-auto px-6 py-6 space-y-6">
      {/* Ad-Blocker Verification Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-4 p-4 rounded-lg border ${
          blocked
            ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-900 text-emerald-900 dark:text-emerald-200'
            : 'bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900 text-red-900 dark:text-red-200'
        }`}
      >
        <div className="flex items-start gap-3">
          {blocked ? (
            <Shield className="w-5 h-5 shrink-0 mt-0.5" />
          ) : (
            <ShieldAlert className="w-5 h-5 shrink-0 mt-0.5" />
          )}
          <div className="space-y-0.5">
            <p className="text-sm font-semibold">
              {blocked
                ? 'Ad & Tracker Blocker Aktif — 27 skrip iklan berat dicegat sebelum dirender'
                : 'Ad & Tracker Blocker Nonaktif — Halaman memuat banner iklan & skrip pelacak (+78 MB RAM)'}
            </p>
            <p className="text-xs opacity-85">
              {blocked
                ? 'Hemat sekitar 35% CPU dan 78 MB RAM pada situs portal berita.'
                : 'Perhatikan lonjakan angka RAM di pojok kanan atas toolbar.'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleAdBlocker}
          className="px-3 py-1.5 rounded-md text-xs font-semibold border border-current hover:opacity-85 whitespace-nowrap shrink-0"
        >
          {blocked ? 'Nonaktifkan (Uji Beban Iklan)' : 'Aktifkan Blokir Iklan'}
        </button>
      </div>

      {/* Simulated Heavy Top Ad Banner when AdBlocker is OFF */}
      {!blocked && (
        <div
          data-testid="simulated-ad-banner"
          className="p-4 rounded-lg border border-amber-400 dark:border-amber-700 bg-amber-100 dark:bg-amber-950/60 flex items-center justify-between gap-4"
        >
          <div className="space-y-0.5">
            <p className="text-xs font-mono text-amber-800 dark:text-amber-300">
              Iklan Banner Eksternal · Tracker Script (3,4 MB JS)
            </p>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Promo Flash Sale Gadget Akhir Tahun — Skrip Auto-Refresh Aktif
            </p>
          </div>
          <span className="text-xs font-mono text-amber-800 dark:text-amber-300 whitespace-nowrap">
            +42 MB RAM
          </span>
        </div>
      )}

      {/* Main Article Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        <article className="lg:col-span-2 space-y-4">
          <div className="space-y-2">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Berita Harian · Ekonomi Digital · 13 Desember 2026
            </p>
            <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
              Modernisasi Transportasi Publik Dorong Efisiensi Komuter Perkotaan
            </h1>
          </div>

          <div className="aspect-video rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-200 dark:bg-slate-900">
            <img
              src="/src/assets/images/berita_news_editorial_1797219672852.jpg"
              alt="Stasiun transit perkotaan modern di pagi hari"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="space-y-4 text-base text-slate-700 dark:text-slate-300 leading-relaxed">
            <p>
              Portal berita modern sering kali menyematkan puluhan skrip pelacak analitik, jaringan iklan pihak ketiga, serta pemutar video otomatis yang membebani perangkat keras berdaya rendah seperti laptop Intel Celeron dengan kapasitas memori 4 GB.
            </p>
            <p>
              Dengan pencegatan di level permintaan jaringan (<code className="font-mono text-xs bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">WebResourceRequested</code>) menggunakan daftar filter ringan berbasis EasyList dan uBlock Lite, permintaan skrip berat dibatalkan sebelum memicu alokasi DOM atau eksekusi V8 JavaScript engine.
            </p>
          </div>
        </article>

        <aside className="space-y-4">
          {!blocked ? (
            <div
              data-testid="simulated-ad-sidebar"
              className="p-4 rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/40 space-y-2"
            >
              <p className="text-xs font-mono text-red-700 dark:text-red-300">
                Pop-up &amp; Widget Video Iklan (+36 MB RAM)
              </p>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Skrip Retargeting &amp; Iklan Mengambang Aktif
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Tanpa pemblokir iklan bawaan, widget iklan di bilah sisi terus menjalankan timer dan jaringan latar belakang.
              </p>
            </div>
          ) : (
            <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Log Pemblokiran Ringan
              </p>
              <ul className="text-xs font-mono text-slate-600 dark:text-slate-400 space-y-1.5">
                <li>Diblokir: ads.doubleclick.net (12 req)</li>
                <li>Diblokir: analytics-tracker.js (9 req)</li>
                <li>Diblokir: popup-overlay-bundle.js (6 req)</li>
              </ul>
            </div>
          )}

          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-2">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Artikel Terkait
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Mengapa berbagi runtime WebView2 dengan Windows 10/11 memangkas ukuran installer hingga di bawah 25 MB.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
