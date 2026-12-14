import { PictureInPicture2, Pause, Play, ShieldCheck, Tv } from 'lucide-react';
import {
  getActiveTabRamMb,
  getYouTubeMetrics,
  type BrowserSettings,
  type VideoCodecMode,
  type YouTubeSimState,
} from '../../engine/browserModel';

interface YouTubePageProps {
  settings: BrowserSettings;
  ytState: YouTubeSimState;
  onUpdateYtState: (patch: Partial<YouTubeSimState>) => void;
  onUpdateSettings: (patch: Partial<BrowserSettings>) => void;
}

export function YouTubePage({
  settings,
  ytState,
  onUpdateYtState,
  onUpdateSettings,
}: YouTubePageProps) {
  const metrics = getYouTubeMetrics(settings, ytState);
  const ytRamMb = getActiveTabRamMb('youtube', settings, ytState);
  const cpuHealthy = metrics.cpuPercent < 45;

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handleSelectCodec = (codec: VideoCodecMode) => {
    if (codec === 'av1_sw' && settings.blockAv1Codec) {
      // Allow user to witness AV1 impact if they intentionally pick AV1 in the demo
      onUpdateSettings({ blockAv1Codec: false });
    } else if (codec !== 'av1_sw' && !settings.blockAv1Codec) {
      onUpdateSettings({ blockAv1Codec: true });
    }
    onUpdateYtState({ codec });
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-6 space-y-6">
      {/* Top Optimizer Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h1 className="text-lg font-display font-bold text-slate-900 dark:text-slate-100">
            Uji Pemutaran YouTube — Intel Celeron N4020
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Override MediaCapabilities Preload · Target CPU &lt; 45% pada {ytState.resolution} tanpa dropped frames
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Pilih Codec Video"
            className="inline-flex items-center p-1 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
          >
            <button
              type="button"
              onClick={() => handleSelectCodec('h264_hw')}
              className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                ytState.codec === 'h264_hw'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              H.264 (GPU DXVA2)
            </button>
            <button
              type="button"
              onClick={() => handleSelectCodec('vp9_hw')}
              className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                ytState.codec === 'vp9_hw'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              VP9 (GPU D3D11)
            </button>
            <button
              type="button"
              onClick={() => handleSelectCodec('av1_sw')}
              className={`px-3 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                ytState.codec === 'av1_sw' && !settings.blockAv1Codec
                  ? 'bg-red-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              AV1 (CPU Software)
            </button>
          </div>

          <button
            type="button"
            onClick={() => onUpdateSettings({ youtubeLiteMode: !settings.youtubeLiteMode })}
            aria-pressed={settings.youtubeLiteMode}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-medium whitespace-nowrap transition-colors ${
              settings.youtubeLiteMode
                ? 'bg-sky-600 border-sky-600 text-white'
                : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            <Tv className="w-3.5 h-3.5" />
            <span>YouTube Lite Mode: {settings.youtubeLiteMode ? 'Aktif' : 'Nonaktif'}</span>
          </button>
        </div>
      </div>

      {/* Main Split: Video + Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-4">
          {/* Player Viewport */}
          <div className="relative aspect-video rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-950">
            <img
              src="/src/assets/images/youtube_celeron_benchmark_1797219671790.jpg"
              alt="Simulasi Pemutaran Video YouTube 1080p 60fps"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black/85 via-black/20 to-black/85 flex flex-col justify-between p-4">
              <div className="flex items-center justify-between gap-2 text-xs font-mono text-white">
                <span>
                  Codec aktif: {metrics.effectiveCodec} · {ytState.resolution}
                </span>
                <span className="tabular-nums">
                  {ytState.isPlaying ? 'MEMUTAR' : 'DIJEDA'}
                </span>
              </div>

              <div className="space-y-3">
                {/* Progress bar */}
                <div className="w-full h-1.5 bg-white/25 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-sky-500"
                    style={{
                      width: `${Math.round((ytState.currentTimeSec / ytState.durationSec) * 100)}%`,
                    }}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onUpdateYtState({ isPlaying: !ytState.isPlaying })}
                      aria-label={ytState.isPlaying ? 'Jeda video' : 'Putar video'}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-white/15 hover:bg-white/25 text-xs font-medium text-white whitespace-nowrap"
                    >
                      {ytState.isPlaying ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          <span>Jeda</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          <span>Putar</span>
                        </>
                      )}
                    </button>

                    <span className="text-xs font-mono text-slate-200 tabular-nums">
                      {formatTime(ytState.currentTimeSec)} / {formatTime(ytState.durationSec)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateYtState({
                          resolution: ytState.resolution === '1080p60' ? '720p60' : '1080p60',
                        })
                      }
                      className="px-2.5 py-1 rounded bg-white/15 hover:bg-white/25 text-xs font-mono text-white whitespace-nowrap"
                    >
                      {ytState.resolution}
                    </button>

                    <button
                      type="button"
                      onClick={() => onUpdateYtState({ pipActive: !ytState.pipActive })}
                      aria-pressed={ytState.pipActive}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium whitespace-nowrap transition-colors ${
                        ytState.pipActive
                          ? 'bg-sky-600 text-white'
                          : 'bg-white/15 hover:bg-white/25 text-white'
                      }`}
                    >
                      <PictureInPicture2 className="w-3.5 h-3.5" />
                      <span>{ytState.pipActive ? 'PiP Aktif' : 'Picture-in-Picture'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Hardware Telemetry Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 dark:divide-slate-800">
            <div className="p-3.5 space-y-0.5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Beban CPU Celeron</p>
              <p
                data-testid="yt-cpu-readout"
                className={`text-xl font-mono font-bold tabular-nums ${
                  cpuHealthy
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-red-700 dark:text-red-400'
                }`}
              >
                {metrics.cpuPercent}%
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {cpuHealthy ? 'Lancar (< 45%)' : 'Overload (Stuttering)'}
              </p>
            </div>

            <div className="p-3.5 space-y-0.5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Dropped Frames</p>
              <p
                data-testid="yt-dropped-frames"
                className={`text-xl font-mono font-bold tabular-nums ${
                  metrics.droppedFramesPerSec === 0
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-red-700 dark:text-red-400'
                }`}
              >
                {metrics.droppedFramesPerSec} /dtk
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {metrics.droppedFramesPerSec === 0 ? 'Frame utuh 60fps' : 'Terputus-putus'}
              </p>
            </div>

            <div className="p-3.5 space-y-0.5">
              <p className="text-xs text-slate-500 dark:text-slate-400">RAM Tab YouTube</p>
              <p className="text-xl font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {ytRamMb} MB
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {settings.youtubeLiteMode ? 'Lite DOM aktif' : 'DOM Penuh (+30 MB)'}
              </p>
            </div>

            <div className="p-3.5 space-y-0.5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Blokir AV1</p>
              <p className="text-xl font-mono font-bold text-slate-900 dark:text-slate-100">
                {settings.blockAv1Codec ? 'Aktif' : 'Nonaktif'}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                MediaCapabilities API
              </p>
            </div>
          </div>

          <div className="space-y-1">
            <h2 className="text-base font-display font-semibold text-slate-900 dark:text-slate-100">
              Benchmark Pemutaran 1080p 60fps — Laptop Intel Celeron N4020 &amp; RAM 4GB
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              FN Browser menyuntikkan skrip preload ringan di level WebView2 untuk memaksa codec H.264/VP9 agar didekodekan oleh Intel UHD Graphics (DXVA2/D3D11), sehingga CPU Celeron tetap dingin dan responsif. Aktifkan Picture-in-Picture lalu berpindah ke tab Docs untuk menguji audio &amp; video melayang.
            </p>
          </div>
        </div>

        {/* Right Sidebar: Shows difference between YouTube Lite Mode ON vs OFF */}
        <aside className="space-y-4">
          {settings.youtubeLiteMode ? (
            <div className="p-5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 space-y-3">
              <div className="flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <h3 className="text-sm font-semibold">YouTube Lite Mode Aktif</h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Elemen DOM berat seperti Live Chat otomatis, efek cahaya Ambient Mode, dan preview animasi autoplay beranda disembunyikan untuk menghemat siklus GPU dan ~30 MB memori.
              </p>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Antrean Berikutnya (Ringan)
                </p>
                <button
                  type="button"
                  onClick={() => onUpdateYtState({ resolution: '720p60', currentTimeSec: 12 })}
                  className="w-full text-left p-2.5 rounded border border-slate-200 dark:border-slate-800 hover:border-sky-600 transition-colors"
                >
                  <p className="text-xs font-medium text-slate-900 dark:text-slate-100">
                    Uji Mode Hemat Ekstra 720p60
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Turunkan beban CPU Celeron di bawah 25%
                  </p>
                </button>
              </div>
            </div>
          ) : (
            <div
              data-testid="yt-heavy-sidebar"
              className="p-4 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Live Chat &amp; Ambient Mode (DOM Berat)
                </h3>
                <span className="text-[11px] font-mono text-amber-700 dark:text-amber-400">
                  +9% CPU
                </span>
              </div>
              <div className="space-y-2 text-xs text-slate-700 dark:text-slate-300 border-t border-amber-200 dark:border-amber-800/60 pt-2">
                <p>Rudi_99: Di Celeron N4020 lancar pakai H.264!</p>
                <p>SariDev: Tanpa Lite Mode live chat bikin kipas berisik.</p>
                <p>BudiW: Coba nyalakan YouTube Lite Mode di atas.</p>
              </div>
              <div className="p-2.5 rounded border border-amber-200 dark:border-amber-800 bg-white/80 dark:bg-slate-900/80 text-xs text-slate-600 dark:text-slate-300">
                Preview Autoplay &amp; shader Ambient Mode sedang aktif di latar belakang.
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
