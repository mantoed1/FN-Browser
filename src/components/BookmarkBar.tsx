import { Bookmark, Clock, Cpu, Globe } from 'lucide-react';
import type { BookmarkItem } from '../engine/browserModel';

interface BookmarkBarProps {
  bookmarks: BookmarkItem[];
  isIncognito: boolean;
  onNavigate: (url: string) => void;
}

export function BookmarkBar({ bookmarks, isIncognito, onNavigate }: BookmarkBarProps) {
  return (
    <div
      className={`flex items-center justify-between gap-4 px-3 py-1.5 border-b text-xs ${
        isIncognito
          ? 'bg-slate-900 border-slate-800 text-slate-300'
          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
      }`}
    >
      <div className="flex items-center gap-1 overflow-x-auto flex-1 min-w-0">
        {bookmarks.map((bm) => (
          <button
            key={bm.id}
            type="button"
            onClick={() => onNavigate(bm.url)}
            title={bm.url}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded hover:bg-slate-200/70 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
          >
            <Globe className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span>{bm.title}</span>
          </button>
        ))}
      </div>

      <div className="hidden sm:flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => onNavigate('fn://bookmarks')}
          className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-200/70 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
        >
          <Bookmark className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
          <span>Semua Penanda</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('fn://history')}
          className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-200/70 dark:hover:bg-slate-800 whitespace-nowrap shrink-0 transition-colors"
        >
          <Clock className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
          <span>Riwayat</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('fn://architecture')}
          className="inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-slate-200/70 dark:hover:bg-slate-800 text-sky-700 dark:text-sky-400 font-medium whitespace-nowrap shrink-0 transition-colors"
        >
          <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Arsitektur PRD</span>
        </button>
      </div>
    </div>
  );
}
