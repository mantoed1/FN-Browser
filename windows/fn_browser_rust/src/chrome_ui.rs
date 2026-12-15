use serde::Serialize;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct UiTabDto {
    pub id: u64,
    pub title: String,
    pub url: String,
    pub is_sleeping: bool,
    pub is_pinned: bool,
    pub is_incognito: bool,
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ChromeShellState {
    pub tabs: Vec<UiTabDto>,
    pub active_tab_id: u64,
    pub active_title: String,
    pub active_url: String,
    pub is_bookmarked: bool,
    pub active_bookmark: Option<crate::storage::BookmarkItem>,
    pub is_incognito: bool,
    pub theme: String,
    pub search_engine: String,
    pub ad_blocker_enabled: bool,
    pub show_bookmark_bar: bool,
    pub blocked_count: u64,
    pub ram_mb: u64,
    pub boost_label: Option<String>,
    pub bookmarks: Vec<crate::storage::BookmarkItem>,
    pub active_downloads_count: usize,
    pub downloads_count: usize,
}

pub fn render_chrome_shell_html() -> String {
    r##"<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<style>
  :root {
    --strip-bg: #d3e3fd;
    --toolbar-bg: #ffffff;
    --tab-hover: rgba(255, 255, 255, 0.55);
    --tab-text: #1f1f1f;
    --tab-muted: #444746;
    --divider: rgba(0, 0, 0, 0.14);
    --omnibox-bg: #edf2fa;
    --omnibox-focus: #ffffff;
    --border-subtle: #e1e3e1;
    --hover-circle: rgba(60, 64, 67, 0.08);
    --accent: #0b57d0;
    --pill-bg: #f1f3f4;
    --pill-text: #3c4043;
    --green-bg: #e6f4ea;
    --green-text: #137333;
    --green-border: #a8dab5;
  }

  body.dark {
    --strip-bg: #202124;
    --toolbar-bg: #35363a;
    --tab-hover: rgba(255, 255, 255, 0.08);
    --tab-text: #e8eaed;
    --tab-muted: #9aa0a6;
    --divider: rgba(255, 255, 255, 0.16);
    --omnibox-bg: #202124;
    --omnibox-focus: #292a2d;
    --border-subtle: #202124;
    --hover-circle: rgba(232, 234, 237, 0.1);
    --accent: #8ab4f8;
    --pill-bg: #292a2d;
    --pill-text: #e8eaed;
    --green-bg: #132a1d;
    --green-text: #81c995;
    --green-border: #254f34;
  }

  body.incognito {
    --strip-bg: #17171a;
    --toolbar-bg: #28292e;
    --tab-hover: rgba(255, 255, 255, 0.08);
    --tab-text: #e8eaed;
    --tab-muted: #9aa0a6;
    --divider: rgba(255, 255, 255, 0.16);
    --omnibox-bg: #1b1c20;
    --omnibox-focus: #202126;
    --border-subtle: #1c1d22;
    --hover-circle: rgba(232, 234, 237, 0.1);
    --accent: #fdd663;
    --pill-bg: #1f2025;
    --pill-text: #e8eaed;
  }

  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: 100%;
    height: 100%;
    overflow: hidden;
    font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
    background: var(--strip-bg);
    color: var(--tab-text);
    user-select: none;
  }

  .tab-strip {
    height: 38px;
    display: flex;
    align-items: flex-end;
    gap: 4px;
    padding: 5px 10px 0 8px;
    background: var(--strip-bg);
  }

  .tab-search-btn {
    width: 28px;
    height: 28px;
    margin-bottom: 4px;
    border: none;
    border-radius: 999px;
    background: transparent;
    color: var(--tab-muted);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
  }
  .tab-search-btn:hover { background: var(--hover-circle); color: var(--tab-text); }

  .tabs-scroll {
    display: flex;
    align-items: flex-end;
    flex: 0 1 auto;
    min-width: 0;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .tabs-scroll::-webkit-scrollbar { display: none; }

  .strip-spacer {
    flex: 1;
    min-width: 12px;
  }

  .chrome-tab {
    position: relative;
    height: 33px;
    width: 210px;
    min-width: 110px;
    max-width: 220px;
    flex: 0 1 auto;
    display: flex;
    align-items: center;
    padding: 0 6px 0 12px;
    border-radius: 10px 10px 0 0;
    color: var(--tab-muted);
    cursor: pointer;
    font-size: 12px;
    transition: background 120ms ease;
  }
  .chrome-tab.pinned { min-width: 90px; max-width: 140px; flex: 0 0 auto; }
  .chrome-tab:not(.active):hover { background: var(--tab-hover); color: var(--tab-text); }
  .chrome-tab.active {
    background: var(--toolbar-bg);
    color: var(--tab-text);
    font-weight: 500;
  }
  .chrome-tab:not(.active)::after {
    content: "";
    position: absolute;
    right: 0;
    top: 8px;
    bottom: 8px;
    width: 1px;
    background: var(--divider);
  }
  .chrome-tab.active::after { display: none; }

  .tab-label {
    flex: 1;
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    margin: 0 6px;
  }
  .tab-label.sleeping { opacity: 0.65; font-style: italic; }

  .tab-sleep-tag {
    font-size: 10px;
    font-family: Consolas, monospace;
    color: #b45309;
    margin-right: 4px;
    flex-shrink: 0;
  }
  body.dark .tab-sleep-tag, body.incognito .tab-sleep-tag { color: #fbbf24; }

  .tab-close {
    width: 18px;
    height: 18px;
    border: none;
    border-radius: 999px;
    background: transparent;
    color: var(--tab-muted);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    font-size: 13px;
    line-height: 1;
    flex-shrink: 0;
  }
  .tab-close:hover { background: var(--hover-circle); color: #d93025; }

  .new-tab-btn {
    width: 28px;
    height: 28px;
    margin-left: 4px;
    margin-bottom: 3px;
    border: none;
    border-radius: 999px;
    background: transparent;
    color: var(--tab-text);
    font-size: 18px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    flex-shrink: 0;
  }
  .new-tab-btn:hover { background: var(--hover-circle); }

  .brand-pill {
    font-size: 11px;
    font-weight: 600;
    color: var(--tab-muted);
    padding: 0 6px 6px 8px;
    white-space: nowrap;
    flex-shrink: 0;
  }

  .toolbar {
    height: 38px;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 0 10px;
    background: var(--toolbar-bg);
    border-bottom: 1px solid var(--border-subtle);
  }

  .nav-group { display: flex; align-items: center; gap: 2px; flex-shrink: 0; }
  .icon-btn {
    width: 28px;
    height: 28px;
    border: none;
    border-radius: 999px;
    background: transparent;
    color: var(--tab-text);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    font-size: 14px;
    flex-shrink: 0;
  }
  .icon-btn:hover { background: var(--hover-circle); }
  .dl-btn {
    height: 28px;
    min-width: 28px;
    padding: 0 6px;
    border: none;
    border-radius: 999px;
    background: transparent;
    color: var(--tab-text);
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 4px;
    cursor: pointer;
    font-size: 12px;
    font-weight: 600;
    flex-shrink: 0;
  }
  .dl-btn:hover { background: var(--hover-circle); }
  .dl-badge {
    font-family: Consolas, monospace;
    font-size: 11px;
    color: var(--accent);
  }

  .omnibox {
    flex: 1;
    min-width: 180px;
    height: 28px;
    border-radius: 999px;
    background: var(--omnibox-bg);
    border: 2px solid transparent;
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 0 6px 0 10px;
  }
  .omnibox:focus-within {
    background: var(--omnibox-focus);
    border-color: var(--accent);
  }
  .omnibox input {
    flex: 1;
    min-width: 0;
    border: none;
    outline: none;
    background: transparent;
    color: var(--tab-text);
    font-size: 13px;
    font-family: inherit;
  }

  .engine-btn {
    height: 20px;
    padding: 0 8px;
    border-radius: 999px;
    border: 1px solid var(--divider);
    background: var(--toolbar-bg);
    color: var(--tab-muted);
    font-size: 11px;
    font-weight: 500;
    cursor: pointer;
    flex-shrink: 0;
  }
  .engine-btn:hover { border-color: var(--accent); color: var(--tab-text); }

  .action-btn {
    height: 26px;
    padding: 0 10px;
    border-radius: 999px;
    border: 1px solid var(--divider);
    background: var(--pill-bg);
    color: var(--pill-text);
    font-size: 11.5px;
    font-weight: 600;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    cursor: pointer;
    white-space: nowrap;
    flex-shrink: 0;
  }
  .action-btn.primary {
    border-color: #0b57d0;
    background: #0b57d0;
    color: #ffffff;
  }
  .action-btn.primary:hover { background: #0842a0; }
  .action-btn.shield-on {
    border-color: var(--green-border);
    background: var(--green-bg);
    color: var(--green-text);
  }
  .ram-badge {
    height: 26px;
    padding: 0 9px;
    border-radius: 999px;
    border: 1px solid var(--green-border);
    background: var(--green-bg);
    color: var(--green-text);
    font-family: Consolas, monospace;
    font-size: 11.5px;
    font-weight: 700;
    display: inline-flex;
    align-items: center;
    white-space: nowrap;
    flex-shrink: 0;
    font-variant-numeric: tabular-nums;
  }

  .bookmark-bar {
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 0 10px;
    background: var(--toolbar-bg);
    border-bottom: 1px solid var(--border-subtle);
  }
  .bookmark-bar.hidden { display: none; }
  .bookmark-list {
    display: flex;
    align-items: center;
    gap: 4px;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .bookmark-chip {
    height: 24px;
    padding: 0 9px;
    border: none;
    border-radius: 999px;
    background: transparent;
    color: var(--tab-muted);
    font-size: 12px;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    cursor: pointer;
    white-space: nowrap;
  }
  .bookmark-chip:hover { background: var(--hover-circle); color: var(--tab-text); }
</style>
</head>
<body>
  <div class="tab-strip">
    <button class="tab-search-btn" id="btnTabSearch" title="Cari tab terbuka" aria-label="Cari tab">▾</button>
    <div class="tabs-scroll" id="tabsScroll"></div>
    <button class="new-tab-btn" id="btnNewTab" title="Tab Baru (Ctrl+T)" aria-label="Tab baru">+</button>
    <div class="strip-spacer"></div>
    <span class="brand-pill" id="brandPill">FN Browser · Rust</span>
  </div>

  <div class="toolbar">
    <div class="nav-group">
      <button class="icon-btn" id="btnBack" title="Kembali" aria-label="Kembali">←</button>
      <button class="icon-btn" id="btnForward" title="Maju" aria-label="Maju">→</button>
      <button class="icon-btn" id="btnReload" title="Muat Ulang" aria-label="Muat Ulang">↻</button>
      <button class="icon-btn" id="btnHome" title="Beranda Google" aria-label="Beranda">⌂</button>
    </div>

    <form class="omnibox" id="omniboxForm">
      <span style="font-size:12px;opacity:.7">🔒</span>
      <input id="omniboxInput" type="text" placeholder="Telusuri di Google atau ketik alamat situs (youtube.com)" aria-label="Bilah alamat" />
      <button type="button" class="engine-btn" id="btnEngine">Google</button>
      <button type="button" class="icon-btn" id="btnBookmark" title="Simpan Penanda" style="width:24px;height:24px">☆</button>
    </form>

    <button class="action-btn primary" id="btnBoost">⚡ Boost RAM</button>
    <button class="action-btn shield-on" id="btnAdBlock">🛡 Blokir: 0</button>
    <button class="dl-btn" id="btnDownloads" title="Unduhan (Ctrl+J)" aria-label="Buka manajer unduhan">
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
        <polyline points="7 10 12 15 17 10"></polyline>
        <line x1="12" y1="15" x2="12" y2="3"></line>
      </svg>
      <span class="dl-badge" id="dlBadge" style="display:none"></span>
    </button>
    <button class="icon-btn" id="btnIncognito" title="Tab Penyamaran Baru">🕶</button>
    <button class="icon-btn" id="btnTheme" title="Ubah Tema Terang / Gelap">☾</button>
    <div class="ram-badge" id="ramBadge">RAM: 148 MB</div>
    <button class="icon-btn" id="btnMenu" title="Menu Chrome & Pengaturan">⋮</button>
  </div>

  <div class="bookmark-bar" id="bookmarkBar">
    <div class="bookmark-list" id="bookmarkList"></div>
    <div class="bookmark-list" style="flex-shrink:0">
      <button class="bookmark-chip" id="btnOpenBookmarks">★ Penanda</button>
      <button class="bookmark-chip" id="btnOpenDownloads">⬇ Unduhan</button>
      <button class="bookmark-chip" id="btnOpenHistory">🕘 Riwayat</button>
      <button class="bookmark-chip" id="btnOpenSettings">⚙ Pengaturan</button>
    </div>
  </div>

<script>
  const send = (payload) => window.ipc.postMessage(JSON.stringify(payload));

  const tabsScroll = document.getElementById('tabsScroll');
  const omniboxInput = document.getElementById('omniboxInput');
  const btnEngine = document.getElementById('btnEngine');
  const btnBookmark = document.getElementById('btnBookmark');
  const btnBoost = document.getElementById('btnBoost');
  const btnAdBlock = document.getElementById('btnAdBlock');
  const dlBadge = document.getElementById('dlBadge');
  const btnTheme = document.getElementById('btnTheme');
  const ramBadge = document.getElementById('ramBadge');
  const bookmarkBar = document.getElementById('bookmarkBar');
  const bookmarkList = document.getElementById('bookmarkList');
  const brandPill = document.getElementById('brandPill');

  document.getElementById('btnNewTab').onclick = () => send({ type: 'newTab', incognito: false });
  document.getElementById('btnTabSearch').onclick = () => send({ type: 'openOverlay', panel: 'tabs' });
  document.getElementById('btnBack').onclick = () => send({ type: 'back' });
  document.getElementById('btnForward').onclick = () => send({ type: 'forward' });
  document.getElementById('btnReload').onclick = () => send({ type: 'reload' });
  document.getElementById('btnHome').onclick = () => send({ type: 'home' });
  document.getElementById('btnEngine').onclick = () => send({ type: 'toggleSearchEngine' });
  document.getElementById('btnBookmark').onclick = () => send({ type: 'openOverlay', panel: 'bookmark-editor' });
  document.getElementById('btnBoost').onclick = () => send({ type: 'boostRam' });
  document.getElementById('btnAdBlock').onclick = () => send({ type: 'toggleAdBlocker' });
  document.getElementById('btnDownloads').onclick = () => send({ type: 'openOverlay', panel: 'downloads' });
  document.getElementById('btnIncognito').onclick = () => send({ type: 'newTab', incognito: true });
  document.getElementById('btnTheme').onclick = () => send({ type: 'toggleTheme' });
  document.getElementById('btnMenu').onclick = () => send({ type: 'openOverlay', panel: 'menu' });
  document.getElementById('btnOpenBookmarks').onclick = () => send({ type: 'openOverlay', panel: 'bookmarks' });
  document.getElementById('btnOpenDownloads').onclick = () => send({ type: 'openOverlay', panel: 'downloads' });
  document.getElementById('btnOpenHistory').onclick = () => send({ type: 'openOverlay', panel: 'history' });
  document.getElementById('btnOpenSettings').onclick = () => send({ type: 'openOverlay', panel: 'settings' });

  omniboxInput.addEventListener('focus', () => omniboxInput.select());
  document.getElementById('omniboxForm').addEventListener('submit', (e) => {
    e.preventDefault();
    send({ type: 'navigate', input: omniboxInput.value });
    omniboxInput.blur();
  });

  window.__fnRenderState = (state) => {
    document.body.classList.toggle('dark', state.theme === 'dark');
    document.body.classList.toggle('incognito', Boolean(state.isIncognito));

    if (document.activeElement !== omniboxInput) {
      omniboxInput.value = state.activeUrl || '';
    }

    btnEngine.textContent = state.searchEngine === 'duckduckgo' ? 'DuckDuckGo' : 'Google';
    btnBookmark.textContent = state.isBookmarked ? '★' : '☆';
    btnBookmark.title = state.isBookmarked ? 'Edit Penanda' : 'Simpan Penanda (Ubah Nama)';
    btnBookmark.style.color = state.isBookmarked ? '#eab308' : '';
    btnBoost.textContent = state.boostLabel ? state.boostLabel : '⚡ Boost RAM';

    btnAdBlock.className = state.adBlockerEnabled ? 'action-btn shield-on' : 'action-btn';
    btnAdBlock.textContent = state.adBlockerEnabled
      ? `🛡 Blokir: ${state.blockedCount}`
      : '🛡 Iklan Off';

    if (state.activeDownloadsCount > 0) {
      dlBadge.style.display = 'inline';
      dlBadge.textContent = String(state.activeDownloadsCount);
    } else {
      dlBadge.style.display = 'none';
      dlBadge.textContent = '';
    }

    btnTheme.textContent = state.theme === 'dark' ? '☀' : '☾';
    ramBadge.textContent = `RAM: ${state.ramMb} MB`;
    brandPill.textContent = state.isIncognito ? 'FN Browser · Penyamaran' : 'FN Browser · Rust';

    bookmarkBar.classList.toggle('hidden', !state.showBookmarkBar);

    tabsScroll.innerHTML = '';
    for (const tab of state.tabs) {
      const el = document.createElement('div');
      el.className = 'chrome-tab' + (tab.id === state.activeTabId ? ' active' : '') + (tab.isPinned ? ' pinned' : '');
      el.onclick = () => send({ type: 'selectTab', tabId: tab.id });

      const icon = document.createElement('span');
      icon.textContent = tab.isSleeping ? '☾' : (tab.isIncognito ? '🕶' : '🌐');
      icon.style.fontSize = '12px';

      const title = document.createElement('span');
      title.className = 'tab-label' + (tab.isSleeping ? ' sleeping' : '');
      title.textContent = tab.title || 'Tab';

      el.appendChild(icon);
      el.appendChild(title);

      if (tab.isSleeping) {
        const sleep = document.createElement('span');
        sleep.className = 'tab-sleep-tag';
        sleep.textContent = '6MB';
        el.appendChild(sleep);
      }

      const closeBtn = document.createElement('button');
      closeBtn.className = 'tab-close';
      closeBtn.textContent = '×';
      closeBtn.title = 'Tutup Tab';
      closeBtn.onclick = (ev) => {
        ev.stopPropagation();
        send({ type: 'closeTab', tabId: tab.id });
      };
      el.appendChild(closeBtn);
      tabsScroll.appendChild(el);
    }

    bookmarkList.innerHTML = '';
    for (const bm of state.bookmarks) {
      const chip = document.createElement('button');
      chip.className = 'bookmark-chip';
      chip.textContent = '🌐 ' + bm.title;
      chip.title = bm.url;
      chip.onclick = () => send({ type: 'navigate', input: bm.url });
      bookmarkList.appendChild(chip);
    }
  };
</script>
</body>
</html>"##.to_string()
}

pub fn render_overlay_panel_html(
    panel: &str,
    state: &ChromeShellState,
    settings: &crate::storage::BrowserSettings,
    history: &[crate::storage::HistoryItem],
    downloads: &[crate::storage::DownloadItem],
) -> String {
    let dark_class = if state.theme == "dark" || state.is_incognito {
        "dark"
    } else {
        ""
    };
    let tabs_json = serde_json::to_string(&state.tabs).unwrap_or_else(|_| "[]".into());
    let bookmarks_json = serde_json::to_string(&state.bookmarks).unwrap_or_else(|_| "[]".into());
    let history_json = serde_json::to_string(history).unwrap_or_else(|_| "[]".into());
    let downloads_json = serde_json::to_string(downloads).unwrap_or_else(|_| "[]".into());
    let settings_json = serde_json::to_string(settings).unwrap_or_else(|_| "{}".into());
    let active_url_json = serde_json::to_string(&state.active_url).unwrap_or_else(|_| "\"\"".into());
    let active_title_json = serde_json::to_string(&state.active_title).unwrap_or_else(|_| "\"\"".into());
    let active_bookmark_json = serde_json::to_string(&state.active_bookmark).unwrap_or_else(|_| "null".into());

    format!(
        r##"<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8" />
<style>
  :root {{
    --bg: #f8f9fa;
    --card: #ffffff;
    --text: #1f1f1f;
    --muted: #5f6368;
    --border: #dadce0;
    --accent: #0b57d0;
    --hover: #f1f3f4;
  }}
  body.dark {{
    --bg: #1e1f22;
    --card: #292a2d;
    --text: #e8eaed;
    --muted: #9aa0a6;
    --border: #3c4043;
    --accent: #8ab4f8;
    --hover: #35363a;
  }}
  * {{ box-sizing: border-box; margin: 0; padding: 0; }}
  body {{
    font-family: "Segoe UI", system-ui, sans-serif;
    background: var(--bg);
    color: var(--text);
    padding: 24px;
  }}
  .wrap {{ max-width: 760px; margin: 0 auto; }}
  .head {{
    display: flex; align-items: center; justify-content: space-between;
    margin-bottom: 18px; padding-bottom: 12px; border-bottom: 1px solid var(--border);
  }}
  h1 {{ font-size: 18px; font-weight: 600; }}
  .btn {{
    padding: 7px 14px; border-radius: 999px; border: 1px solid var(--border);
    background: var(--card); color: var(--text); font-size: 12.5px; font-weight: 600; cursor: pointer;
  }}
  .btn:hover {{ background: var(--hover); }}
  .btn.primary {{ background: #0b57d0; border-color: #0b57d0; color: #fff; }}
  .card {{
    background: var(--card); border: 1px solid var(--border); border-radius: 12px; overflow: hidden;
  }}
  .row {{
    display: flex; align-items: center; justify-content: space-between; gap: 12px;
    padding: 12px 16px; border-bottom: 1px solid var(--border);
  }}
  .row:last-child {{ border-bottom: none; }}
  .row-btn {{
    width: 100%; border: none; background: transparent; color: var(--text);
    text-align: left; padding: 12px 16px; border-bottom: 1px solid var(--border);
    display: flex; align-items: center; justify-content: space-between; cursor: pointer; font-size: 13px;
  }}
  .row-btn:hover {{ background: var(--hover); }}
  .row-btn:last-child {{ border-bottom: none; }}
  .sub {{ font-size: 12px; color: var(--muted); }}
  select {{
    padding: 6px 10px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--bg); color: var(--text); font-size: 12.5px;
  }}
  .input {{
    width: 100%; padding: 8px 11px; border-radius: 8px; border: 1px solid var(--border);
    background: var(--bg); color: var(--text); font-size: 13px; font-family: inherit;
  }}
  .input:focus {{ outline: none; border-color: var(--accent); }}
  .field-label {{ display: block; font-size: 11.5px; font-weight: 600; color: var(--muted); margin-bottom: 5px; }}
  .field-group {{ margin-bottom: 12px; }}
  .btn.danger {{ border-color: #f5c2c7; color: #c5221f; }}
  .nav-tabs {{ display: flex; gap: 8px; margin-bottom: 16px; flex-wrap: wrap; }}
</style>
</head>
<body class="{dark_class}">
  <div class="wrap">
    <div class="head">
      <h1 id="panelTitle">Menu FN Browser</h1>
      <button class="btn primary" onclick="send({{type:'closeOverlay'}})">✕ Kembali ke Halaman</button>
    </div>

    <div class="nav-tabs">
      <button class="btn" onclick="send({{type:'openOverlay', panel:'menu'}})">Menu Chrome</button>
      <button class="btn" onclick="send({{type:'openOverlay', panel:'tabs'}})">Daftar Tab</button>
      <button class="btn" onclick="send({{type:'openOverlay', panel:'bookmarks'}})">Penanda</button>
      <button class="btn" onclick="send({{type:'openOverlay', panel:'downloads'}})">Unduhan</button>
      <button class="btn" onclick="send({{type:'openOverlay', panel:'history'}})">Riwayat</button>
      <button class="btn" onclick="send({{type:'openOverlay', panel:'settings'}})">Pengaturan Celeron</button>
    </div>

    <div id="content" class="card"></div>
  </div>

<script>
  const send = (p) => window.ipc.postMessage(JSON.stringify(p));
  const PANEL = {panel_json};
  const TABS = {tabs_json};
  const BOOKMARKS = {bookmarks_json};
  const HISTORY = {history_json};
  const DOWNLOADS = {downloads_json};
  const SETTINGS = {settings_json};
  const ACTIVE_URL = {active_url_json};
  const ACTIVE_TITLE = {active_title_json};
  const ACTIVE_BOOKMARK = {active_bookmark_json};
  const content = document.getElementById('content');
  const title = document.getElementById('panelTitle');

  const escapeHtml = (v) => String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

  if (PANEL === 'bookmark-editor') {{
    title.textContent = ACTIVE_BOOKMARK ? 'Edit Penanda Tersimpan' : 'Simpan Penanda — Ubah Nama';
    const wrap = document.createElement('div');
    wrap.style.padding = '18px';
    wrap.innerHTML = `
      <div class="field-group">
        <label class="field-label" for="bmNameInput">Nama Penanda</label>
        <input class="input" id="bmNameInput" type="text" placeholder="Masukkan nama penanda" />
      </div>
      <div class="field-group">
        <label class="field-label" for="bmUrlInput">Alamat URL</label>
        <input class="input" id="bmUrlInput" type="text" placeholder="https://..." style="font-family:Consolas,monospace" />
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:14px">
        <div id="bmDeleteSlot"></div>
        <div style="display:flex;gap:8px">
          <button class="btn" id="bmCancelBtn">Batal</button>
          <button class="btn primary" id="bmSaveBtn">${{ACTIVE_BOOKMARK ? 'Simpan Perubahan' : 'Simpan Penanda'}}</button>
        </div>
      </div>
    `;
    content.appendChild(wrap);

    const nameInput = document.getElementById('bmNameInput');
    const urlInput = document.getElementById('bmUrlInput');
    nameInput.value = ACTIVE_BOOKMARK ? ACTIVE_BOOKMARK.title : (ACTIVE_TITLE || ACTIVE_URL);
    urlInput.value = ACTIVE_BOOKMARK ? ACTIVE_BOOKMARK.url : ACTIVE_URL;
    setTimeout(() => {{ nameInput.focus(); nameInput.select(); }}, 20);

    const commitSave = () => {{
      const u = urlInput.value.trim() || ACTIVE_URL;
      const t = nameInput.value.trim() || u;
      send({{
        type: 'saveBookmark',
        id: ACTIVE_BOOKMARK ? ACTIVE_BOOKMARK.id : null,
        title: t,
        url: u,
        closeAfter: true
      }});
    }};

    nameInput.addEventListener('keydown', (e) => {{ if (e.key === 'Enter') commitSave(); }});
    urlInput.addEventListener('keydown', (e) => {{ if (e.key === 'Enter') commitSave(); }});
    document.getElementById('bmSaveBtn').onclick = commitSave;
    document.getElementById('bmCancelBtn').onclick = () => send({{type:'closeOverlay'}});

    if (ACTIVE_BOOKMARK) {{
      const delBtn = document.createElement('button');
      delBtn.className = 'btn danger';
      delBtn.textContent = 'Hapus Penanda';
      delBtn.onclick = () => send({{type:'deleteBookmark', id: ACTIVE_BOOKMARK.id, closeAfter: true}});
      document.getElementById('bmDeleteSlot').appendChild(delBtn);
    }}
  }} else if (PANEL === 'menu') {{
    title.textContent = 'Menu Chrome · FN Browser (Rust Engine)';
    const items = [
      ['Tab Baru (Google)', 'Ctrl+T', () => send({{type:'newTab', incognito:false}})],
      ['Jendela / Tab Penyamaran Baru', 'Ctrl+Shift+N', () => send({{type:'newTab', incognito:true}})],
      ['Unduhan', '⬇', () => send({{type:'openOverlay', panel:'downloads'}})],
      ['Penanda Tersimpan', '★', () => send({{type:'openOverlay', panel:'bookmarks'}})],
      ['Riwayat Penjelajahan', '🕘', () => send({{type:'openOverlay', panel:'history'}})],
      ['Boost RAM & Tidurkan Tab Latar', '⚡', () => {{ send({{type:'boostRam'}}); send({{type:'closeOverlay'}}); }}],
      ['Pengaturan Celeron 4GB & Codec H.264', '⚙', () => send({{type:'openOverlay', panel:'settings'}})],
    ];
    for (const [label, hint, fn] of items) {{
      const b = document.createElement('button');
      b.className = 'row-btn';
      b.innerHTML = `<span>${{escapeHtml(label)}}</span><span class="sub">${{escapeHtml(hint)}}</span>`;
      b.onclick = fn;
      content.appendChild(b);
    }}
  }} else if (PANEL === 'tabs') {{
    title.textContent = `Tab Terbuka (${{TABS.length}})`;
    for (const t of TABS) {{
      const b = document.createElement('button');
      b.className = 'row-btn';
      b.innerHTML = `<div><strong>${{escapeHtml(t.title)}}</strong><div class="sub">${{escapeHtml(t.url)}}</div></div><span class="sub">${{t.isSleeping ? 'Tidur (6 MB)' : 'Aktif'}}</span>`;
      b.onclick = () => send({{type:'selectTab', tabId:t.id}});
      content.appendChild(b);
    }}
  }} else if (PANEL === 'bookmarks') {{
    title.textContent = `Penanda Tersimpan (${{BOOKMARKS.length}})`;
    const addBar = document.createElement('div');
    addBar.className = 'row';
    addBar.style.flexWrap = 'wrap';
    addBar.innerHTML = `
      <input class="input" id="newBmTitle" type="text" placeholder="Nama penanda baru" style="flex:1;min-width:160px" />
      <input class="input" id="newBmUrl" type="text" placeholder="https://..." style="flex:1;min-width:180px;font-family:Consolas,monospace" />
      <button class="btn primary" id="newBmAddBtn">+ Simpan Penanda</button>
    `;
    content.appendChild(addBar);
    document.getElementById('newBmAddBtn').onclick = () => {{
      const u = document.getElementById('newBmUrl').value.trim();
      const t = document.getElementById('newBmTitle').value.trim();
      if (!u) return;
      send({{type:'saveBookmark', id: null, title: t || u, url: u, closeAfter: false}});
    }};

    if (BOOKMARKS.length === 0) {{
      const empty = document.createElement('div');
      empty.className = 'row';
      empty.innerHTML = '<span class="sub">Belum ada penanda tersimpan.</span>';
      content.appendChild(empty);
    }} else {{
      for (const bm of BOOKMARKS) {{
        const r = document.createElement('div');
        r.className = 'row';

        const renderReadMode = () => {{
          r.innerHTML = '';
          r.style.flexDirection = 'row';
          r.style.alignItems = 'center';
          const info = document.createElement('div');
          info.style.cssText = 'min-width:0;flex:1;cursor:pointer';
          info.innerHTML = `<strong>${{escapeHtml(bm.title)}}</strong><div class="sub">${{escapeHtml(bm.url)}}</div>`;
          info.onclick = () => send({{type:'navigate', input: bm.url}});

          const actions = document.createElement('div');
          actions.style.cssText = 'display:flex;gap:6px;flex-shrink:0';

          const editBtn = document.createElement('button');
          editBtn.className = 'btn';
          editBtn.textContent = 'Edit';
          editBtn.onclick = () => renderEditMode();

          const delBtn = document.createElement('button');
          delBtn.className = 'btn danger';
          delBtn.textContent = 'Hapus';
          delBtn.onclick = () => send({{type:'deleteBookmark', id: bm.id, closeAfter: false}});

          actions.appendChild(editBtn);
          actions.appendChild(delBtn);
          r.appendChild(info);
          r.appendChild(actions);
        }};

        const renderEditMode = () => {{
          r.innerHTML = '';
          r.style.flexDirection = 'column';
          r.style.alignItems = 'stretch';
          const fields = document.createElement('div');
          fields.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;width:100%';

          const tIn = document.createElement('input');
          tIn.className = 'input';
          tIn.style.cssText = 'flex:1;min-width:160px';
          tIn.value = bm.title;
          tIn.placeholder = 'Nama penanda';

          const uIn = document.createElement('input');
          uIn.className = 'input';
          uIn.style.cssText = 'flex:1;min-width:180px;font-family:Consolas,monospace';
          uIn.value = bm.url;
          uIn.placeholder = 'https://...';

          fields.appendChild(tIn);
          fields.appendChild(uIn);

          const btns = document.createElement('div');
          btns.style.cssText = 'display:flex;justify-content:flex-end;gap:8px;margin-top:8px';

          const cancelBtn = document.createElement('button');
          cancelBtn.className = 'btn';
          cancelBtn.textContent = 'Batal';
          cancelBtn.onclick = () => renderReadMode();

          const saveBtn = document.createElement('button');
          saveBtn.className = 'btn primary';
          saveBtn.textContent = 'Simpan';
          saveBtn.onclick = () => {{
            const nu = uIn.value.trim() || bm.url;
            const nt = tIn.value.trim() || nu;
            send({{type:'saveBookmark', id: bm.id, title: nt, url: nu, closeAfter: false}});
          }};

          btns.appendChild(cancelBtn);
          btns.appendChild(saveBtn);
          r.appendChild(fields);
          r.appendChild(btns);
          setTimeout(() => {{ tIn.focus(); tIn.select(); }}, 15);
        }};

        renderReadMode();
        content.appendChild(r);
      }}
    }}
  }} else if (PANEL === 'downloads') {{
    title.textContent = `Unduhan (${{DOWNLOADS.length}})`;
    const bar = document.createElement('div');
    bar.className = 'row';
    bar.innerHTML = '<span class="sub">File disimpan ke folder Downloads Windows dan dicatat di SQLite</span>';
    const actionsTop = document.createElement('div');
    actionsTop.style.cssText = 'display:flex;gap:8px;flex-shrink:0';

    const openDirBtn = document.createElement('button');
    openDirBtn.className = 'btn';
    openDirBtn.textContent = 'Buka Folder Downloads';
    openDirBtn.onclick = () => send({{type:'openDownloadFolder', path: ''}});

    const clearBtn = document.createElement('button');
    clearBtn.className = 'btn';
    clearBtn.textContent = 'Bersihkan Daftar';
    clearBtn.onclick = () => send({{type:'clearDownloads'}});

    actionsTop.appendChild(openDirBtn);
    actionsTop.appendChild(clearBtn);
    bar.appendChild(actionsTop);
    content.appendChild(bar);

    if (DOWNLOADS.length === 0) {{
      const empty = document.createElement('div');
      empty.className = 'row';
      empty.innerHTML = '<span class="sub">Belum ada unduhan. Unduh file dari situs mana pun untuk melihat progres dan riwayatnya di sini.</span>';
      content.appendChild(empty);
    }} else {{
      for (const dl of DOWNLOADS) {{
        const r = document.createElement('div');
        r.className = 'row';
        const statusLabel = dl.status === 'completed'
          ? 'Selesai'
          : (dl.status === 'failed' ? 'Gagal / Dibatalkan' : 'Mengunduh...');

        const info = document.createElement('div');
        info.style.cssText = 'min-width:0;flex:1';
        info.innerHTML = `<strong>${{escapeHtml(dl.fileName)}}</strong> · <span class="sub">${{escapeHtml(statusLabel)}}</span><div class="sub" style="word-break:break-all">${{escapeHtml(dl.path || dl.url)}}</div>`;

        const btns = document.createElement('div');
        btns.style.cssText = 'display:flex;gap:6px;flex-shrink:0';

        if (dl.status === 'completed' && dl.path) {{
          const openBtn = document.createElement('button');
          openBtn.className = 'btn primary';
          openBtn.textContent = 'Buka File';
          openBtn.onclick = () => send({{type:'openDownloadFile', path: dl.path}});
          btns.appendChild(openBtn);
        }}

        const folderBtn = document.createElement('button');
        folderBtn.className = 'btn';
        folderBtn.textContent = 'Tampilkan Folder';
        folderBtn.onclick = () => send({{type:'openDownloadFolder', path: dl.path || ''}});
        btns.appendChild(folderBtn);

        r.appendChild(info);
        r.appendChild(btns);
        content.appendChild(r);
      }}
    }}
  }} else if (PANEL === 'history') {{
    title.textContent = `Riwayat Penjelajahan (${{HISTORY.length}})`;
    const bar = document.createElement('div');
    bar.className = 'row';
    bar.innerHTML = '<span class="sub">Disimpan lokal di SQLite (%LOCALAPPDATA%\\FNBrowser)</span>';
    const clear = document.createElement('button');
    clear.className = 'btn';
    clear.textContent = 'Bersihkan Semua';
    clear.onclick = () => send({{type:'clearHistory'}});
    bar.appendChild(clear);
    content.appendChild(bar);
    for (const h of HISTORY) {{
      const r = document.createElement('div');
      r.className = 'row';
      const info = document.createElement('div');
      info.style.cssText = 'min-width:0;flex:1;cursor:pointer';
      info.innerHTML = `<strong>${{escapeHtml(h.title)}}</strong><div class="sub">${{escapeHtml(h.url)}}</div>`;
      info.onclick = () => send({{type:'navigate', input: h.url}});
      const del = document.createElement('button');
      del.className = 'btn';
      del.textContent = 'Hapus';
      del.onclick = () => send({{type:'deleteHistory', id:h.id}});
      r.appendChild(info);
      r.appendChild(del);
      content.appendChild(r);
    }}
  }} else if (PANEL === 'settings') {{
    title.textContent = 'Pengaturan & Optimasi Intel Celeron 4GB RAM';
    const addSwitch = (label, desc, key) => {{
      const r = document.createElement('div');
      r.className = 'row';
      r.innerHTML = `<div><strong>${{label}}</strong><div class="sub">${{desc}}</div></div>`;
      const b = document.createElement('button');
      b.className = SETTINGS[key] ? 'btn primary' : 'btn';
      b.textContent = SETTINGS[key] ? 'Aktif' : 'Nonaktif';
      b.onclick = () => send({{type:'updateSettings', patch:{{[key]: !SETTINGS[key]}}}});
      r.appendChild(b);
      content.appendChild(r);
    }};

    const sleepRow = document.createElement('div');
    sleepRow.className = 'row';
    sleepRow.innerHTML = '<div><strong>Batas Tidur Tab Otomatis</strong><div class="sub">Membekukan tab tidak aktif via WebView2 TrySuspend</div></div>';
    const sel = document.createElement('select');
    for (const mins of [1, 3, 5, 10]) {{
      const opt = document.createElement('option');
      opt.value = mins;
      opt.textContent = `${{mins}} menit`;
      if (SETTINGS.autoSleepMinutes === mins) opt.selected = true;
      sel.appendChild(opt);
    }}
    sel.onchange = () => send({{type:'updateSettings', patch:{{autoSleepMinutes: Number(sel.value)}}}});
    sleepRow.appendChild(sel);
    content.appendChild(sleepRow);

    addSwitch('Pemblokir Iklan & Tracker Ringan (YouTube & Web)', 'Memblokir domain iklan & iklan YouTube sebelum dimuat', 'adBlockerEnabled');
    addSwitch('Blokir Codec AV1 (Paksa H.264/VP9 GPU)', 'Mencegah lag YouTube pada CPU Celeron lama', 'blockAv1Codec');
    addSwitch('YouTube Lite Mode', 'Menyembunyikan live chat otomatis & ambient mode', 'youtubeLiteMode');
    addSwitch('Tampilkan Bilah Penanda', 'Akses cepat situs di bawah Omnibox', 'showBookmarkBar');
    addSwitch('Mode Proses Bersama (--process-per-site)', 'Berlaku saat restart aplikasi untuk menekan RAM', 'processPerSite');
  }}
</script>
</body>
</html>"##,
        dark_class = dark_class,
        panel_json = serde_json::to_string(panel).unwrap_or_else(|_| "\"menu\"".into()),
        tabs_json = tabs_json,
        bookmarks_json = bookmarks_json,
        history_json = history_json,
        downloads_json = downloads_json,
        settings_json = settings_json,
        active_url_json = active_url_json,
        active_title_json = active_title_json,
        active_bookmark_json = active_bookmark_json
    )
}
