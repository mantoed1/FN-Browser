import { useState } from 'react';
import { calculateBudgetScenario } from '../../engine/browserModel';

export function ArchitecturePage() {
  const [totalTabs, setTotalTabs] = useState(6);
  const [sleepingTabs, setSleepingTabs] = useState(3);
  const [includeYouTube, setIncludeYouTube] = useState(true);
  const [adBlockerEnabled, setAdBlockerEnabled] = useState(true);
  const [processPerSite, setProcessPerSite] = useState(true);
  const [hardwareVideoAccel, setHardwareVideoAccel] = useState(true);

  const clampedSleep = Math.min(sleepingTabs, Math.max(0, totalTabs - 1));
  const sim = calculateBudgetScenario({
    totalTabs,
    sleepingTabs: clampedSleep,
    includeYouTube,
    adBlockerEnabled,
    processPerSite,
    hardwareVideoAccel,
  });

  const hardwareSpecs = [
    {
      component: 'Sistem Operasi',
      spec: 'Windows 10 (1809 ke atas) atau Windows 11 (64-bit / 32-bit)',
    },
    {
      component: 'Prosesor Target',
      spec: 'Intel Celeron (seri N3000/N4000/N5000 atau generasi lama) / AMD Athlon Silver',
    },
    {
      component: 'Anggaran RAM',
      spec: 'Sistem 4 GB · Idle < 180–250 MB · 5 Tab + 1 YouTube < 600 MB',
    },
    {
      component: 'Penyimpanan & Installer',
      spec: 'Ruang kosong minimal 150 MB · Ukuran setup .exe/.msix maksimal 25 MB',
    },
    {
      component: 'GPU & Dekoding',
      spec: 'Integrated Intel HD / UHD Graphics dengan dukungan DXVA2 / D3D11',
    },
  ];

  const stackItems = [
    {
      layer: 'Bahasa & UI Native',
      choice: 'Rust (tao + wry WebView2 + windows-sys)',
      rationale: 'Menghindari overhead Electron (~150 MB) dan .NET GC sehingga binary ringkas dan cold start < 1,5 detik.',
    },
    {
      layer: 'Rendering Engine',
      choice: 'Microsoft Edge WebView2 Runtime (Evergreen)',
      rationale: 'Berbagi proses memori dengan OS Windows 10/11 tanpa bundling penuh engine Chromium.',
    },
    {
      layer: 'Basis Data Lokal',
      choice: 'SQLite (rusqlite bundled)',
      rationale: 'Menyimpan History, Bookmarks, dan Settings dengan pencarian instan dan jejak memori minimal.',
    },
    {
      layer: 'Ad & Tracker Blocker',
      choice: 'WebView2 Preload + Navigation Filter (EasyList Ringan)',
      rationale: 'Mencegat permintaan skrip iklan sebelum dirender sehingga menghemat 30–40% CPU dan RAM.',
    },
  ];

  const roadmap = [
    {
      phase: 'Fase 1: Core Prototype',
      time: 'Minggu 1–2',
      focus: 'Setup proyek Rust (tao + wry) + WebView2, implementasi Multi-tab bergaya Chrome, Omnibox, dan navigasi dasar.',
    },
    {
      phase: 'Fase 2: Memory & YouTube Engine',
      time: 'Minggu 3–4',
      focus: 'Implementasi Tab Hibernation (TrySuspend), SetProcessWorkingSetSize, Ad-Blocker ringan, dan injeksi H.264/VP9.',
    },
    {
      phase: 'Fase 3: Storage & Fitur Pelengkap',
      time: 'Minggu 5',
      focus: 'Integrasi rusqlite SQLite untuk Bookmarks, History, Menu Chrome, dan Mode Incognito (InPrivate).',
    },
    {
      phase: 'Fase 4: Profiling & Packaging',
      time: 'Minggu 6',
      focus: 'Pengujian stres pada Intel Celeron + RAM 4GB asli, optimasi ukuran binary LTO Rust, dan installer .exe/.msi < 25 MB.',
    },
  ];

  return (
    <div className="max-w-5xl mx-auto px-6 py-8 space-y-10">
      {/* Header */}
      <header className="flex flex-wrap items-center gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <img
          src="/fn-browser-icon.png"
          alt="Ikon FN Browser"
          className="w-14 h-14 rounded-full shrink-0"
        />
        <div className="space-y-1.5 flex-1 min-w-[240px]">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Arsitektur Teknis Windows Native · Rust + Edge WebView2
          </p>
          <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
            Spesifikasi &amp; Anggaran Memori FN Browser
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-3xl leading-relaxed">
            Dirancang khusus untuk laptop Intel Celeron &amp; RAM 4GB dengan binary Rust native, mesin rendering Chromium WebView2 berbagi sistem, manajemen tidur tab agresif, serta standar kompatibilitas setara Google Chrome.
          </p>
        </div>
      </header>

      {/* Interactive 4GB RAM Budget Calculator */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
            01. Simulasi Anggaran RAM 4GB (FN Browser vs Chrome Standar)
          </h2>
          <span
            className={`text-xs font-mono font-semibold tabular-nums ${
              sim.withinTarget600Mb
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-red-700 dark:text-red-400'
            }`}
          >
            {sim.withinTarget600Mb
              ? 'Memenuhi target PRD (< 600 MB)'
              : 'Melebihi target 600 MB — aktifkan optimasi'}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="lg:col-span-2 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1.5 block">
                <span className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <span>Total Tab Terbuka</span>
                  <span className="font-mono tabular-nums">{totalTabs} tab</span>
                </span>
                <input
                  type="range"
                  min={1}
                  max={12}
                  value={totalTabs}
                  onChange={(e) => setTotalTabs(Number(e.target.value))}
                  className="w-full accent-sky-600"
                />
              </label>

              <label className="space-y-1.5 block">
                <span className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <span>Tab dalam Mode Tidur (6 MB)</span>
                  <span className="font-mono tabular-nums">{clampedSleep} tab</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0, totalTabs - 1)}
                  value={clampedSleep}
                  onChange={(e) => setSleepingTabs(Number(e.target.value))}
                  className="w-full accent-sky-600"
                />
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIncludeYouTube(!includeYouTube)}
                className={`px-3 py-2 rounded-md border text-xs font-medium text-left transition-colors ${
                  includeYouTube
                    ? 'bg-sky-50 dark:bg-sky-950/40 border-sky-300 dark:border-sky-800 text-sky-900 dark:text-sky-200'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                YouTube 1080p: {includeYouTube ? 'Ya' : 'Tidak'}
              </button>
              <button
                type="button"
                onClick={() => setAdBlockerEnabled(!adBlockerEnabled)}
                className={`px-3 py-2 rounded-md border text-xs font-medium text-left transition-colors ${
                  adBlockerEnabled
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                Ad-Blocker: {adBlockerEnabled ? 'Aktif' : 'Off'}
              </button>
              <button
                type="button"
                onClick={() => setProcessPerSite(!processPerSite)}
                className={`px-3 py-2 rounded-md border text-xs font-medium text-left transition-colors ${
                  processPerSite
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                Process/Site: {processPerSite ? 'Aktif' : 'Off'}
              </button>
              <button
                type="button"
                onClick={() => setHardwareVideoAccel(!hardwareVideoAccel)}
                className={`px-3 py-2 rounded-md border text-xs font-medium text-left transition-colors ${
                  hardwareVideoAccel
                    ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200'
                    : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                H.264 GPU: {hardwareVideoAccel ? 'Aktif' : 'Off'}
              </button>
            </div>
          </div>

          <div className="border-t lg:border-t-0 lg:border-l border-slate-200 dark:border-slate-800 pt-4 lg:pt-0 lg:pl-6 flex flex-col justify-center space-y-3">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Estimasi FN Browser</p>
              <p className="text-3xl font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {sim.totalRamMb} MB
              </p>
            </div>
            <div className="text-xs text-slate-600 dark:text-slate-300 space-y-1 tabular-nums">
              <p>Chrome Standar: ~{sim.chromeComparisonMb} MB</p>
              <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                Penghematan: {sim.savingsPercent}% lebih ringan
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Tech Stack & Hardware Table */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="space-y-3">
          <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
            02. Target Perangkat Keras Minimum
          </h2>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
            {hardwareSpecs.map((row) => (
              <div key={row.component} className="p-3.5 space-y-0.5">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {row.component}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">{row.spec}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
            03. Arsitektur Teknis &amp; Tech Stack
          </h2>
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
            {stackItems.map((item) => (
              <div key={item.layer} className="p-3.5 space-y-0.5">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {item.layer}
                  </p>
                  <p className="text-xs font-mono text-sky-700 dark:text-sky-400 text-right">
                    {item.choice}
                  </p>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{item.rationale}</p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Roadmap & Risk Mitigation */}
      <section className="space-y-3">
        <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
          04. Roadmap Pengembangan (MVP ke V1.0) &amp; Mitigasi Risiko
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {roadmap.map((step) => (
            <div
              key={step.phase}
              className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {step.phase}
                </h3>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  {step.time}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {step.focus}
              </p>
            </div>
          ))}
        </div>

        <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 divide-y divide-slate-200 dark:divide-slate-800">
          <div className="p-4 space-y-1">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Risiko: Windows 10 versi lama belum memiliki WebView2 Runtime
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Mitigasi: Menyertakan WebView2 Evergreen Bootstrapper (~2 MB) di dalam installer yang hanya mengunduh komponen dari server Microsoft jika belum terdeteksi di sistem.
            </p>
          </div>
          <div className="p-4 space-y-1">
            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Risiko: Pembaruan tampilan YouTube merusak skrip optimasi codec H.264
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Mitigasi: Menggunakan metode standar MediaCapabilities API override di level Preload Script WebView2 yang tidak bergantung pada struktur DOM/HTML halaman YouTube.
            </p>
          </div>
        </div>
      </section>

      {/* Standards & Windows Certification Alignment */}
      <section className="space-y-3">
        <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
          05. Kepatuhan Standar &amp; Sertifikasi Setara Google Chrome
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Standar Web &amp; Multimedia
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Menggunakan runtime Chromium Evergreen (Blink/V8) dengan dukungan penuh HTML5, CSS3, ES2024, WebAssembly, WebGL2, dan akselerasi video GPU DXVA2/D3D11.
            </p>
          </div>
          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Keamanan &amp; Isolasi Proses
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Isolasi renderer per-situs, proteksi TLS 1.3, profil penyamaran InPrivate tanpa jejak disk, serta penyaringan host iklan/pelacak sebelum dimuat.
            </p>
          </div>
          <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-1.5">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Kepatuhan Binary &amp; Installer Windows
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Dilengkapi manifes PerMonitorV2 DPI, UAC asInvoker, Windows 10/11 Compatibility GUIDs, ikon multi-resolusi, PE VersionInfo, serta pipeline tanda tangan digital Authenticode SHA-256.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
