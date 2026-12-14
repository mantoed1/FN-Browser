import { Pause, Play, Plus, Trash2, X } from 'lucide-react';
import type { DownloadItem } from '../engine/browserModel';

interface DownloadManagerPopoverProps {
  downloads: DownloadItem[];
  onTogglePause: (id: string) => void;
  onRemoveDownload: (id: string) => void;
  onAddDemoDownload: () => void;
  onClose: () => void;
}

export function DownloadManagerPopover({
  downloads,
  onTogglePause,
  onRemoveDownload,
  onAddDemoDownload,
  onClose,
}: DownloadManagerPopoverProps) {
  return (
    <div
      role="dialog"
      aria-label="Manajer Unduhan"
      className="absolute right-3 top-2 z-40 w-[360px] max-w-[calc(100vw-24px)] rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800">
        <div>
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Manajer Unduhan
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Streaming tulis langsung · Jejak RAM minimal
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onAddDemoDownload}
            aria-label="Mulai simulasi unduhan baru"
            title="Simulasi Unduhan Baru"
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Unduh File</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup manajer unduhan"
            className="p-1 rounded text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="max-h-[320px] overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
        {downloads.length === 0 ? (
          <div className="px-4 py-8 text-center text-xs text-slate-500 dark:text-slate-400">
            Belum ada file yang diunduh.
          </div>
        ) : (
          downloads.map((item) => {
            const pct = Math.min(100, Math.round((item.downloadedMb / item.sizeMb) * 100));
            return (
              <div key={item.id} className="px-4 py-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {item.fileName}
                    </p>
                    <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {item.downloadedMb.toFixed(1)} / {item.sizeMb.toFixed(1)} MB
                      {item.status === 'downloading' && ` · ${item.speedMbps.toFixed(1)} MB/s`}
                      {item.status === 'paused' && ' · Dijeda'}
                      {item.status === 'completed' && ' · Selesai'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {item.status !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => onTogglePause(item.id)}
                        aria-label={
                          item.status === 'downloading'
                            ? `Jeda unduhan ${item.fileName}`
                            : `Lanjutkan unduhan ${item.fileName}`
                        }
                        className="p-1.5 rounded border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
                      >
                        {item.status === 'downloading' ? (
                          <Pause className="w-3.5 h-3.5" />
                        ) : (
                          <Play className="w-3.5 h-3.5" />
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onRemoveDownload(item.id)}
                      aria-label={`Hapus unduhan ${item.fileName}`}
                      className="p-1.5 rounded text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-150 ${
                      item.status === 'completed'
                        ? 'bg-emerald-600'
                        : item.status === 'paused'
                          ? 'bg-amber-500'
                          : 'bg-sky-600'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
