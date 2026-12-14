import { Maximize2, Pause, Play, X } from 'lucide-react';
import type { YouTubeSimState } from '../engine/browserModel';

interface PipFloatingWindowProps {
  ytState: YouTubeSimState;
  effectiveCodec: string;
  cpuPercent: number;
  onTogglePause: () => void;
  onReturnToTab: () => void;
  onClosePip: () => void;
}

export function PipFloatingWindow({
  ytState,
  effectiveCodec,
  cpuPercent,
  onTogglePause,
  onReturnToTab,
  onClosePip,
}: PipFloatingWindowProps) {
  return (
    <aside
      aria-label="Pemutar Picture-in-Picture mengambang"
      className="fixed bottom-3 right-3 sm:bottom-4 sm:right-4 z-50 w-[230px] sm:w-[300px] rounded-lg border border-slate-700 bg-slate-950 text-slate-100 shadow-lg overflow-hidden"
    >
      <div className="relative aspect-video bg-slate-900">
        <img
          src="/src/assets/images/youtube_celeron_benchmark_1797219671790.jpg"
          alt="Pemutaran Video Picture-in-Picture"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/85 via-black/25 to-black/85 flex flex-col justify-between p-2.5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-white">
            <span className="truncate">PiP · {effectiveCodec}</span>
            <span className="tabular-nums shrink-0">CPU {cpuPercent}%</span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onTogglePause}
                aria-label={ytState.pipPaused ? 'Putar video PiP' : 'Jeda video PiP'}
                className="inline-flex items-center justify-center w-8 h-8 rounded bg-white/15 hover:bg-white/25 text-white transition-colors"
              >
                {ytState.pipPaused ? (
                  <Play className="w-4 h-4" />
                ) : (
                  <Pause className="w-4 h-4" />
                )}
              </button>
              <button
                type="button"
                onClick={onReturnToTab}
                aria-label="Kembali ke tab YouTube"
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-white/15 hover:bg-white/25 text-xs font-medium text-white whitespace-nowrap transition-colors"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>Buka Tab</span>
              </button>
            </div>
            <button
              type="button"
              onClick={onClosePip}
              aria-label="Tutup Picture-in-Picture"
              className="inline-flex items-center justify-center w-8 h-8 rounded bg-white/15 hover:bg-red-600/80 text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
}
