import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  INITIAL_BOOKMARKS,
  INITIAL_DOWNLOADS,
  boostRam,
  closeTab,
  computeSystemTelemetry,
  createInitialTabs,
  createTabFromEntry,
  duplicateTab,
  findBookmarkByUrl,
  getYouTubeMetrics,
  goBackTab,
  goForwardTab,
  hibernateInactiveTabs,
  navigateTab,
  recordHistory,
  resolveOmniboxInput,
  togglePinTab,
  updateBookmarkItem,
  upsertBookmarkItem,
  type BookmarkItem,
  type BrowserSettings,
  type BrowserTab,
  type DownloadItem,
  type HistoryEntry,
  type YouTubeSimState,
} from './engine/browserModel';
import { TabStrip } from './components/TabStrip';
import { NavToolbar } from './components/NavToolbar';
import { BookmarkBar } from './components/BookmarkBar';
import { DownloadManagerPopover } from './components/DownloadManagerPopover';
import { PipFloatingWindow } from './components/PipFloatingWindow';
import { HomePage } from './components/pages/HomePage';
import { YouTubePage } from './components/pages/YouTubePage';
import { WebPageView } from './components/pages/WebPageView';
import { NewsPage } from './components/pages/NewsPage';
import { DocsPage } from './components/pages/DocsPage';
import { LibraryPage } from './components/pages/LibraryPage';
import { SettingsPage } from './components/pages/SettingsPage';
import { ArchitecturePage } from './components/pages/ArchitecturePage';

const STORAGE_KEYS = {
  settings: 'fn_browser_settings_v1',
  bookmarks: 'fn_browser_bookmarks_v1',
  history: 'fn_browser_history_v1',
  docsNote: 'fn_browser_docs_note_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [settings, setSettings] = useState<BrowserSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...readStorage<Partial<BrowserSettings>>(STORAGE_KEYS.settings, {}),
  }));
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() =>
    readStorage<BookmarkItem[]>(STORAGE_KEYS.bookmarks, INITIAL_BOOKMARKS)
  );
  const [history, setHistory] = useState<HistoryEntry[]>(() =>
    readStorage<HistoryEntry[]>(STORAGE_KEYS.history, [
      {
        id: 'hist-init-1',
        title: 'YouTube — Uji 1080p 60fps',
        url: 'https://youtube.com/watch?v=celeron-test',
        visitedAt: Date.now() - 180_000,
      },
      {
        id: 'hist-init-2',
        title: 'Berita Harian — Uji Ad-Blocker',
        url: 'https://berita-harian.id/ekonomi-digital',
        visitedAt: Date.now() - 360_000,
      },
    ])
  );
  const [docsNote, setDocsNote] = useState<string>(() =>
    readStorage<string>(
      STORAGE_KEYS.docsNote,
      'Ringkasan Uji Kinerja FN Browser (Intel Celeron N4020 · 4GB RAM):\n\n1. Cold startup terukur di bawah 1,5 detik pada SSD.\n2. Pemutaran YouTube 1080p 60fps berjalan mulus dengan H.264 DXVA2 (< 35% CPU).\n3. Tab tidur membebaskan memori latar belakang secara agresif sehingga sistem tetap responsif.'
    )
  );

  const [tabs, setTabs] = useState<BrowserTab[]>(() => createInitialTabs());
  const [activeTabId, setActiveTabId] = useState<string>('tab-home');
  const [closedTabs, setClosedTabs] = useState<BrowserTab[]>([]);
  const [isIncognito, setIsIncognito] = useState(false);

  const [downloads, setDownloads] = useState<DownloadItem[]>(INITIAL_DOWNLOADS);
  const [downloadsOpen, setDownloadsOpen] = useState(false);
  const [boostFeedback, setBoostFeedback] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [ytState, setYtState] = useState<YouTubeSimState>({
    isPlaying: true,
    codec: 'h264_hw',
    resolution: '1080p60',
    pipActive: false,
    pipPaused: false,
    currentTimeSec: 42,
    durationSec: 261,
    activeVideoId: 'aqz-KE-bpKQ',
    activeVideoTitle: 'Big Buck Bunny 60fps 4K / 1080p — Uji Pemutaran Hardware H.264',
    activeVideoChannel: 'Blender Foundation',
  });

  // Sync Tailwind dark mode class on documentElement
  useEffect(() => {
    const useDark = settings.theme === 'dark' || isIncognito;
    document.documentElement.classList.toggle('dark', useDark);
  }, [settings.theme, isIncognito]);

  // Persist user data cleanly to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // Ignore quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarks));
    } catch {
      // Ignore quota errors
    }
  }, [bookmarks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
    } catch {
      // Ignore quota errors
    }
  }, [history]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.docsNote, JSON.stringify(docsNote));
    } catch {
      // Ignore quota errors
    }
  }, [docsNote]);

  // Advance simulated video timer & active download progress + auto-sleep check
  useEffect(() => {
    const timer = window.setInterval(() => {
      setYtState((prev) => {
        const playingMain = prev.isPlaying;
        const playingPip = prev.pipActive && !prev.pipPaused;
        if (!playingMain && !playingPip) return prev;
        const nextSec = (prev.currentTimeSec + 1) % prev.durationSec;
        return { ...prev, currentTimeSec: nextSec };
      });

      setDownloads((prev) =>
        prev.map((d) => {
          if (d.status !== 'downloading') return d;
          const nextMb = Math.min(d.sizeMb, d.downloadedMb + 0.3);
          return {
            ...d,
            downloadedMb: nextMb,
            status: nextMb >= d.sizeMb ? 'completed' : 'downloading',
            speedMbps: nextMb >= d.sizeMb ? 0 : d.speedMbps,
          };
        })
      );

      setTabs((prevTabs) =>
        hibernateInactiveTabs(
          prevTabs,
          activeTabId,
          Date.now(),
          settings.autoSleepMinutes,
          ytState.pipActive
        )
      );
    }, 1000);

    return () => window.clearInterval(timer);
  }, [activeTabId, settings.autoSleepMinutes, ytState.pipActive]);

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) ?? tabs[0],
    [tabs, activeTabId]
  );

  const telemetry = useMemo(
    () => computeSystemTelemetry(tabs, settings, ytState, isIncognito),
    [tabs, settings, ytState, isIncognito]
  );

  const ytMetrics = useMemo(
    () => getYouTubeMetrics(settings, ytState),
    [settings, ytState]
  );

  const activeBookmark = useMemo(
    () => findBookmarkByUrl(bookmarks, activeTab.url),
    [bookmarks, activeTab.url]
  );

  const isBookmarked = Boolean(activeBookmark);

  const handleUpdateSettings = useCallback((patch: Partial<BrowserSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleUpdateYtState = useCallback((patch: Partial<YouTubeSimState>) => {
    setYtState((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleSelectTab = useCallback((tabId: string) => {
    const now = Date.now();
    setTabs((prev) =>
      prev.map((t) =>
        t.id === tabId ? { ...t, isSleeping: false, lastActiveAt: now } : t
      )
    );
    setActiveTabId(tabId);
  }, []);

  const handleNewTab = useCallback(() => {
    const tab = createTabFromEntry({
      url: 'https://www.google.com',
      route: 'home',
      title: 'Google',
    });
    setTabs((prev) => [...prev, tab]);
    setActiveTabId(tab.id);
  }, []);

  const handleCloseTab = useCallback(
    (tabId: string) => {
      setTabs((prev) => {
        const result = closeTab(prev, tabId, activeTabId);
        setActiveTabId(result.activeTabId);
        if (result.closedTab) {
          setClosedTabs((old) => [result.closedTab!, ...old].slice(0, 10));
        }
        return result.tabs;
      });
    },
    [activeTabId]
  );

  const handleReopenClosed = useCallback(() => {
    setClosedTabs((prev) => {
      if (prev.length === 0) return prev;
      const [latest, ...rest] = prev;
      const reopened: BrowserTab = {
        ...latest,
        id: `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        isSleeping: false,
        lastActiveAt: Date.now(),
      };
      setTabs((t) => [...t, reopened]);
      setActiveTabId(reopened.id);
      return rest;
    });
  }, []);

  const handleTogglePin = useCallback((tabId: string) => {
    setTabs((prev) => togglePinTab(prev, tabId));
  }, []);

  const handleDuplicateTab = useCallback((tabId: string) => {
    setTabs((prev) => {
      const res = duplicateTab(prev, tabId);
      setActiveTabId(res.newTabId);
      return res.tabs;
    });
  }, []);

  const handleNavigate = useCallback(
    (rawInput: string) => {
      const entry = resolveOmniboxInput(rawInput, settings.searchEngine);
      if (entry.youtubeVideoId) {
        setYtState((prev) => ({
          ...prev,
          activeVideoId: entry.youtubeVideoId!,
          activeVideoTitle: 'Video YouTube',
          activeVideoChannel: 'YouTube',
        }));
      }
      setTabs((prev) => navigateTab(prev, activeTab.id, entry));
      setHistory((prev) => recordHistory(prev, entry, isIncognito));
    },
    [activeTab.id, isIncognito, settings.searchEngine]
  );

  // Receive link navigation clicks from proxied /api/browse pages inside iframe
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin && event.origin !== 'null') return;
      const data = event.data as { type?: string; url?: string } | null;
      if (
        data &&
        data.type === 'fn-navigate' &&
        typeof data.url === 'string' &&
        (data.url.startsWith('http://') || data.url.startsWith('https://'))
      ) {
        handleNavigate(data.url);
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [handleNavigate]);

  const handleSelectYouTubeVideo = useCallback(
    (video: { videoId: string; title: string; channel: string }) => {
      setYtState((prev) => ({
        ...prev,
        activeVideoId: video.videoId,
        activeVideoTitle: video.title,
        activeVideoChannel: video.channel,
      }));
      const entry = resolveOmniboxInput(
        `https://www.youtube.com/watch?v=${video.videoId}`,
        settings.searchEngine
      );
      entry.title = `${video.title} — YouTube`;
      setTabs((prev) => navigateTab(prev, activeTab.id, entry));
      setHistory((prev) => recordHistory(prev, entry, isIncognito));
    },
    [activeTab.id, isIncognito, settings.searchEngine]
  );

  const handleBack = useCallback(() => {
    setTabs((prev) => goBackTab(prev, activeTab.id));
  }, [activeTab.id]);

  const handleForward = useCallback(() => {
    setTabs((prev) => goForwardTab(prev, activeTab.id));
  }, [activeTab.id]);

  const handleReload = useCallback(() => {
    const now = Date.now();
    setReloadNonce((n) => n + 1);
    setTabs((prev) =>
      prev.map((t) =>
        t.id === activeTab.id ? { ...t, isSleeping: false, lastActiveAt: now } : t
      )
    );
  }, [activeTab.id]);

  const handleBoostRam = useCallback(() => {
    const res = boostRam(tabs, activeTab.id, settings, ytState, ytState.pipActive);
    setTabs(res.tabs);
    setBoostFeedback(`Hemat ${res.freedMb} MB`);
    window.setTimeout(() => setBoostFeedback(null), 2400);
  }, [activeTab.id, settings, tabs, ytState]);

  const handleSaveBookmark = useCallback(
    (input: { id?: string; title: string; url: string; folder?: string }) => {
      setBookmarks((prev) => upsertBookmarkItem(prev, input));
    },
    []
  );

  const handleEditBookmark = useCallback(
    (id: string, patch: { title: string; url: string; folder: string }) => {
      setBookmarks((prev) => updateBookmarkItem(prev, id, patch));
    },
    []
  );

  const handleDeleteBookmark = useCallback((id: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const handleAddBookmark = useCallback(
    (title: string, url: string, folder?: string) => {
      setBookmarks((prev) =>
        upsertBookmarkItem(prev, { title, url, folder: folder ?? 'Tersimpan' })
      );
    },
    []
  );

  const handleToggleDownloadPause = useCallback((id: string) => {
    setDownloads((prev) =>
      prev.map((d) => {
        if (d.id !== id || d.status === 'completed') return d;
        return d.status === 'downloading'
          ? { ...d, status: 'paused', speedMbps: 0 }
          : { ...d, status: 'downloading', speedMbps: 1.6 };
      })
    );
  }, []);

  const handleAddDemoDownload = useCallback(() => {
    const id = `dl-${Date.now()}`;
    setDownloads((prev) => [
      {
        id,
        fileName: `WebView2-Runtime-Patch-${prev.length + 1}.msix`,
        sizeMb: 12.6,
        downloadedMb: 0.8,
        speedMbps: 1.8,
        status: 'downloading',
        sourceUrl: 'https://fnbrowser.local/updates',
      },
      ...prev,
    ]);
  }, []);

  // Keyboard shortcuts (Ctrl/Alt combinations)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        handleReopenClosed();
      } else if ((e.ctrlKey || e.metaKey || e.altKey) && e.key.toLowerCase() === 't') {
        e.preventDefault();
        handleNewTab();
      } else if ((e.ctrlKey || e.metaKey || e.altKey) && e.key.toLowerCase() === 'w') {
        e.preventDefault();
        handleCloseTab(activeTab.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab.id, handleCloseTab, handleNewTab, handleReopenClosed]);

  const handleReturnToYouTubeTab = useCallback(() => {
    const ytTab = tabs.find((t) => t.route === 'youtube');
    if (ytTab) {
      handleSelectTab(ytTab.id);
    } else {
      const created = createTabFromEntry({
        url: `https://www.youtube.com/watch?v=${ytState.activeVideoId}`,
        route: 'youtube',
        title: 'YouTube',
        youtubeVideoId: ytState.activeVideoId,
      });
      setTabs((prev) => [...prev, created]);
      setActiveTabId(created.id);
    }
  }, [handleSelectTab, tabs, ytState.activeVideoId]);

  const showFloatingPip = ytState.pipActive && activeTab.route !== 'youtube';

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Browser Chrome (Flat Windows UI) */}
      <header className="sticky top-0 z-30">
        <TabStrip
          tabs={tabs}
          activeTabId={activeTab.id}
          isIncognito={isIncognito}
          canReopenClosed={closedTabs.length > 0}
          onSelectTab={handleSelectTab}
          onCloseTab={handleCloseTab}
          onNewTab={handleNewTab}
          onTogglePin={handleTogglePin}
          onDuplicateTab={handleDuplicateTab}
          onReopenClosed={handleReopenClosed}
        />

        <NavToolbar
          activeTab={activeTab}
          settings={settings}
          telemetry={telemetry}
          isBookmarked={isBookmarked}
          activeBookmark={activeBookmark}
          isIncognito={isIncognito}
          downloads={downloads}
          downloadsOpen={downloadsOpen}
          boostFeedback={boostFeedback}
          onBack={handleBack}
          onForward={handleForward}
          onReload={handleReload}
          onHome={() => handleNavigate('fn://home')}
          onNewTab={handleNewTab}
          onNavigateOmnibox={handleNavigate}
          onToggleSearchEngine={() =>
            handleUpdateSettings({
              searchEngine: settings.searchEngine === 'google' ? 'duckduckgo' : 'google',
            })
          }
          onSaveBookmark={handleSaveBookmark}
          onDeleteBookmark={handleDeleteBookmark}
          onBoostRam={handleBoostRam}
          onToggleAdBlocker={() =>
            handleUpdateSettings({ adBlockerEnabled: !settings.adBlockerEnabled })
          }
          onToggleDownloads={() => setDownloadsOpen((v) => !v)}
          onToggleIncognito={() => setIsIncognito((v) => !v)}
          onToggleTheme={() =>
            handleUpdateSettings({
              theme: settings.theme === 'dark' ? 'light' : 'dark',
            })
          }
          onOpenSettings={() => handleNavigate('fn://settings')}
        />

        {settings.showBookmarkBar && (
          <BookmarkBar
            bookmarks={bookmarks}
            isIncognito={isIncognito}
            onNavigate={handleNavigate}
          />
        )}
      </header>

      {/* Main Browser Viewport */}
      <main className={`relative flex-1 overflow-y-auto ${showFloatingPip ? 'pb-40 sm:pb-8' : ''}`}>
        {downloadsOpen && (
          <DownloadManagerPopover
            downloads={downloads}
            onTogglePause={handleToggleDownloadPause}
            onRemoveDownload={(id) =>
              setDownloads((prev) => prev.filter((d) => d.id !== id))
            }
            onAddDemoDownload={handleAddDemoDownload}
            onClose={() => setDownloadsOpen(false)}
          />
        )}

        {(activeTab.route === 'home' || activeTab.route === 'search') && (
          <HomePage
            activeTab={activeTab}
            settings={settings}
            telemetry={telemetry}
            isIncognito={isIncognito}
            onNavigate={handleNavigate}
          />
        )}

        {activeTab.route === 'youtube' && (
          <YouTubePage
            activeTab={activeTab}
            settings={settings}
            ytState={ytState}
            onUpdateYtState={handleUpdateYtState}
            onUpdateSettings={handleUpdateSettings}
            onSelectVideo={handleSelectYouTubeVideo}
          />
        )}

        {activeTab.route === 'web' && (
          <WebPageView
            activeTab={activeTab}
            settings={settings}
            reloadNonce={reloadNonce}
            onReload={handleReload}
          />
        )}

        {activeTab.route === 'news' && (
          <NewsPage
            settings={settings}
            onToggleAdBlocker={() =>
              handleUpdateSettings({ adBlockerEnabled: !settings.adBlockerEnabled })
            }
          />
        )}

        {activeTab.route === 'docs' && (
          <DocsPage noteContent={docsNote} onSaveNote={setDocsNote} />
        )}

        {(activeTab.route === 'bookmarks' || activeTab.route === 'history') && (
          <LibraryPage
            mode={activeTab.route}
            bookmarks={bookmarks}
            history={history}
            isIncognito={isIncognito}
            onNavigate={handleNavigate}
            onAddBookmark={handleAddBookmark}
            onEditBookmark={handleEditBookmark}
            onDeleteBookmark={handleDeleteBookmark}
            onDeleteHistoryItem={(id) =>
              setHistory((prev) => prev.filter((h) => h.id !== id))
            }
            onClearHistory={() => setHistory([])}
            onSwitchMode={handleNavigate}
          />
        )}

        {activeTab.route === 'settings' && (
          <SettingsPage
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onBoostRam={handleBoostRam}
          />
        )}

        {activeTab.route === 'architecture' && <ArchitecturePage />}
      </main>

      {/* Floating Picture-in-Picture Player when active on non-YouTube tabs */}
      {showFloatingPip && (
        <PipFloatingWindow
          ytState={ytState}
          effectiveCodec={ytMetrics.effectiveCodec}
          cpuPercent={ytMetrics.cpuPercent}
          onReturnToTab={handleReturnToYouTubeTab}
          onClosePip={() => handleUpdateYtState({ pipActive: false, pipPaused: false })}
        />
      )}
    </div>
  );
}
