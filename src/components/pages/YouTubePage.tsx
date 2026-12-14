import { useEffect, useState, type FormEvent } from 'react';
import {
  ExternalLink,
  PictureInPicture2,
  Play,
  Search,
  ShieldCheck,
  Tv,
} from 'lucide-react';
import {
  getActiveTabRamMb,
  getYouTubeMetrics,
  type BrowserSettings,
  type BrowserTab,
  type VideoCodecMode,
  type YouTubeSimState,
} from '../../engine/browserModel';

interface YouTubeVideoItem {
  videoId: string;
  title: string;
  channel: string;
  views: string;
  duration: string;
  thumbnail: string;
}

const DEFAULT_VIDEOS: YouTubeVideoItem[] = [
  {
    videoId: 'aqz-KE-bpKQ',
    title: 'Big Buck Bunny 60fps 4K / 1080p — Uji Pemutaran Hardware H.264',
    channel: 'Blender Foundation',
    views: '14 jt x ditonton',
    duration: '10:34',
    thumbnail: 'https://i.ytimg.com/vi/aqz-KE-bpKQ/hqdefault.jpg',
  },
  {
    videoId: 'jNQXAC9IVRw',
    title: 'Me at the zoo — Uji Pemutaran Video Ringan YouTube',
    channel: 'jawed',
    views: '330 jt x ditonton',
    duration: '0:19',
    thumbnail: 'https://i.ytimg.com/vi/jNQXAC9IVRw/hqdefault.jpg',
  },
  {
    videoId: 'LXb3EKWsInQ',
    title: 'COSTA RICA IN 4K 60fps HDR (Ultra HD)',
    channel: 'Jacob + Katie Schwarz',
    views: '92 jt x ditonton',
    duration: '5:14',
    thumbnail: 'https://i.ytimg.com/vi/LXb3EKWsInQ/hqdefault.jpg',
  },
  {
    videoId: 'M7lc1UVf-VE',
    title: 'YouTube Developers Live: Embedded Player Demo',
    channel: 'Google for Developers',
    views: '2,1 jt x ditonton',
    duration: '3:48',
    thumbnail: 'https://i.ytimg.com/vi/M7lc1UVf-VE/hqdefault.jpg',
  },
];

interface YouTubePageProps {
  activeTab: BrowserTab;
  settings: BrowserSettings;
  ytState: YouTubeSimState;
  onUpdateYtState: (patch: Partial<YouTubeSimState>) => void;
  onUpdateSettings: (patch: Partial<BrowserSettings>) => void;
  onSelectVideo: (video: { videoId: string; title: string; channel: string }) => void;
}

export function YouTubePage({
  activeTab,
  settings,
  ytState,
  onUpdateYtState,
  onUpdateSettings,
  onSelectVideo,
}: YouTubePageProps) {
  const [searchInput, setSearchInput] = useState(activeTab.youtubeQuery ?? '');
  const [videos, setVideos] = useState<YouTubeVideoItem[]>(DEFAULT_VIDEOS);
  const [loadingFeed, setLoadingFeed] = useState(false);

  const metrics = getYouTubeMetrics(settings, ytState);
  const ytRamMb = getActiveTabRamMb('youtube', settings, ytState);
  const cpuHealthy = metrics.cpuPercent < 45;

  const activeId = activeTab.youtubeVideoId || ytState.activeVideoId || 'aqz-KE-bpKQ';

  const fetchYouTubeFeed = (queryTerm: string) => {
    setLoadingFeed(true);
    const q = queryTerm.trim() || 'indonesia teknologi review laptop';
    fetch(`/api/youtube?q=${encodeURIComponent(q)}`)
      .then((res) => res.json())
      .then((data: { videos?: YouTubeVideoItem[] }) => {
        if (Array.isArray(data.videos) && data.videos.length > 0) {
          setVideos(data.videos);
        }
      })
      .catch(() => {
        setVideos(DEFAULT_VIDEOS);
      })
      .finally(() => setLoadingFeed(false));
  };

  useEffect(() => {
    setSearchInput(activeTab.youtubeQuery ?? '');
    fetchYouTubeFeed(activeTab.youtubeQuery ?? '');
  }, [activeTab.id, activeTab.youtubeQuery]);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    fetchYouTubeFeed(searchInput);
  };

  const handleSelectCodec = (codec: VideoCodecMode) => {
    if (codec === 'av1_sw' && settings.blockAv1Codec) {
      onUpdateSettings({ blockAv1Codec: false });
    } else if (codec !== 'av1_sw' && !settings.blockAv1Codec) {
      onUpdateSettings({ blockAv1Codec: true });
    }
    onUpdateYtState({ codec });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 space-y-5">
      {/* YouTube Header Search + Celeron Optimizer Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3 flex-1 min-w-[260px]">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="inline-flex items-center justify-center w-7 h-5 rounded bg-red-600 text-white">
              <Play className="w-3.5 h-3.5 fill-current" />
            </span>
            <span className="font-display font-bold text-base tracking-tight text-slate-900 dark:text-slate-100">
              YouTube
            </span>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="flex items-center flex-1 max-w-md rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-3.5 pr-1 py-1 gap-2 focus-within:border-sky-600"
          >
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Telusuri video di YouTube"
              placeholder="Telusuri video di YouTube..."
              className="w-full bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Cari video YouTube"
              className="inline-flex items-center justify-center px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors"
            >
              <Search className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* Hardware & Lite Mode Toggles */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Pilih Codec Video"
            className="inline-flex items-center p-0.5 rounded-md bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
          >
            <button
              type="button"
              onClick={() => handleSelectCodec('h264_hw')}
              className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                ytState.codec === 'h264_hw'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              H.264 GPU
            </button>
            <button
              type="button"
              onClick={() => handleSelectCodec('vp9_hw')}
              className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                ytState.codec === 'vp9_hw'
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              VP9 GPU
            </button>
            <button
              type="button"
              onClick={() => handleSelectCodec('av1_sw')}
              className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                ytState.codec === 'av1_sw' && !settings.blockAv1Codec
                  ? 'bg-red-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              AV1 CPU
            </button>
          </div>

          <button
            type="button"
            onClick={() => onUpdateSettings({ youtubeLiteMode: !settings.youtubeLiteMode })}
            aria-pressed={settings.youtubeLiteMode}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium whitespace-nowrap transition-colors ${
              settings.youtubeLiteMode
                ? 'bg-sky-600 border-sky-600 text-white'
                : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            <Tv className="w-3.5 h-3.5" />
            <span>Lite: {settings.youtubeLiteMode ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => onUpdateYtState({ pipActive: !ytState.pipActive })}
            aria-pressed={ytState.pipActive}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium whitespace-nowrap transition-colors ${
              ytState.pipActive
                ? 'bg-sky-600 border-sky-600 text-white'
                : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200'
            }`}
          >
            <PictureInPicture2 className="w-3.5 h-3.5" />
            <span>PiP</span>
          </button>
        </div>
      </div>

      {/* Main Split: Real Embedded YouTube Player + Up Next Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-4">
          {/* Real Playable YouTube Player */}
          <div className="relative aspect-video rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 bg-black">
            <iframe
              key={activeId}
              src={`https://www.youtube.com/embed/${encodeURIComponent(activeId)}?rel=0&hl=id`}
              title={ytState.activeVideoTitle}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="w-full h-full border-0"
            />
          </div>

          {/* Video Title & Compact Hardware Strip */}
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1 min-w-0 flex-1">
              <h1 className="text-lg font-display font-bold text-slate-900 dark:text-slate-100">
                {ytState.activeVideoTitle}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {ytState.activeVideoChannel} · Codec: {metrics.effectiveCodec} · RAM Tab {ytRamMb} MB ·{' '}
                <span
                  data-testid="yt-cpu-readout"
                  className={
                    cpuHealthy
                      ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                      : 'text-red-600 dark:text-red-400 font-semibold'
                  }
                >
                  CPU {metrics.cpuPercent}%
                </span>
                {' · '}
                <span data-testid="yt-dropped-frames">
                  Drop {metrics.droppedFramesPerSec}/dtk
                </span>
              </p>
            </div>

            <a
              href={`https://www.youtube.com/watch?v=${encodeURIComponent(activeId)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
            >
              <span>Buka di YouTube.com</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* Right Sidebar: Video Feed & Lite Mode Status */}
        <aside className="space-y-3">
          {!settings.youtubeLiteMode && (
            <div
              data-testid="yt-heavy-sidebar"
              className="p-3.5 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/70 dark:bg-amber-950/30 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Live Chat &amp; Ambient Mode (DOM Berat)
                </h2>
                <span className="text-[11px] font-mono text-amber-700 dark:text-amber-400">
                  +9% CPU
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Aktifkan <strong>Lite: ON</strong> di atas untuk menyembunyikan chat &amp; efek blur agar kipas laptop Celeron tetap hening.
              </p>
            </div>
          )}

          {settings.youtubeLiteMode && (
            <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs text-emerald-800 dark:text-emerald-300">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>YouTube Lite aktif · Chat &amp; iklan berat diblokir</span>
            </div>
          )}

          <div className="space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              {loadingFeed ? 'Memuat video YouTube...' : 'Video Lainnya (Klik untuk Putar)'}
            </h2>

            <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
              {videos.map((video) => {
                const isCurrent = video.videoId === activeId;
                return (
                  <button
                    key={video.videoId}
                    type="button"
                    onClick={() =>
                      onSelectVideo({
                        videoId: video.videoId,
                        title: video.title,
                        channel: video.channel,
                      })
                    }
                    className={`w-full flex items-start gap-2.5 p-2 rounded-lg border text-left transition-colors ${
                      isCurrent
                        ? 'border-sky-600 bg-sky-50/60 dark:bg-sky-950/30'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-sky-500'
                    }`}
                  >
                    <div className="relative w-32 aspect-video rounded overflow-hidden bg-slate-900 shrink-0">
                      <img
                        src={video.thumbnail}
                        alt={video.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      {video.duration && (
                        <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/80 text-[10px] font-mono text-white">
                          {video.duration}
                        </span>
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug">
                        {video.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {video.channel}
                      </p>
                      {video.views && (
                        <p className="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                          {video.views}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
