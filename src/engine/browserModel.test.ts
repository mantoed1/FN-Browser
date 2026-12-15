import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SETTINGS,
  INITIAL_BOOKMARKS,
  boostRam,
  calculateBudgetScenario,
  closeTab,
  computeSystemTelemetry,
  createInitialTabs,
  createTabFromEntry,
  extractYouTubeVideoId,
  findBookmarkByUrl,
  hibernateInactiveTabs,
  navigateTab,
  recordHistory,
  resolveOmniboxInput,
  toggleBookmarkItem,
  togglePinTab,
  updateBookmarkItem,
  upsertBookmarkItem,
  type YouTubeSimState,
} from './browserModel';

const defaultYt: YouTubeSimState = {
  isPlaying: true,
  codec: 'h264_hw',
  resolution: '1080p60',
  pipActive: false,
  pipPaused: false,
  currentTimeSec: 42,
  durationSec: 261,
  activeVideoId: 'aqz-KE-bpKQ',
  activeVideoTitle: 'Big Buck Bunny 60fps',
  activeVideoChannel: 'Blender Foundation',
};

function createMultiTabFixture(now = 1_000_000) {
  return [
    createTabFromEntry(
      { url: 'https://www.google.com', route: 'home', title: 'Google' },
      { id: 'tab-home', isPinned: true, isSleeping: false, now }
    ),
    createTabFromEntry(
      {
        url: 'https://youtube.com/watch?v=celeron-test',
        route: 'youtube',
        title: 'YouTube — Uji 1080p 60fps',
      },
      { id: 'tab-yt', isPinned: false, isSleeping: false, now: now - 45_000 }
    ),
    createTabFromEntry(
      {
        url: 'https://berita-harian.id/ekonomi-digital',
        route: 'news',
        title: 'Berita Harian — Uji Ad-Blocker',
      },
      { id: 'tab-news', isPinned: false, isSleeping: false, now: now - 120_000 }
    ),
    createTabFromEntry(
      {
        url: 'https://docs.fn/laporan-kerja',
        route: 'docs',
        title: 'FN Docs — Laporan Kerja Q4',
      },
      { id: 'tab-docs', isPinned: false, isSleeping: true, now: now - 240_000 }
    ),
    createTabFromEntry(
      {
        url: 'fn://architecture',
        route: 'architecture',
        title: 'Arsitektur & PRD',
      },
      { id: 'tab-arch', isPinned: false, isSleeping: false, now: now - 60_000 }
    ),
  ];
}

test('createInitialTabs opens a single clean Google tab under 180 MB RAM', () => {
  const initial = createInitialTabs();
  assert.equal(initial.length, 1);
  assert.equal(initial[0].url, 'https://www.google.com');
  assert.equal(initial[0].title, 'Google');

  const telemetry = computeSystemTelemetry(initial, DEFAULT_SETTINGS, defaultYt, false);
  assert.ok(telemetry.totalRamMb <= 180, `Expected <= 180 MB, got ${telemetry.totalRamMb}`);
  assert.equal(telemetry.withinIdleTarget, true);
});

test('resolveOmniboxInput routes Google, YouTube, public URLs, and search engines accurately', () => {
  assert.equal(resolveOmniboxInput('', 'google').url, 'https://www.google.com');
  assert.equal(resolveOmniboxInput('google.com', 'google').url, 'https://www.google.com');

  const ytHome = resolveOmniboxInput('youtube.com', 'google');
  assert.equal(ytHome.route, 'youtube');
  assert.equal(ytHome.url, 'https://www.youtube.com');

  const ytWatch = resolveOmniboxInput('https://www.youtube.com/watch?v=aqz-KE-bpKQ', 'google');
  assert.equal(ytWatch.route, 'youtube');
  assert.equal(ytWatch.youtubeVideoId, 'aqz-KE-bpKQ');
  assert.equal(extractYouTubeVideoId('https://youtu.be/jfKfPfyJRdk'), 'jfKfPfyJRdk');

  const wiki = resolveOmniboxInput('id.wikipedia.org', 'google');
  assert.equal(wiki.route, 'web');
  assert.equal(wiki.url, 'https://id.wikipedia.org');

  assert.equal(resolveOmniboxInput('berita-harian.id', 'google').route, 'news');
  assert.equal(resolveOmniboxInput('fn://architecture', 'google').route, 'architecture');

  const ddgSearch = resolveOmniboxInput('laptop celeron 4gb', 'duckduckgo');
  assert.equal(ddgSearch.route, 'search');
  assert.ok(ddgSearch.url.startsWith('https://duckduckgo.com/?q='));

  const googleSearch = resolveOmniboxInput('webview2 native aot', 'google');
  assert.ok(googleSearch.url.startsWith('https://www.google.com/search?q='));
});

test('5 tabs + YouTube stays under 600 MB with Celeron optimizations', () => {
  const tabs = createMultiTabFixture();
  const telemetry = computeSystemTelemetry(tabs, DEFAULT_SETTINGS, defaultYt, false);
  assert.ok(telemetry.totalRamMb <= 600, `Expected <= 600 MB, got ${telemetry.totalRamMb}`);
  assert.equal(telemetry.withinLoadTarget, true);
  assert.ok(telemetry.ytCpuPercent < 45, `Expected YouTube CPU < 45%, got ${telemetry.ytCpuPercent}%`);
  assert.equal(telemetry.ytDroppedFramesPerSec, 0);
});

test('AV1 software fallback spikes Celeron CPU and causes dropped frames compared to H.264 HW', () => {
  const tabs = createMultiTabFixture();
  const av1Settings = { ...DEFAULT_SETTINGS, blockAv1Codec: false };
  const av1Yt: YouTubeSimState = { ...defaultYt, codec: 'av1_sw' };

  const hwMetrics = computeSystemTelemetry(tabs, DEFAULT_SETTINGS, defaultYt, false);
  const swMetrics = computeSystemTelemetry(tabs, av1Settings, av1Yt, false);

  assert.ok(swMetrics.ytCpuPercent > hwMetrics.ytCpuPercent + 40);
  assert.ok(swMetrics.ytDroppedFramesPerSec > 0);
});

test('boostRam hibernates eligible background tabs while protecting active, pinned, and PiP tabs', () => {
  const now = 1_000_000;
  const tabs = createMultiTabFixture(now);
  const result = boostRam(tabs, 'tab-news', DEFAULT_SETTINGS, defaultYt, false);

  assert.ok(result.freedMb > 100);
  assert.equal(result.tabs.find((t) => t.id === 'tab-home')?.isSleeping, false);
  assert.equal(result.tabs.find((t) => t.id === 'tab-news')?.isSleeping, false);
  assert.equal(result.tabs.find((t) => t.id === 'tab-yt')?.isSleeping, true);
  assert.equal(result.tabs.find((t) => t.id === 'tab-arch')?.isSleeping, true);

  const pipResult = boostRam(tabs, 'tab-news', DEFAULT_SETTINGS, defaultYt, true);
  assert.equal(pipResult.tabs.find((t) => t.id === 'tab-yt')?.isSleeping, false);
});

test('auto-hibernation respects timeout minutes and pin status', () => {
  const now = 1_000_000;
  const tabs = createMultiTabFixture(now);
  const future = now + 3 * 60 * 1000 + 5000;
  const updated = hibernateInactiveTabs(tabs, 'tab-home', future, 3, false);

  assert.equal(updated.find((t) => t.id === 'tab-yt')?.isSleeping, true);
  assert.equal(updated.find((t) => t.id === 'tab-home')?.isSleeping, false);
});

test('incognito mode prevents recording history while normal mode records it', () => {
  const entry = resolveOmniboxInput('berita-harian.id', 'google');
  const normalHist = recordHistory([], entry, false, 5000);
  assert.equal(normalHist.length, 1);

  const incognitoHist = recordHistory(normalHist, entry, true, 6000);
  assert.equal(incognitoHist.length, 1);
});

test('tab navigation, pinning, closing, and bookmark toggling work deterministically', () => {
  let tabs = createMultiTabFixture(1000);
  tabs = navigateTab(tabs, 'tab-home', resolveOmniboxInput('docs.fn', 'google'), 2000);
  assert.equal(tabs.find((t) => t.id === 'tab-home')?.route, 'docs');

  tabs = togglePinTab(tabs, 'tab-arch');
  assert.equal(tabs.find((t) => t.id === 'tab-arch')?.isPinned, true);

  const closed = closeTab(tabs, 'tab-arch', 'tab-arch', 3000);
  assert.equal(closed.tabs.length, tabs.length - 1);
  assert.notEqual(closed.activeTabId, 'tab-arch');

  const addedBm = toggleBookmarkItem(INITIAL_BOOKMARKS, 'https://contoh.id', 'Contoh');
  assert.equal(addedBm.length, INITIAL_BOOKMARKS.length + 1);
  const removedBm = toggleBookmarkItem(addedBm, 'https://contoh.id/', 'Contoh');
  assert.equal(removedBm.length, INITIAL_BOOKMARKS.length);

  const customSaved = upsertBookmarkItem(
    INITIAL_BOOKMARKS,
    { title: 'Portal Riset Favorit', url: 'https://riset.id', folder: 'Kerja' },
    5000
  );
  const savedItem = findBookmarkByUrl(customSaved, 'https://riset.id/');
  assert.ok(savedItem);
  assert.equal(savedItem.title, 'Portal Riset Favorit');
  assert.equal(savedItem.folder, 'Kerja');

  const renamed = updateBookmarkItem(customSaved, savedItem.id, {
    title: 'Portal Riset Utama',
    url: 'https://riset.id/baru',
  });
  const editedItem = renamed.find((b) => b.id === savedItem.id);
  assert.equal(editedItem?.title, 'Portal Riset Utama');
  assert.equal(editedItem?.url, 'https://riset.id/baru');
});

test('budget scenario calculator reflects sleep and ad-blocker savings accurately', () => {
  const optimized = calculateBudgetScenario({
    totalTabs: 6,
    sleepingTabs: 3,
    includeYouTube: true,
    adBlockerEnabled: true,
    processPerSite: true,
    hardwareVideoAccel: true,
  });
  assert.equal(optimized.withinTarget600Mb, true);
  assert.ok(optimized.savingsPercent > 40);
});
