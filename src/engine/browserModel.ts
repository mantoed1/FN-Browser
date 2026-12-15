export type SearchEngine = 'google' | 'duckduckgo';

export type VideoCodecMode = 'h264_hw' | 'vp9_hw' | 'av1_sw';

export type PageRoute =
  | 'home'
  | 'youtube'
  | 'web'
  | 'news'
  | 'docs'
  | 'bookmarks'
  | 'history'
  | 'settings'
  | 'architecture'
  | 'search';

export interface TabNavigationEntry {
  url: string;
  route: PageRoute;
  title: string;
  searchQuery?: string;
  youtubeVideoId?: string;
  youtubeQuery?: string;
}

export interface BrowserTab {
  id: string;
  title: string;
  url: string;
  route: PageRoute;
  searchQuery?: string;
  youtubeVideoId?: string;
  youtubeQuery?: string;
  isPinned: boolean;
  isSleeping: boolean;
  lastActiveAt: number;
  historyStack: TabNavigationEntry[];
  historyIndex: number;
}

export interface BookmarkItem {
  id: string;
  title: string;
  url: string;
  folder: string;
  createdAt: number;
}

export interface HistoryEntry {
  id: string;
  title: string;
  url: string;
  visitedAt: number;
}

export type DownloadStatus = 'downloading' | 'paused' | 'completed';

export interface DownloadItem {
  id: string;
  fileName: string;
  sizeMb: number;
  downloadedMb: number;
  speedMbps: number;
  status: DownloadStatus;
  sourceUrl: string;
}

export interface BrowserSettings {
  theme: 'light' | 'dark';
  searchEngine: SearchEngine;
  autoSleepMinutes: 1 | 3 | 5 | 10;
  adBlockerEnabled: boolean;
  processPerSite: boolean;
  rendererLimit: 2 | 4 | 8;
  hardwareVideoAccel: boolean;
  blockAv1Codec: boolean;
  youtubeLiteMode: boolean;
  showBookmarkBar: boolean;
}

export interface YouTubeSimState {
  isPlaying: boolean;
  codec: VideoCodecMode;
  resolution: '720p60' | '1080p60';
  pipActive: boolean;
  pipPaused: boolean;
  currentTimeSec: number;
  durationSec: number;
  activeVideoId: string;
  activeVideoTitle: string;
  activeVideoChannel: string;
}

export interface TelemetrySummary {
  totalRamMb: number;
  baseRuntimeMb: number;
  tabsRamMb: number;
  activeTabCount: number;
  sleepingTabCount: number;
  ramSavedBySleepMb: number;
  ramSavedByAdBlockMb: number;
  estimatedCpuPercent: number;
  ytCpuPercent: number;
  ytDroppedFramesPerSec: number;
  blockedRequestsCount: number;
  withinIdleTarget: boolean;
  withinLoadTarget: boolean;
}

export const DEFAULT_SETTINGS: BrowserSettings = {
  theme: 'light',
  searchEngine: 'google',
  autoSleepMinutes: 3,
  adBlockerEnabled: true,
  processPerSite: true,
  rendererLimit: 2,
  hardwareVideoAccel: true,
  blockAv1Codec: true,
  youtubeLiteMode: true,
  showBookmarkBar: true,
};

export const INITIAL_BOOKMARKS: BookmarkItem[] = [
  {
    id: 'bm-google',
    title: 'Google',
    url: 'https://www.google.com',
    folder: 'Utama',
    createdAt: 1734100000000,
  },
  {
    id: 'bm-yt',
    title: 'YouTube',
    url: 'https://www.youtube.com',
    folder: 'Media',
    createdAt: 1734100100000,
  },
  {
    id: 'bm-wiki',
    title: 'Wikipedia',
    url: 'https://id.wikipedia.org',
    folder: 'Referensi',
    createdAt: 1734100200000,
  },
  {
    id: 'bm-news',
    title: 'Berita Uji (Ad-Block)',
    url: 'https://berita-harian.id/ekonomi-digital',
    folder: 'Uji',
    createdAt: 1734100300000,
  },
  {
    id: 'bm-arch',
    title: 'Arsitektur FN',
    url: 'fn://architecture',
    folder: 'Teknis',
    createdAt: 1734100400000,
  },
];

export const INITIAL_DOWNLOADS: DownloadItem[] = [
  {
    id: 'dl-1',
    fileName: 'FNBrowserSetup-x64-WebView2.exe',
    sizeMb: 22.4,
    downloadedMb: 22.4,
    speedMbps: 0,
    status: 'completed',
    sourceUrl: 'https://fnbrowser.local/releases/v1.0',
  },
  {
    id: 'dl-2',
    fileName: 'EasyList-ID-Ringan-Filter.txt',
    sizeMb: 3.8,
    downloadedMb: 2.1,
    speedMbps: 1.4,
    status: 'downloading',
    sourceUrl: 'https://fnbrowser.local/filters/easylist-id',
  },
  {
    id: 'dl-3',
    fileName: 'Laporan-Keuangan-Q4-2026.pdf',
    sizeMb: 8.5,
    downloadedMb: 4.0,
    speedMbps: 0,
    status: 'paused',
    sourceUrl: 'https://docs.fn/laporan-kerja',
  },
];

export function extractYouTubeVideoId(rawUrl: string): string | null {
  try {
    const normalized = /^https?:\/\//i.test(rawUrl) ? rawUrl : `https://${rawUrl}`;
    const u = new URL(normalized);
    const host = u.hostname.toLowerCase();

    if (host === 'youtu.be' || host.endsWith('.youtu.be')) {
      const id = u.pathname.replace(/^\/+/, '').split('/')[0];
      return id ? (id === 'celeron-test' ? 'aqz-KE-bpKQ' : id) : null;
    }

    if (host.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v) return v === 'celeron-test' ? 'aqz-KE-bpKQ' : v;
      const parts = u.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'shorts' || parts[0] === 'embed' || parts[0] === 'live') && parts[1]) {
        return parts[1];
      }
    }
  } catch {
    return null;
  }
  return null;
}

export function resolveOmniboxInput(
  rawInput: string,
  searchEngine: SearchEngine
): TabNavigationEntry {
  const trimmed = rawInput.trim();
  const lower = trimmed.toLowerCase();
  if (
    !trimmed ||
    lower === 'fn://home' ||
    lower === 'about:blank' ||
    lower === 'google.com' ||
    lower === 'www.google.com' ||
    lower === 'https://www.google.com' ||
    lower === 'https://google.com' ||
    lower === 'https://www.google.com/'
  ) {
    return {
      url: 'https://www.google.com',
      route: 'home',
      title: 'Google',
    };
  }

  if (lower === 'fn://bookmarks') {
    return {
      url: 'fn://bookmarks',
      route: 'bookmarks',
      title: 'Penanda Halaman',
    };
  }

  if (lower === 'fn://history') {
    return {
      url: 'fn://history',
      route: 'history',
      title: 'Riwayat Penjelajahan',
    };
  }

  if (lower === 'fn://settings') {
    return {
      url: 'fn://settings',
      route: 'settings',
      title: 'Pengaturan & Optimasi',
    };
  }

  if (lower === 'fn://architecture' || lower === 'fn://prd') {
    return {
      url: 'fn://architecture',
      route: 'architecture',
      title: 'Arsitektur & PRD',
    };
  }

  const looksLikeYtUrl =
    /^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)/i.test(trimmed) ||
    /^(www\.|m\.)?(youtube\.com|youtu\.be)(\/|$)/i.test(trimmed) ||
    lower === 'youtube';

  if (looksLikeYtUrl) {
    const normalizedYtUrl =
      lower === 'youtube'
        ? 'https://www.youtube.com'
        : /^https?:\/\//i.test(trimmed)
          ? trimmed
          : `https://${trimmed}`;
    const videoId = extractYouTubeVideoId(normalizedYtUrl);
    let ytQuery: string | undefined;
    try {
      const u = new URL(normalizedYtUrl);
      ytQuery = u.searchParams.get('search_query') || undefined;
    } catch {
      ytQuery = undefined;
    }

    return {
      url: videoId
        ? `https://www.youtube.com/watch?v=${videoId}`
        : ytQuery
          ? `https://www.youtube.com/results?search_query=${encodeURIComponent(ytQuery)}`
          : 'https://www.youtube.com',
      route: 'youtube',
      title: videoId ? 'YouTube — Video' : ytQuery ? `${ytQuery} — YouTube` : 'YouTube',
      youtubeVideoId: videoId ?? undefined,
      youtubeQuery: ytQuery,
    };
  }

  if (lower.includes('berita-harian.id')) {
    return {
      url: 'https://berita-harian.id/ekonomi-digital',
      route: 'news',
      title: 'Berita Harian — Uji Ad-Blocker',
    };
  }

  if (lower.includes('docs.fn') || lower === 'fn://docs') {
    return {
      url: 'https://docs.fn/laporan-kerja',
      route: 'docs',
      title: 'FN Docs — Laporan Kerja Q4',
    };
  }

  const looksLikeUrl =
    /^https?:\/\//i.test(trimmed) ||
    (/^[^\s]+\.[a-z]{2,}(\/.*)?$/i.test(trimmed) && !trimmed.includes(' '));

  if (looksLikeUrl) {
    const normalizedUrl = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;
    let hostTitle = normalizedUrl.replace(/^https?:\/\//i, '').split('/')[0] || 'Halaman Web';
    try {
      const u = new URL(normalizedUrl);
      hostTitle = u.hostname.replace(/^www\./i, '');
      // Handle google search URLs pasted or clicked
      if (
        (u.hostname === 'www.google.com' || u.hostname === 'google.com') &&
        u.pathname === '/search' &&
        u.searchParams.get('q')
      ) {
        const q = u.searchParams.get('q') || '';
        return {
          url: normalizedUrl,
          route: 'search',
          title: `${q} — Penelusuran Google`,
          searchQuery: q,
        };
      }
      if (u.hostname.includes('duckduckgo.com') && u.searchParams.get('q')) {
        const q = u.searchParams.get('q') || '';
        return {
          url: normalizedUrl,
          route: 'search',
          title: `${q} — DuckDuckGo`,
          searchQuery: q,
        };
      }
    } catch {
      // keep fallback hostTitle
    }
    return {
      url: normalizedUrl,
      route: 'web',
      title: hostTitle,
    };
  }

  const encoded = encodeURIComponent(trimmed);
  const searchUrl =
    searchEngine === 'duckduckgo'
      ? `https://duckduckgo.com/?q=${encoded}`
      : `https://www.google.com/search?q=${encoded}`;

  return {
    url: searchUrl,
    route: 'search',
    title: `${trimmed} — Pencarian`,
    searchQuery: trimmed,
  };
}

export function createTabFromEntry(
  entry: TabNavigationEntry,
  options?: { id?: string; isPinned?: boolean; isSleeping?: boolean; now?: number }
): BrowserTab {
  const now = options?.now ?? Date.now();
  return {
    id: options?.id ?? `tab-${now}-${Math.random().toString(36).slice(2, 7)}`,
    title: entry.title,
    url: entry.url,
    route: entry.route,
    searchQuery: entry.searchQuery,
    youtubeVideoId: entry.youtubeVideoId,
    youtubeQuery: entry.youtubeQuery,
    isPinned: options?.isPinned ?? false,
    isSleeping: options?.isSleeping ?? false,
    lastActiveAt: now,
    historyStack: [entry],
    historyIndex: 0,
  };
}

export function createInitialTabs(now = Date.now()): BrowserTab[] {
  return [
    createTabFromEntry(
      { url: 'https://www.google.com', route: 'home', title: 'Google' },
      { id: 'tab-home', isPinned: false, isSleeping: false, now }
    ),
  ];
}

export function navigateTab(
  tabs: BrowserTab[],
  tabId: string,
  entry: TabNavigationEntry,
  now = Date.now()
): BrowserTab[] {
  return tabs.map((tab) => {
    if (tab.id !== tabId) return tab;
    const sliced = tab.historyStack.slice(0, tab.historyIndex + 1);
    const nextStack = [...sliced, entry];
    return {
      ...tab,
      title: entry.title,
      url: entry.url,
      route: entry.route,
      searchQuery: entry.searchQuery,
      youtubeVideoId: entry.youtubeVideoId,
      youtubeQuery: entry.youtubeQuery,
      isSleeping: false,
      lastActiveAt: now,
      historyStack: nextStack,
      historyIndex: nextStack.length - 1,
    };
  });
}

export function goBackTab(tabs: BrowserTab[], tabId: string, now = Date.now()): BrowserTab[] {
  return tabs.map((tab) => {
    if (tab.id !== tabId || tab.historyIndex <= 0) return tab;
    const nextIndex = tab.historyIndex - 1;
    const entry = tab.historyStack[nextIndex];
    return {
      ...tab,
      title: entry.title,
      url: entry.url,
      route: entry.route,
      searchQuery: entry.searchQuery,
      youtubeVideoId: entry.youtubeVideoId,
      youtubeQuery: entry.youtubeQuery,
      isSleeping: false,
      lastActiveAt: now,
      historyIndex: nextIndex,
    };
  });
}

export function goForwardTab(tabs: BrowserTab[], tabId: string, now = Date.now()): BrowserTab[] {
  return tabs.map((tab) => {
    if (tab.id !== tabId || tab.historyIndex >= tab.historyStack.length - 1) {
      return tab;
    }
    const nextIndex = tab.historyIndex + 1;
    const entry = tab.historyStack[nextIndex];
    return {
      ...tab,
      title: entry.title,
      url: entry.url,
      route: entry.route,
      searchQuery: entry.searchQuery,
      youtubeVideoId: entry.youtubeVideoId,
      youtubeQuery: entry.youtubeQuery,
      isSleeping: false,
      lastActiveAt: now,
      historyIndex: nextIndex,
    };
  });
}

export function closeTab(
  tabs: BrowserTab[],
  tabId: string,
  activeTabId: string,
  now = Date.now()
): { tabs: BrowserTab[]; activeTabId: string; closedTab: BrowserTab | null } {
  const index = tabs.findIndex((t) => t.id === tabId);
  if (index === -1) {
    return { tabs, activeTabId, closedTab: null };
  }

  const closedTab = tabs[index];
  const remaining = tabs.filter((t) => t.id !== tabId);

  if (remaining.length === 0) {
    const fallback = createTabFromEntry(
      { url: 'https://www.google.com', route: 'home', title: 'Google' },
      { now }
    );
    return {
      tabs: [fallback],
      activeTabId: fallback.id,
      closedTab,
    };
  }

  if (activeTabId !== tabId) {
    return { tabs: remaining, activeTabId, closedTab };
  }

  const nextIndex = Math.min(index, remaining.length - 1);
  const nextActive = remaining[nextIndex];
  const wokenTabs = remaining.map((t) =>
    t.id === nextActive.id ? { ...t, isSleeping: false, lastActiveAt: now } : t
  );
  return {
    tabs: wokenTabs,
    activeTabId: nextActive.id,
    closedTab,
  };
}

export function togglePinTab(tabs: BrowserTab[], tabId: string): BrowserTab[] {
  const updated = tabs.map((t) =>
    t.id === tabId ? { ...t, isPinned: !t.isPinned, isSleeping: t.isPinned ? t.isSleeping : false } : t
  );
  // Keep pinned tabs sorted to the left like Chrome
  const pinned = updated.filter((t) => t.isPinned);
  const unpinned = updated.filter((t) => !t.isPinned);
  return [...pinned, ...unpinned];
}

export function duplicateTab(
  tabs: BrowserTab[],
  tabId: string,
  now = Date.now()
): { tabs: BrowserTab[]; newTabId: string } {
  const idx = tabs.findIndex((t) => t.id === tabId);
  if (idx === -1) {
    return { tabs, newTabId: tabId };
  }
  const src = tabs[idx];
  const copy: BrowserTab = {
    ...src,
    id: `tab-${now}-${Math.random().toString(36).slice(2, 7)}`,
    isPinned: false,
    isSleeping: false,
    lastActiveAt: now,
    historyStack: [...src.historyStack],
  };
  const next = [...tabs.slice(0, idx + 1), copy, ...tabs.slice(idx + 1)];
  return { tabs: next, newTabId: copy.id };
}

export function getActiveTabRamMb(
  route: PageRoute,
  settings: BrowserSettings,
  ytState: YouTubeSimState
): number {
  const procFactor = settings.processPerSite ? 1 : 1.24;
  switch (route) {
    case 'home':
      return Math.round(32 * procFactor);
    case 'docs':
      return Math.round(44 * procFactor);
    case 'bookmarks':
    case 'history':
    case 'settings':
    case 'architecture':
      return Math.round(36 * procFactor);
    case 'search':
      return Math.round((settings.adBlockerEnabled ? 46 : 74) * procFactor);
    case 'web':
      return Math.round((settings.adBlockerEnabled ? 72 : 128) * procFactor);
    case 'news':
      return Math.round((settings.adBlockerEnabled ? 68 : 146) * procFactor);
    case 'youtube': {
      let baseYt = 138;
      if (ytState.codec === 'av1_sw' && !settings.blockAv1Codec) {
        baseYt = 216;
      } else if (!settings.hardwareVideoAccel) {
        baseYt = 188;
      } else if (!settings.youtubeLiteMode) {
        baseYt = 168;
      }
      return Math.round(baseYt * procFactor);
    }
    default:
      return 40;
  }
}

export function getYouTubeMetrics(
  settings: BrowserSettings,
  ytState: YouTubeSimState
): { cpuPercent: number; droppedFramesPerSec: number; effectiveCodec: string } {
  const usingAv1Software = ytState.codec === 'av1_sw' && !settings.blockAv1Codec;
  const usingHardware = settings.hardwareVideoAccel && !usingAv1Software;
  const is1080 = ytState.resolution === '1080p60';

  if (usingAv1Software) {
    const cpu = (is1080 ? 86 : 68) + (settings.youtubeLiteMode ? 0 : 8);
    return {
      cpuPercent: Math.min(99, cpu),
      droppedFramesPerSec: is1080 ? 14 : 6,
      effectiveCodec: 'AV1 (Software CPU)',
    };
  }

  if (!usingHardware) {
    const cpu = (is1080 ? 64 : 49) + (settings.youtubeLiteMode ? 0 : 9);
    return {
      cpuPercent: Math.min(95, cpu),
      droppedFramesPerSec: is1080 ? 5 : 2,
      effectiveCodec: ytState.codec === 'vp9_hw' ? 'VP9 (CPU Fallback)' : 'H.264 (CPU Fallback)',
    };
  }

  const baseCpu = ytState.codec === 'vp9_hw' ? (is1080 ? 33 : 24) : is1080 ? 28 : 19;
  const liteDelta = settings.youtubeLiteMode ? 0 : 9;
  const adDelta = settings.adBlockerEnabled ? 0 : 6;
  return {
    cpuPercent: baseCpu + liteDelta + adDelta,
    droppedFramesPerSec: 0,
    effectiveCodec: ytState.codec === 'vp9_hw' ? 'VP9 (DXVA2 Hardware)' : 'H.264 (DXVA2/D3D11 Hardware)',
  };
}

export function computeSystemTelemetry(
  tabs: BrowserTab[],
  settings: BrowserSettings,
  ytState: YouTubeSimState,
  isIncognito: boolean
): TelemetrySummary {
  const baseRuntimeMb = (isIncognito ? 124 : 112) + (settings.processPerSite ? 0 : 28);
  let tabsRamMb = 0;
  let sleepingTabCount = 0;
  let activeTabCount = 0;
  let ramSavedBySleepMb = 0;
  let ramSavedByAdBlockMb = 0;
  let blockedRequestsCount = 0;

  for (const tab of tabs) {
    const activeCost = getActiveTabRamMb(tab.route, settings, ytState);
    if (tab.isSleeping) {
      sleepingTabCount += 1;
      tabsRamMb += 6;
      ramSavedBySleepMb += Math.max(0, activeCost - 6);
    } else {
      activeTabCount += 1;
      tabsRamMb += activeCost;
      if (settings.adBlockerEnabled) {
        if (tab.route === 'news') {
          ramSavedByAdBlockMb += 78;
          blockedRequestsCount += 27;
        } else if (tab.route === 'web') {
          ramSavedByAdBlockMb += 56;
          blockedRequestsCount += 14;
        } else if (tab.route === 'youtube') {
          ramSavedByAdBlockMb += 32;
          blockedRequestsCount += 11;
        } else if (tab.route === 'search') {
          ramSavedByAdBlockMb += 28;
          blockedRequestsCount += 7;
        }
      }
    }
  }

  const totalRamMb = baseRuntimeMb + tabsRamMb;
  const ytMetrics = getYouTubeMetrics(settings, ytState);
  const hasAwakeYt = tabs.some((t) => !t.isSleeping && t.route === 'youtube');
  const hasAwakeNews = tabs.some((t) => !t.isSleeping && t.route === 'news');

  const baseCpu = 4 + Math.max(0, activeTabCount - 1) * 2;
  const newsCpu = hasAwakeNews ? (settings.adBlockerEnabled ? 5 : 21) : 0;
  const ytCpu = hasAwakeYt && ytState.isPlaying ? ytMetrics.cpuPercent : 0;
  const estimatedCpuPercent = Math.min(99, baseCpu + newsCpu + ytCpu);

  return {
    totalRamMb,
    baseRuntimeMb,
    tabsRamMb,
    activeTabCount,
    sleepingTabCount,
    ramSavedBySleepMb,
    ramSavedByAdBlockMb,
    estimatedCpuPercent,
    ytCpuPercent: ytMetrics.cpuPercent,
    ytDroppedFramesPerSec: ytMetrics.droppedFramesPerSec,
    blockedRequestsCount,
    withinIdleTarget: totalRamMb <= 180,
    withinLoadTarget: totalRamMb <= 600,
  };
}

export function boostRam(
  tabs: BrowserTab[],
  activeTabId: string,
  settings: BrowserSettings,
  ytState: YouTubeSimState,
  pipActive: boolean
): { tabs: BrowserTab[]; freedMb: number; hibernatedCount: number } {
  let freedMb = 0;
  let hibernatedCount = 0;

  const updated = tabs.map((tab) => {
    const isProtectedByPip = pipActive && tab.route === 'youtube';
    if (tab.id === activeTabId || tab.isPinned || tab.isSleeping || isProtectedByPip) {
      return tab;
    }
    const tabRam = getActiveTabRamMb(tab.route, settings, ytState);
    freedMb += Math.max(0, tabRam - 6);
    hibernatedCount += 1;
    return { ...tab, isSleeping: true };
  });

  // Plus minor WebView2 working-set trim (~14 MB cache flush)
  const cacheTrimMb = hibernatedCount > 0 ? 14 : 8;
  return {
    tabs: updated,
    freedMb: freedMb + cacheTrimMb,
    hibernatedCount,
  };
}

export function hibernateInactiveTabs(
  tabs: BrowserTab[],
  activeTabId: string,
  nowMs: number,
  timeoutMinutes: number,
  pipActive: boolean
): BrowserTab[] {
  const timeoutMs = timeoutMinutes * 60 * 1000;
  return tabs.map((tab) => {
    const isProtectedByPip = pipActive && tab.route === 'youtube';
    if (tab.id === activeTabId || tab.isPinned || tab.isSleeping || isProtectedByPip) {
      return tab;
    }
    if (nowMs - tab.lastActiveAt >= timeoutMs) {
      return { ...tab, isSleeping: true };
    }
    return tab;
  });
}

export function recordHistory(
  history: HistoryEntry[],
  entry: TabNavigationEntry,
  isIncognito: boolean,
  now = Date.now()
): HistoryEntry[] {
  if (isIncognito) {
    return history;
  }
  const newItem: HistoryEntry = {
    id: `hist-${now}-${Math.random().toString(36).slice(2, 6)}`,
    title: entry.title,
    url: entry.url,
    visitedAt: now,
  };
  return [newItem, ...history].slice(0, 120);
}

export function normalizeBookmarkUrl(url: string): string {
  return url.trim().replace(/\/+$/, '').toLowerCase();
}

export function findBookmarkByUrl(
  bookmarks: BookmarkItem[],
  url: string
): BookmarkItem | undefined {
  const key = normalizeBookmarkUrl(url);
  if (!key) return undefined;
  return bookmarks.find((b) => normalizeBookmarkUrl(b.url) === key);
}

export function upsertBookmarkItem(
  bookmarks: BookmarkItem[],
  input: { id?: string; title: string; url: string; folder?: string },
  now = Date.now()
): BookmarkItem[] {
  const cleanUrl = input.url.trim();
  if (!cleanUrl) return bookmarks;
  const cleanTitle = input.title.trim() || cleanUrl;
  const cleanFolder = input.folder?.trim() || 'Tersimpan';

  if (input.id) {
    const exists = bookmarks.some((b) => b.id === input.id);
    if (exists) {
      return bookmarks.map((b) =>
        b.id === input.id
          ? {
              ...b,
              title: cleanTitle,
              url: cleanUrl,
              folder: input.folder?.trim() || b.folder,
            }
          : b
      );
    }
  }

  const existingByUrl = findBookmarkByUrl(bookmarks, cleanUrl);
  if (existingByUrl) {
    return bookmarks.map((b) =>
      b.id === existingByUrl.id
        ? {
            ...b,
            title: cleanTitle,
            url: cleanUrl,
            folder: input.folder?.trim() || b.folder,
          }
        : b
    );
  }

  const added: BookmarkItem = {
    id: `bm-${now}-${Math.random().toString(36).slice(2, 6)}`,
    title: cleanTitle,
    url: cleanUrl,
    folder: cleanFolder,
    createdAt: now,
  };
  return [added, ...bookmarks];
}

export function updateBookmarkItem(
  bookmarks: BookmarkItem[],
  id: string,
  patch: { title?: string; url?: string; folder?: string }
): BookmarkItem[] {
  return bookmarks.map((b) => {
    if (b.id !== id) return b;
    const nextUrl = patch.url !== undefined ? patch.url.trim() || b.url : b.url;
    const nextTitle =
      patch.title !== undefined ? patch.title.trim() || nextUrl : b.title;
    const nextFolder =
      patch.folder !== undefined ? patch.folder.trim() || b.folder : b.folder;
    return {
      ...b,
      title: nextTitle,
      url: nextUrl,
      folder: nextFolder,
    };
  });
}

export function toggleBookmarkItem(
  bookmarks: BookmarkItem[],
  url: string,
  title: string,
  now = Date.now()
): BookmarkItem[] {
  const existing = findBookmarkByUrl(bookmarks, url);
  if (existing) {
    return bookmarks.filter((b) => b.id !== existing.id);
  }
  return upsertBookmarkItem(bookmarks, { title, url }, now);
}

export function calculateBudgetScenario(params: {
  totalTabs: number;
  sleepingTabs: number;
  includeYouTube: boolean;
  adBlockerEnabled: boolean;
  processPerSite: boolean;
  hardwareVideoAccel: boolean;
}): {
  totalRamMb: number;
  chromeComparisonMb: number;
  savingsPercent: number;
  withinTarget600Mb: boolean;
} {
  const awakeCount = Math.max(1, params.totalTabs - params.sleepingTabs);
  const sleepCount = Math.min(params.totalTabs - 1, Math.max(0, params.sleepingTabs));
  const baseMb = params.processPerSite ? 112 : 168;
  const ytCost = params.includeYouTube
    ? params.hardwareVideoAccel
      ? 138
      : 216
    : 0;
  const regularAwake = Math.max(0, awakeCount - (params.includeYouTube ? 1 : 0));
  const perRegularTab = params.adBlockerEnabled ? 46 : 84;
  const totalRamMb =
    baseMb + ytCost + regularAwake * perRegularTab + sleepCount * 6;

  const chromeComparisonMb =
    240 +
    (params.includeYouTube ? 290 : 0) +
    Math.max(0, params.totalTabs - (params.includeYouTube ? 1 : 0)) * 125;

  const savingsPercent = Math.max(
    0,
    Math.round(((chromeComparisonMb - totalRamMb) / chromeComparisonMb) * 100)
  );

  return {
    totalRamMb,
    chromeComparisonMb,
    savingsPercent,
    withinTarget600Mb: totalRamMb <= 600,
  };
}
