import { Moon, RotateCcw, Sun, Zap } from 'lucide-react';
import {
  DEFAULT_SETTINGS,
  type BrowserSettings,
} from '../../engine/browserModel';

interface SettingsPageProps {
  settings: BrowserSettings;
  onUpdateSettings: (patch: Partial<BrowserSettings>) => void;
  onBoostRam: () => void;
}

export function SettingsPage({
  settings,
  onUpdateSettings,
  onBoostRam,
}: SettingsPageProps) {
  return (
    <div className="max-w-4xl mx-auto px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
        <div className="space-y-1">
          <h1 className="text-xl font-display font-bold text-slate-900 dark:text-slate-100">
            Pengaturan &amp; Optimasi Celeron 4GB RAM
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Konfigurasi WebView2, Tab Hibernation, Pemblokir Iklan, dan Akselerasi Video
          </p>
        </div>

        <button
          type="button"
          onClick={() => onUpdateSettings(DEFAULT_SETTINGS)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Kembalikan Default</span>
        </button>
      </div>

      {/* Section 1: Memory & Hibernation */}
      <section className="space-y-4">
        <h2 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
          01. Manajemen Memori &amp; Tab Hibernation
        </h2>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="space-y-0.5 max-w-lg">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Batas Waktu Tidur Otomatis (Auto-Sleep)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Membekukan tab latar belakang yang tidak aktif menjadi placeholder 6 MB hingga diklik kembali.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                aria-label="Waktu tunggu tidur tab otomatis"
                value={settings.autoSleepMinutes}
                onChange={(e) =>
                  onUpdateSettings({
                    autoSleepMinutes: Number(e.target.value) as 1 | 3 | 5 | 10,
                  })
                }
                className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-900 dark:text-slate-100"
              >
                <option value={1}>1 menit (Agresif)</option>
                <option value={3}>3 menit (Rekomendasi)</option>
                <option value={5}>5 menit</option>
                <option value={10}>10 menit</option>
              </select>
              <button
                type="button"
                onClick={onBoostRam}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-sky-600 hover:bg-sky-700 text-xs font-semibold text-white whitespace-nowrap"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Tidurkan Tab Sekarang</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="space-y-0.5 max-w-lg">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Model Proses Bersama (<code className="font-mono text-xs">--process-per-site</code>)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Mengelompokkan tab dari domain yang sama ke satu proses renderer WebView2 untuk menghindari pemborosan memori.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.processPerSite}
              onClick={() => onUpdateSettings({ processPerSite: !settings.processPerSite })}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold border whitespace-nowrap transition-colors ${
                settings.processPerSite
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {settings.processPerSite ? 'Aktif (Hemat RAM)' : 'Nonaktif'}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="space-y-0.5 max-w-lg">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Batas Maksimum Proses Renderer (<code className="font-mono text-xs">--renderer-process-limit</code>)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Membatasi jumlah proses Chromium paralel pada sistem RAM 4 GB.
              </p>
            </div>
            <select
              aria-label="Batas jumlah proses renderer"
              value={settings.rendererLimit}
              onChange={(e) =>
                onUpdateSettings({ rendererLimit: Number(e.target.value) as 2 | 4 | 8 })
              }
              className="px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs font-medium text-slate-900 dark:text-slate-100"
            >
              <option value={2}>2 Proses (RAM 4GB Optimal)</option>
              <option value={4}>4 Proses (Seimbang)</option>
              <option value={8}>8 Proses (Standar)</option>
            </select>
          </div>
        </div>
      </section>

      {/* Section 2: YouTube & Ad-Blocker */}
      <section className="space-y-4">
        <h2 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
          02. Optimasi YouTube &amp; Pemblokir Iklan Bawaan
        </h2>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="space-y-0.5 max-w-lg">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Pemblokir Iklan &amp; Tracker Ringan (EasyList / uBlock Lite)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Mencegat request iklan dan skrip analitik sebelum dirender oleh WebView2.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.adBlockerEnabled}
              onClick={() => onUpdateSettings({ adBlockerEnabled: !settings.adBlockerEnabled })}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold border whitespace-nowrap transition-colors ${
                settings.adBlockerEnabled
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {settings.adBlockerEnabled ? 'Aktif' : 'Nonaktif'}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="space-y-0.5 max-w-lg">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Paksa Akselerasi Video GPU (DXVA2 / D3D11)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Memanfaatkan dekoder video Intel HD/UHD Graphics agar CPU Celeron tidak terbebani.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.hardwareVideoAccel}
              onClick={() =>
                onUpdateSettings({ hardwareVideoAccel: !settings.hardwareVideoAccel })
              }
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold border whitespace-nowrap transition-colors ${
                settings.hardwareVideoAccel
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {settings.hardwareVideoAccel ? 'Aktif' : 'Nonaktif'}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="space-y-0.5 max-w-lg">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Blokir Codec AV1 &amp; Paksa H.264/VP9 (Preload Override)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Menghindari dekoding software AV1 yang memicu stuttering pada Celeron generasi N3000/N4000.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.blockAv1Codec}
              onClick={() => onUpdateSettings({ blockAv1Codec: !settings.blockAv1Codec })}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold border whitespace-nowrap transition-colors ${
                settings.blockAv1Codec
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {settings.blockAv1Codec ? 'AV1 Diblokir' : 'Izinkan AV1'}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="space-y-0.5 max-w-lg">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                YouTube Lite Mode
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Menyembunyikan live chat otomatis, ambient mode, dan preview autoplay di halaman YouTube.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.youtubeLiteMode}
              onClick={() => onUpdateSettings({ youtubeLiteMode: !settings.youtubeLiteMode })}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold border whitespace-nowrap transition-colors ${
                settings.youtubeLiteMode
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {settings.youtubeLiteMode ? 'Aktif' : 'Nonaktif'}
            </button>
          </div>
        </div>
      </section>

      {/* Section 3: Appearance & Search */}
      <section className="space-y-4">
        <h2 className="text-sm font-display font-semibold text-slate-900 dark:text-slate-100">
          03. Antarmuka Datar (Tanpa Efek Blur) &amp; Pencarian
        </h2>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="space-y-0.5 max-w-lg">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Tema Warna Solid (Flat Modern UI)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Menonaktifkan efek transparan acrylic/mica agar tidak menyita siklus GPU terintegrasi.
              </p>
            </div>
            <div className="inline-flex items-center p-1 rounded-md bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: 'light' })}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium whitespace-nowrap ${
                  settings.theme === 'light'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                <span>Terang</span>
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: 'dark' })}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium whitespace-nowrap ${
                  settings.theme === 'dark'
                    ? 'bg-slate-800 text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Moon className="w-3.5 h-3.5" />
                <span>Gelap</span>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="space-y-0.5 max-w-lg">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Tampilkan Bilah Penanda (Bookmark Bar)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Akses satu klik ke situs tersimpan di bawah bilah alamat.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.showBookmarkBar}
              onClick={() => onUpdateSettings({ showBookmarkBar: !settings.showBookmarkBar })}
              className={`px-3.5 py-1.5 rounded-md text-xs font-semibold border whitespace-nowrap transition-colors ${
                settings.showBookmarkBar
                  ? 'bg-emerald-600 border-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300'
              }`}
            >
              {settings.showBookmarkBar ? 'Ditampilkan' : 'Disembunyikan'}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
