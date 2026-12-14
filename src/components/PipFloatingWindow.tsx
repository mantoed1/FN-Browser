import { Maximize2, X } from 'lucide-react';
import type { YouTubeSimState } from '../engine/browserModel';

interface PipFloatingWindowProps {
  ytState: YouTubeSimState;
  effectiveCodec: string;
  cpuPercent: number;
  onReturnToTab: () => void;
  onClosePip: () => void;
}

export function PipFloatingWindow({
  ytState,
  effectiveCodec,
  cpuPercent,
  onReturnToTab,
  onClosePip,
}: PipFloatingWindowProps) {
  const videoId = ytState.activeVideoId || 'aqz-KE-bpKQ';

  return (
    <aside
      aria-label="Pemutar Picture-in-Picture mengambang"
      className="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-50 w-[260px] sm:w-[320px] rounded-lg border border-slate-700 bg-slate-950 text-slate-100 shadow-lg overflow-hidden"
    >
      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 bg-slate-900 border-b border-slate-800 text-[11px] font-mono text-slate-200">
        <span className="truncate">PiP · {effectiveCodec} · CPU {cpuPercent}%</span>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onReturnToTab}
            aria-label="Kembali ke tab YouTube"
            title="Buka Tab YouTube"
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-[11px] font-sans font-medium text-white whitespace-nowrap transition-colors"
          >
            <Maximize2 className="w-3 h-3" />
            <span>Buka Tab</span>
          </button>
          <button
            type="button"
            onClick={onClosePip}
            aria-label="Tutup Picture-in-Picture"
            title="Tutup PiP"
            className="inline-flex items-center justify-center w-6 h-6 rounded bg-white/10 hover:bg-red-600/80 text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="relative aspect-video bg-black">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0`}
          title={ytState.activeVideoTitle}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="w-full h-full border-0"
        />
      </div>
    </aside>
  );
}
