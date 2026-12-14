import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  Copy,
  Globe,
  Moon,
  Pin,
  Play,
  Plus,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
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

function TabIcon({ tab }: { tab: BrowserTab }) {
  if (tab.isSleeping) {
    return (
      <Moon
        className="w-3.5 h-3.5 shrink-0 text-amber-600 dark:text-amber-400"
        aria-label="Tab tidur"
      />
    );
  }
  if (tab.route === 'youtube') {
    return <Play className="w-3.5 h-3.5 shrink-0 text-red-600 dark:text-red-500" aria-hidden="true" />;
  }
  if (tab.route === 'search' || tab.route === 'home') {
    return <Search className="w-3.5 h-3.5 shrink-0 text-[#0b57d0] dark:text-[#8ab4f8]" aria-hidden="true" />;
  }
  if (tab.route === 'settings' || tab.route === 'architecture') {
    return <SlidersHorizontal className="w-3.5 h-3.5 shrink-0 text-slate-500" aria-hidden="true" />;
  }
  return <Globe className="w-3.5 h-3.5 shrink-0 text-slate-500 dark:text-slate-400" aria-hidden="true" />;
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
  const [searchOpen, setSearchOpen] = useState(false);
  const [tabFilter, setTabFilter] = useState('');
  const searchMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!searchOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (searchMenuRef.current && !searchMenuRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [searchOpen]);

  const filteredTabs = tabs.filter(
    (t) =>
      t.title.toLowerCase().includes(tabFilter.toLowerCase()) ||
      t.url.toLowerCase().includes(tabFilter.toLowerCase())
  );

  return (
    <div
      className={`flex items-end gap-1.5 px-2.5 pt-1.5 select-none ${
        isIncognito
          ? 'bg-[#17171a] text-slate-100'
          : 'bg-[#d3e3fd] dark:bg-[#202124] text-[#1f1f1f] dark:text-[#e8eaed]'
      }`}
    >
      {/* Chrome Left Tab Search Chevron Button + Popover */}
      <div className="relative pb-1 shrink-0" ref={searchMenuRef}>
        <button
          type="button"
          onClick={() => setSearchOpen((v) => !v)}
          aria-expanded={searchOpen}
          aria-label="Cari tab terbuka"
          title="Cari Tab (Tab Search)"
          className="inline-flex items-center justify-center w-7 h-7 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-[#444746] dark:text-[#9aa0a6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b57d0] transition-colors"
        >
          <ChevronDown className="w-4 h-4" />
        </button>

        {searchOpen && (
          <div className="absolute left-0 top-9 z-50 w-72 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#292a2d] shadow-lg overflow-hidden">
            <div className="p-2 border-b border-slate-200 dark:border-slate-700">
              <input
                type="text"
                value={tabFilter}
                onChange={(e) => setTabFilter(e.target.value)}
                placeholder="Cari tab terbuka..."
                aria-label="Filter daftar tab"
                className="w-full px-3 py-1.5 rounded-lg bg-[#edf2fa] dark:bg-[#202124] text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
              />
            </div>
            <div className="max-h-60 overflow-y-auto py-1">
              {filteredTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    onSelectTab(t.id);
                    setSearchOpen(false);
                    setTabFilter('');
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-700/60 ${
                    t.id === activeTabId ? 'bg-[#edf2fa] dark:bg-slate-700/40 font-semibold' : ''
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <TabIcon tab={t} />
                    <span className="truncate">{t.title}</span>
                  </div>
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 shrink-0 tabular-nums">
                    {t.isSleeping ? '6 MB' : 'Aktif'}
                  </span>
                </button>
              ))}
              {filteredTabs.length === 0 && (
                <p className="px-3 py-3 text-xs text-slate-500 text-center">
                  Tidak ada tab yang cocok.
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Chrome Tab Strip + Inline '+' Button */}
      <div
        role="tablist"
        aria-label="Tab peramban terbuka"
        className="flex items-end overflow-x-auto flex-1 min-w-0"
      >
        {tabs.map((tab, index) => {
          const isActive = tab.id === activeTabId;
          const nextIsActive = tabs[index + 1]?.id === activeTabId;
          return (
            <div
              key={tab.id}
              className={`group relative flex items-center gap-0.5 rounded-t-[10px] transition-colors duration-150 ${
                tab.isPinned ? 'min-w-[116px] max-w-[170px]' : 'min-w-[138px] max-w-[232px] flex-1'
              } ${
                isActive
                  ? isIncognito
                    ? 'bg-[#28292e] text-white'
                    : 'bg-white dark:bg-[#35363a] text-[#1f1f1f] dark:text-[#e8eaed]'
                  : isIncognito
                    ? 'bg-transparent text-slate-400 hover:bg-white/10 hover:text-slate-100'
                    : 'bg-transparent text-[#444746] dark:text-[#9aa0a6] hover:bg-white/55 dark:hover:bg-white/10 hover:text-[#1f1f1f] dark:hover:text-[#e8eaed]'
              }`}
            >
              <button
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectTab(tab.id)}
                title={`${tab.title}${tab.isSleeping ? ' (Mode Tidur — hemat RAM)' : ''}`}
                className="flex items-center gap-2 pl-3 pr-1 h-[34px] flex-1 min-w-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b57d0] rounded-tl-[10px]"
              >
                {tab.isPinned && (
                  <Pin className="w-3 h-3 shrink-0 text-[#0b57d0] dark:text-[#8ab4f8]" aria-hidden="true" />
                )}
                <TabIcon tab={tab} />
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

              <div className="flex items-center pr-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onTogglePin(tab.id)}
                  aria-label={tab.isPinned ? `Lepas pin tab ${tab.title}` : `Pin tab ${tab.title}`}
                  title={tab.isPinned ? 'Lepas Pin' : 'Pin Tab'}
                  className="hidden group-hover:inline-flex group-focus-within:inline-flex p-1 rounded-full text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                >
                  <Pin className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onDuplicateTab(tab.id)}
                  aria-label={`Duplikasi tab ${tab.title}`}
                  title="Duplikasi Tab"
                  className="hidden group-hover:inline-flex group-focus-within:inline-flex p-1 rounded-full text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                >
                  <Copy className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onCloseTab(tab.id)}
                  aria-label={`Tutup tab ${tab.title}`}
                  title="Tutup Tab (Ctrl+W)"
                  className="p-1 rounded-full text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Chrome subtle vertical divider between inactive tabs */}
              {!isActive && !nextIsActive && index < tabs.length - 1 && (
                <span
                  aria-hidden="true"
                  className="w-px h-4 bg-black/15 dark:bg-white/15 shrink-0 group-hover:opacity-0"
                />
              )}
            </div>
          );
        })}

        <button
          type="button"
          onClick={onNewTab}
          aria-label="Buka tab baru"
          title="Tab Baru (Ctrl+T)"
          className="inline-flex items-center justify-center w-7 h-7 mb-1 ml-1 rounded-full text-[#1f1f1f] dark:text-[#e8eaed] hover:bg-black/10 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b57d0] shrink-0 transition-colors"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>

      {/* Right Chrome Brand & Reopen Closed */}
      <div className="flex items-center gap-2 pb-1.5 shrink-0">
        {canReopenClosed && (
          <button
            type="button"
            onClick={onReopenClosed}
            aria-label="Buka kembali tab yang ditutup"
            title="Buka Tab Tertutup (Ctrl+Shift+T)"
            className="inline-flex items-center gap-1 px-2 h-6 rounded-full text-xs font-medium text-[#444746] dark:text-[#e8eaed] hover:bg-black/10 dark:hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0b57d0] whitespace-nowrap shrink-0 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Buka Ulang</span>
          </button>
        )}

        <div className="hidden md:flex items-center gap-1.5 pl-1 pr-0.5">
          <img
            src="/fn-browser-icon.png"
            alt=""
            className="w-4 h-4 rounded-full shrink-0"
          />
          <span className="font-display font-semibold text-[11px] tracking-tight text-[#444746] dark:text-[#9aa0a6] whitespace-nowrap">
            FN Browser
          </span>
          {isIncognito && (
            <span className="text-[11px] font-medium text-amber-400 whitespace-nowrap">
              · Penyamaran
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
