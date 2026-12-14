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
  hibernateInactiveTabs,
  navigateTab,
  recordHistory,
  resolveOmniboxInput,
  toggleBookmarkItem,
  togglePinTab,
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
};

test('resolveOmniboxInput routes internal URLs, test sites, and search engines accurately', () => {
  assert.equal(resolveOmniboxInput('', 'google').route, 'home');
  assert.equal(resolveOmniboxInput('youtube.com/watch?v=123', 'google').route, 'youtube');
  assert.equal(resolveOmniboxInput('berita-harian.id', 'google').route, 'news');
  assert.equal(resolveOmniboxInput('fn://architecture', 'google').route, 'architecture');

  const ddgSearch = resolveOmniboxInput('laptop celeron 4gb', 'duckduckgo');
  assert.equal(ddgSearch.route, 'search');
  assert.ok(ddgSearch.url.startsWith('https://duckduckgo.com/?q='));

  const googleSearch = resolveOmniboxInput('webview2 native aot', 'google');
  assert.ok(googleSearch.url.startsWith('https://google.com/search?q='));
});

test('idle single-tab RAM stays under 180 MB PRD ceiling', () => {
  const singleTab = [
    createTabFromEntry({ url: 'fn://home', route: 'home', title: 'Beranda FN' }),
  ];
  const telemetry = computeSystemTelemetry(singleTab, DEFAULT_SETTINGS, defaultYt, false);
  assert.ok(telemetry.totalRamMb <= 180, `Expected <= 180 MB, got ${telemetry.totalRamMb}`);
  assert.equal(telemetry.withinIdleTarget, true);
});

test('5 tabs + YouTube stays under 600 MB with Celeron optimizations', () => {
  const tabs = createInitialTabs();
  const telemetry = computeSystemTelemetry(tabs, DEFAULT_SETTINGS, defaultYt, false);
  assert.ok(telemetry.totalRamMb <= 600, `Expected <= 600 MB, got ${telemetry.totalRamMb}`);
  assert.equal(telemetry.withinLoadTarget, true);
  assert.ok(telemetry.ytCpuPercent < 45, `Expected YouTube CPU < 45%, got ${telemetry.ytCpuPercent}%`);
  assert.equal(telemetry.ytDroppedFramesPerSec, 0);
});

test('AV1 software fallback spikes Celeron CPU and causes dropped frames compared to H.264 HW', () => {
  const tabs = createInitialTabs();
  const av1Settings = { ...DEFAULT_SETTINGS, blockAv1Codec: false };
  const av1Yt: YouTubeSimState = { ...defaultYt, codec: 'av1_sw' };

  const hwMetrics = computeSystemTelemetry(tabs, DEFAULT_SETTINGS, defaultYt, false);
  const swMetrics = computeSystemTelemetry(tabs, av1Settings, av1Yt, false);

  assert.ok(swMetrics.ytCpuPercent > hwMetrics.ytCpuPercent + 40);
  assert.ok(swMetrics.ytDroppedFramesPerSec > 0);
});

test('boostRam hibernates eligible background tabs while protecting active, pinned, and PiP tabs', () => {
  const now = 1_000_000;
  const tabs = createInitialTabs(now);
  const result = boostRam(tabs, 'tab-news', DEFAULT_SETTINGS, defaultYt, false);

  assert.ok(result.freedMb > 100);
  // tab-home is pinned -> must stay awake
  assert.equal(result.tabs.find((t) => t.id === 'tab-home')?.isSleeping, false);
  // tab-news is active -> must stay awake
  assert.equal(result.tabs.find((t) => t.id === 'tab-news')?.isSleeping, false);
  // tab-yt & tab-arch -> hibernated
  assert.equal(result.tabs.find((t) => t.id === 'tab-yt')?.isSleeping, true);
  assert.equal(result.tabs.find((t) => t.id === 'tab-arch')?.isSleeping, true);

  // With PiP active, YouTube tab must NOT be hibernated
  const pipResult = boostRam(tabs, 'tab-news', DEFAULT_SETTINGS, defaultYt, true);
  assert.equal(pipResult.tabs.find((t) => t.id === 'tab-yt')?.isSleeping, false);
});

test('auto-hibernation respects timeout minutes and pin status', () => {
  const now = 1_000_000;
  const tabs = createInitialTabs(now);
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
  let tabs = createInitialTabs(1000);
  tabs = navigateTab(tabs, 'tab-home', resolveOmniboxInput('docs.fn', 'google'), 2000);
  assert.equal(tabs.find((t) => t.id === 'tab-home')?.route, 'docs');

  tabs = togglePinTab(tabs, 'tab-arch');
  assert.equal(tabs.find((t) => t.id === 'tab-arch')?.isPinned, true);

  const closed = closeTab(tabs, 'tab-arch', 'tab-arch', 3000);
  assert.equal(closed.tabs.length, tabs.length - 1);
  assert.notEqual(closed.activeTabId, 'tab-arch');

  const addedBm = toggleBookmarkItem(INITIAL_BOOKMARKS, 'https://contoh.id', 'Contoh');
  assert.equal(addedBm.length, INITIAL_BOOKMARKS.length + 1);
  const removedBm = toggleBookmarkItem(addedBm, 'https://contoh.id', 'Contoh');
  assert.equal(removedBm.length, INITIAL_BOOKMARKS.length);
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
