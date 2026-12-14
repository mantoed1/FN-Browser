import { useEffect, useState } from 'react';
import { ExternalLink, RefreshCw, Shield, ShieldOff } from 'lucide-react';
import type { BrowserSettings, BrowserTab } from '../../engine/browserModel';

interface WebPageViewProps {
  activeTab: BrowserTab;
  settings: BrowserSettings;
  reloadNonce: number;
  onReload: () => void;
}

export function WebPageView({
  activeTab,
  settings,
  reloadNonce,
  onReload,
}: WebPageViewProps) {
  const [isLoading, setIsLoading] = useState(true);
  const proxySrc = `/api/browse?url=${encodeURIComponent(activeTab.url)}&adblock=${settings.adBlockerEnabled ? '1' : '0'}&r=${reloadNonce}`;

  useEffect(() => {
    setIsLoading(true);
  }, [proxySrc]);

  return (
    <div className="flex flex-col h-full min-h-[calc(100vh-118px)] bg-white dark:bg-slate-950">
      {/* Slim page load & protection strip */}
      <div className="flex items-center justify-between gap-3 px-4 py-1.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          {isLoading ? (
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-sky-500 animate-pulse shrink-0" />
          ) : (
            <span className="inline-block w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
          )}
          <span className="font-mono text-slate-600 dark:text-slate-300 truncate">
            {isLoading ? `Memuat ${activeTab.url}...` : activeTab.url}
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <span className="hidden sm:inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
            {settings.adBlockerEnabled ? (
              <>
                <Shield className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Filter Iklan Aktif</span>
              </>
            ) : (
              <>
                <ShieldOff className="w-3.5 h-3.5 text-slate-400" />
                <span>Filter Nonaktif</span>
              </>
            )}
          </span>

          <button
            type="button"
            onClick={onReload}
            aria-label="Muat ulang situs ini"
            className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-400"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Muat Ulang</span>
          </button>

          <a
            href={activeTab.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-400 hover:underline font-medium"
          >
            <span>Tab Eksternal</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {/* Live proxied web viewport */}
      <div className="relative flex-1 bg-white">
        <iframe
          key={proxySrc}
          src={proxySrc}
          title={activeTab.title}
          onLoad={() => setIsLoading(false)}
          sandbox="allow-scripts allow-forms allow-popups"
          className="w-full h-full min-h-[calc(100vh-154px)] border-0 bg-white"
        />
      </div>
    </div>
  );
}
