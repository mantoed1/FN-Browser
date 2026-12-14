import { Copy, Moon, Pin, Plus, RotateCcw, X } from 'lucide-react';
import type { BrowserTab } from '../engine/browserModel';

interface TabStripProps {
  tabs: BrowserTab[];
  activeTabId: string;
  isIncognito: boolean;
  canReopenClosed: boolean;
  onSelectTab: (tabId: string) => void;
  onCloseTab: (tabId: string) => void;
  onNewTab: () => void;
  onTogglePin: (tabId: string) => void;
  onDuplicateTab: (tabId: string) => void;
  onReopenClosed: () => void;
}

export function TabStrip({
  tabs,
  activeTabId,
  isIncognito,
  canReopenClosed,
  onSelectTab,
  onCloseTab,
  onNewTab,
  onTogglePin,
  onDuplicateTab,
  onReopenClosed,
}: TabStripProps) {
  return (
    <div
      className={`flex items-center gap-2 px-3 pt-2 border-b select-none ${
        isIncognito
          ? 'bg-slate-950 border-slate-800 text-slate-100'
          : 'bg-slate-200 dark:bg-slate-900 border-slate-300 dark:border-slate-800 text-slate-900 dark:text-slate-100'
      }`}
    >
      {/* Window / Brand mark */}
      <div className="flex items-center gap-2 pr-2 pb-1.5 shrink-0">
        <span className="font-display font-bold text-sm tracking-tight whitespace-nowrap">
          FN Browser
        </span>
        {isIncognito && (
          <span className="text-xs font-medium text-amber-400 whitespace-nowrap">
            · Penyamaran
          </span>
        )}
      </div>

      {/* Tabs container */}
      <div
        role="tablist"
        aria-label="Tab peramban terbuka"
        className="flex items-end gap-1 overflow-x-auto flex-1 min-w-0"
      >
        {tabs.map((tab) => {
          const isActive = tab.id === activeTabId;
          return (
            <div
              key={tab.id}
              className={`group flex items-center gap-0.5 rounded-t-md border border-b-0 transition-colors duration-150 ${
                tab.isPinned ? 'min-w-[120px] max-w-[175px]' : 'min-w-[140px] max-w-[220px] flex-1'
              } ${
                isActive
                  ? isIncognito
                    ? 'bg-slate-900 border-slate-700 text-white'
                    : 'bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-700 text-slate-900 dark:text-slate-100'
                  : isIncognito
                    ? 'bg-slate-950 border-transparent text-slate-400 hover:bg-slate-900/70 hover:text-slate-200'
                    : 'bg-slate-200/70 dark:bg-slate-900 border-transparent text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              <button
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectTab(tab.id)}
                title={`${tab.title}${tab.isSleeping ? ' (Mode Tidur — hemat RAM)' : ''}`}
                className="flex items-center gap-1.5 pl-2.5 pr-1 py-2 flex-1 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded-tl-md"
              >
                {tab.isPinned && (
                  <Pin className="w-3.5 h-3.5 shrink-0 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                )}
                {tab.isSleeping && (
                  <Moon
                    className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                    aria-label="Tab tidur"
                  />
                )}
                <span
                  className={`text-xs font-medium truncate ${
                    tab.isSleeping ? 'opacity-65 italic' : ''
                  }`}
                >
                  {tab.title}
                </span>
                {tab.isSleeping && (
                  <span className="text-[11px] font-mono text-amber-700 dark:text-amber-400 shrink-0 tabular-nums">
                    6MB
                  </span>
                )}
              </button>

              <div className="flex items-center pr-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onTogglePin(tab.id)}
                  aria-label={tab.isPinned ? `Lepas pin tab ${tab.title}` : `Pin tab ${tab.title}`}
                  title={tab.isPinned ? 'Lepas Pin' : 'Pin Tab'}
                  className="hidden group-hover:inline-flex group-focus-within:inline-flex p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
                >
                  <Pin className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onDuplicateTab(tab.id)}
                  aria-label={`Duplikasi tab ${tab.title}`}
                  title="Duplikasi Tab"
                  className="hidden group-hover:inline-flex group-focus-within:inline-flex p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
                >
                  <Copy className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onCloseTab(tab.id)}
                  aria-label={`Tutup tab ${tab.title}`}
                  title="Tutup Tab (Ctrl+W)"
                  className="p-1 rounded text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tab strip right controls */}
      <div className="flex items-center gap-1 pb-1.5 shrink-0">
        <button
          type="button"
          onClick={onNewTab}
          aria-label="Buka tab baru"
          title="Tab Baru (Ctrl+T)"
          className="inline-flex items-center justify-center w-8 h-8 rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-300/70 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 transition-colors"
        >
          <Plus className="w-4 h-4" />
        </button>

        {canReopenClosed && (
          <button
            type="button"
            onClick={onReopenClosed}
            aria-label="Buka kembali tab yang ditutup"
            title="Buka Tab Tertutup (Ctrl+Shift+T)"
            className="inline-flex items-center gap-1 px-2 h-8 rounded-md text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-300/70 dark:hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 whitespace-nowrap shrink-0 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Buka Ulang</span>
          </button>
        )}
      </div>
    </div>
  );
}
