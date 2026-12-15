use rusqlite::{params, Connection, Result as SqlResult};
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use std::time::{SystemTime, UNIX_EPOCH};

pub const HOME_URL: &str = "https://www.google.com/";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BrowserSettings {
    pub search_engine: String,
    pub auto_sleep_minutes: u32,
    pub ad_blocker_enabled: bool,
    pub hardware_video_accel: bool,
    pub block_av1_codec: bool,
    pub youtube_lite_mode: bool,
    pub show_bookmark_bar: bool,
    pub theme: String,
    pub process_per_site: bool,
    pub renderer_limit: u32,
}

impl Default for BrowserSettings {
    fn default() -> Self {
        Self {
            search_engine: "google".to_string(),
            auto_sleep_minutes: 3,
            ad_blocker_enabled: true,
            hardware_video_accel: true,
            block_av1_codec: true,
            youtube_lite_mode: true,
            show_bookmark_bar: true,
            theme: "light".to_string(),
            process_per_site: true,
            renderer_limit: 2,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BookmarkItem {
    pub id: i64,
    pub title: String,
    pub url: String,
    pub created_at: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HistoryItem {
    pub id: i64,
    pub title: String,
    pub url: String,
    pub visited_at: i64,
}

pub struct Storage {
    conn: Connection,
}

impl Storage {
    pub fn data_dir() -> PathBuf {
        let base = dirs::data_local_dir().unwrap_or_else(|| PathBuf::from("."));
        let dir = base.join("FNBrowser");
        let _ = std::fs::create_dir_all(&dir);
        dir
    }

    pub fn open_default() -> SqlResult<Self> {
        let db_path = Self::data_dir().join("fn_browser.db");
        let conn = Connection::open(db_path)?;
        let storage = Self { conn };
        storage.init_schema()?;
        Ok(storage)
    }

    #[cfg(test)]
    pub fn open_in_memory() -> SqlResult<Self> {
        let conn = Connection::open_in_memory()?;
        let storage = Self { conn };
        storage.init_schema()?;
        Ok(storage)
    }

    fn init_schema(&self) -> SqlResult<()> {
        self.conn.execute_batch(
            "
            PRAGMA journal_mode = WAL;
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS bookmarks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                url TEXT NOT NULL UNIQUE,
                created_at INTEGER NOT NULL
            );
            CREATE TABLE IF NOT EXISTS history (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                url TEXT NOT NULL,
                visited_at INTEGER NOT NULL
            );
            ",
        )?;

        let bookmark_count: i64 =
            self.conn
                .query_row("SELECT COUNT(*) FROM bookmarks", [], |row| row.get(0))?;
        if bookmark_count == 0 {
            let now = unix_now();
            let defaults = [
                ("Google", "https://www.google.com/"),
                ("YouTube", "https://www.youtube.com/"),
                ("Wikipedia", "https://id.wikipedia.org/"),
                ("Detikcom", "https://www.detik.com/"),
            ];
            for (title, url) in defaults {
                let _ = self.conn.execute(
                    "INSERT OR IGNORE INTO bookmarks (title, url, created_at) VALUES (?1, ?2, ?3)",
                    params![title, url, now],
                );
            }
        }
        Ok(())
    }

    pub fn load_settings(&self) -> BrowserSettings {
        let mut settings = BrowserSettings::default();
        if let Ok(json_str) = self.conn.query_row::<String, _, _>(
            "SELECT value FROM settings WHERE key = 'browser_settings'",
            [],
            |row| row.get(0),
        ) {
            if let Ok(parsed) = serde_json::from_str::<BrowserSettings>(&json_str) {
                settings = parsed;
            }
        }
        settings
    }

    pub fn save_settings(&self, settings: &BrowserSettings) {
        if let Ok(json_str) = serde_json::to_string(settings) {
            let _ = self.conn.execute(
                "INSERT INTO settings (key, value) VALUES ('browser_settings', ?1)
                 ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                params![json_str],
            );
        }
    }

    pub fn list_bookmarks(&self) -> Vec<BookmarkItem> {
        let mut items = Vec::new();
        if let Ok(mut stmt) = self
            .conn
            .prepare("SELECT id, title, url, created_at FROM bookmarks ORDER BY id DESC")
        {
            if let Ok(rows) = stmt.query_map([], |row| {
                Ok(BookmarkItem {
                    id: row.get(0)?,
                    title: row.get(1)?,
                    url: row.get(2)?,
                    created_at: row.get(3)?,
                })
            }) {
                for row in rows.flatten() {
                    items.push(row);
                }
            }
        }
        items
    }

    pub fn find_bookmark_by_url(&self, url: &str) -> Option<BookmarkItem> {
        let normalized = normalize_url_key(url);
        if normalized.is_empty() {
            return None;
        }
        self.list_bookmarks()
            .into_iter()
            .find(|b| normalize_url_key(&b.url) == normalized)
    }

    pub fn is_bookmarked(&self, url: &str) -> bool {
        self.find_bookmark_by_url(url).is_some()
    }

    pub fn save_bookmark(&self, id: Option<i64>, title: &str, url: &str) -> Option<BookmarkItem> {
        let trimmed_url = url.trim();
        if trimmed_url.is_empty() {
            return None;
        }
        let clean_title = if title.trim().is_empty() {
            trimmed_url
        } else {
            title.trim()
        };

        if let Some(target_id) = id {
            let normalized = normalize_url_key(trimmed_url);
            if let Some(conflict) = self
                .list_bookmarks()
                .into_iter()
                .find(|b| b.id != target_id && normalize_url_key(&b.url) == normalized)
            {
                let _ = self
                    .conn
                    .execute("DELETE FROM bookmarks WHERE id = ?1", params![conflict.id]);
            }
            let _ = self.conn.execute(
                "UPDATE bookmarks SET title = ?1, url = ?2 WHERE id = ?3",
                params![clean_title, trimmed_url, target_id],
            );
            return self.list_bookmarks().into_iter().find(|b| b.id == target_id);
        }

        if let Some(existing) = self.find_bookmark_by_url(trimmed_url) {
            let _ = self.conn.execute(
                "UPDATE bookmarks SET title = ?1 WHERE id = ?2",
                params![clean_title, existing.id],
            );
            return self
                .list_bookmarks()
                .into_iter()
                .find(|b| b.id == existing.id);
        }

        let _ = self.conn.execute(
            "INSERT INTO bookmarks (title, url, created_at) VALUES (?1, ?2, ?3)",
            params![clean_title, trimmed_url, unix_now()],
        );
        self.find_bookmark_by_url(trimmed_url)
    }

    pub fn toggle_bookmark(&self, title: &str, url: &str) -> bool {
        let trimmed_url = url.trim();
        if trimmed_url.is_empty() {
            return false;
        }
        if self.is_bookmarked(trimmed_url) {
            let normalized = normalize_url_key(trimmed_url);
            let existing = self.list_bookmarks();
            for item in existing {
                if normalize_url_key(&item.url) == normalized {
                    let _ = self
                        .conn
                        .execute("DELETE FROM bookmarks WHERE id = ?1", params![item.id]);
                }
            }
            false
        } else {
            self.save_bookmark(None, title, trimmed_url);
            true
        }
    }

    pub fn delete_bookmark(&self, id: i64) {
        let _ = self
            .conn
            .execute("DELETE FROM bookmarks WHERE id = ?1", params![id]);
    }

    pub fn add_history(&self, title: &str, url: &str) {
        let clean_url = url.trim();
        if clean_url.is_empty() || clean_url.starts_with("about:") || clean_url.starts_with("data:")
        {
            return;
        }
        let clean_title = if title.trim().is_empty() {
            clean_url
        } else {
            title.trim()
        };
        let _ = self.conn.execute(
            "INSERT INTO history (title, url, visited_at) VALUES (?1, ?2, ?3)",
            params![clean_title, clean_url, unix_now()],
        );
    }

    pub fn list_history(&self, limit: usize) -> Vec<HistoryItem> {
        let mut items = Vec::new();
        if let Ok(mut stmt) = self.conn.prepare(
            "SELECT id, title, url, visited_at FROM history ORDER BY visited_at DESC, id DESC LIMIT ?1",
        ) {
            if let Ok(rows) = stmt.query_map(params![limit as i64], |row| {
                Ok(HistoryItem {
                    id: row.get(0)?,
                    title: row.get(1)?,
                    url: row.get(2)?,
                    visited_at: row.get(3)?,
                })
            }) {
                for row in rows.flatten() {
                    items.push(row);
                }
            }
        }
        items
    }

    pub fn delete_history(&self, id: i64) {
        let _ = self
            .conn
            .execute("DELETE FROM history WHERE id = ?1", params![id]);
    }

    pub fn clear_history(&self) {
        let _ = self.conn.execute("DELETE FROM history", []);
    }
}

fn unix_now() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0)
}

fn normalize_url_key(url: &str) -> String {
    url.trim().trim_end_matches('/').to_lowercase()
}

pub fn percent_encode(input: &str) -> String {
    let mut out = String::with_capacity(input.len() * 2);
    for &b in input.as_bytes() {
        match b {
            b'A'..=b'Z' | b'a'..=b'z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => {
                out.push(b as char);
            }
            b' ' => out.push('+'),
            _ => {
                out.push('%');
                out.push(char::from_digit(((b >> 4) & 0xF) as u32, 16).unwrap_or('0').to_ascii_uppercase());
                out.push(char::from_digit((b & 0xF) as u32, 16).unwrap_or('0').to_ascii_uppercase());
            }
        }
    }
    out
}

pub fn resolve_omnibox_input(raw: &str, search_engine: &str) -> String {
    let trimmed = raw.trim();
    if trimmed.is_empty()
        || trimmed.eq_ignore_ascii_case("fn://home")
        || trimmed.eq_ignore_ascii_case("google.com")
    {
        return HOME_URL.to_string();
    }

    let lower = trimmed.to_ascii_lowercase();
    if lower.starts_with("http://") || lower.starts_with("https://") {
        return trimmed.to_string();
    }

    let has_whitespace = trimmed.chars().any(char::is_whitespace);
    let looks_like_domain = !has_whitespace
        && (trimmed.contains('.')
            || lower.starts_with("localhost")
            || lower.starts_with("127.0.0.1"));

    if looks_like_domain {
        if lower.starts_with("localhost") || lower.starts_with("127.0.0.1") {
            return format!("http://{trimmed}");
        }
        return format!("https://{trimmed}");
    }

    let encoded = percent_encode(trimmed);
    if search_engine.eq_ignore_ascii_case("duckduckgo") {
        format!("https://duckduckgo.com/?q={encoded}")
    } else {
        format!("https://www.google.com/search?q={encoded}")
    }
}

pub fn extract_host(url: &str) -> Option<String> {
    let without_scheme = url
        .trim()
        .strip_prefix("https://")
        .or_else(|| url.trim().strip_prefix("http://"))?;
    let host_port = without_scheme.split('/').next()?;
    let host = host_port.split(':').next()?;
    if host.is_empty() {
        None
    } else {
        Some(host.to_ascii_lowercase())
    }
}

const AD_BLOCKED_DOMAINS: &[&str] = &[
    "doubleclick.net",
    "googlesyndication.com",
    "googleadservices.com",
    "google-analytics.com",
    "googletagmanager.com",
    "adservice.google.com",
    "pagead2.googlesyndication.com",
    "ads.youtube.com",
    "taboola.com",
    "outbrain.com",
    "criteo.com",
    "scorecardresearch.com",
    "amazon-adsystem.com",
    "adnxs.com",
    "pubmatic.com",
    "rubiconproject.com",
    "quantserve.com",
    "mgid.com",
    "zedo.com",
    "popads.net",
];

pub fn is_blocked_ad_url(url: &str) -> bool {
    let Some(host) = extract_host(url) else {
        return false;
    };

    AD_BLOCKED_DOMAINS
        .iter()
        .any(|blocked| host == *blocked || host.ends_with(&format!(".{blocked}")))
}

pub fn derive_tab_title(url: &str) -> String {
    if url.trim_end_matches('/') == "https://www.google.com" {
        return "Google".to_string();
    }
    if let Some(host) = extract_host(url) {
        return host.strip_prefix("www.").unwrap_or(&host).to_string();
    }
    "Tab Baru".to_string()
}

pub fn build_optimization_init_script(
    ad_blocker_enabled: bool,
    block_av1_codec: bool,
    youtube_lite_mode: bool,
) -> String {
    let av1_js = if block_av1_codec {
        r#"
        try {
          if (navigator.mediaCapabilities && navigator.mediaCapabilities.decodingInfo) {
            const origDecodingInfo = navigator.mediaCapabilities.decodingInfo.bind(navigator.mediaCapabilities);
            navigator.mediaCapabilities.decodingInfo = async (cfg) => {
              const ct = (cfg && cfg.video && cfg.video.contentType) ? cfg.video.contentType.toLowerCase() : '';
              if (ct.includes('av01') || ct.includes('av1')) {
                return { supported: false, smooth: false, powerEfficient: false };
              }
              return origDecodingInfo(cfg);
            };
          }
          const origCanPlayType = HTMLMediaElement.prototype.canPlayType;
          HTMLMediaElement.prototype.canPlayType = function(type) {
            if (typeof type === 'string' && (type.toLowerCase().includes('av01') || type.toLowerCase().includes('av1'))) {
              return '';
            }
            return origCanPlayType.call(this, type);
          };
        } catch (_) {}
        "#
    } else {
        ""
    };

    let adblock_js = if ad_blocker_enabled {
        r#"
        try {
          const adHosts = [
            'doubleclick.net', 'googlesyndication.com', 'googleadservices.com',
            'google-analytics.com', 'googletagmanager.com', 'adservice.google.com',
            'taboola.com', 'outbrain.com', 'criteo.com', 'scorecardresearch.com',
            'amazon-adsystem.com', 'adnxs.com', 'popads.net', 'mgid.com'
          ];
          const isAdUrl = (raw) => {
            try {
              const u = new URL(raw, location.href);
              return adHosts.some(h => u.hostname === h || u.hostname.endsWith('.' + h));
            } catch (_) { return false; }
          };
          const origFetch = window.fetch;
          if (origFetch) {
            window.fetch = function(input, init) {
              const url = typeof input === 'string' ? input : (input && input.url) || '';
              if (url && isAdUrl(url)) {
                return Promise.resolve(new Response('', { status: 204 }));
              }
              return origFetch.apply(this, arguments);
            };
          }
          const origOpen = XMLHttpRequest.prototype.open;
          XMLHttpRequest.prototype.open = function(method, url) {
            if (typeof url === 'string' && isAdUrl(url)) {
              this.__fnBlocked = true;
            }
            return origOpen.apply(this, arguments);
          };
          const origSend = XMLHttpRequest.prototype.send;
          XMLHttpRequest.prototype.send = function() {
            if (this.__fnBlocked) return;
            return origSend.apply(this, arguments);
          };
        } catch (_) {}
        "#
    } else {
        ""
    };

    let yt_lite_js = if youtube_lite_mode {
        r#"
        try {
          if (location.hostname.includes('youtube.com')) {
            const style = document.createElement('style');
            style.textContent = `
              #cinematics, ytd-merch-shelf-renderer, #chat, ytd-live-chat-frame,
              ytd-banner-promo-renderer, .ytd-ad-slot-renderer { display: none !important; }
            `;
            (document.head || document.documentElement).appendChild(style);
          }
        } catch (_) {}
        "#
    } else {
        ""
    };

    format!("(() => {{\n{av1_js}\n{adblock_js}\n{yt_lite_js}\n}})();")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn resolves_blank_or_home_to_google() {
        assert_eq!(resolve_omnibox_input("", "google"), "https://www.google.com/");
        assert_eq!(
            resolve_omnibox_input("fn://home", "google"),
            "https://www.google.com/"
        );
    }

    #[test]
    fn resolves_domains_and_search_queries() {
        assert_eq!(
            resolve_omnibox_input("youtube.com", "google"),
            "https://youtube.com"
        );
        assert_eq!(
            resolve_omnibox_input("https://id.wikipedia.org", "google"),
            "https://id.wikipedia.org"
        );
        assert_eq!(
            resolve_omnibox_input("laptop celeron 4gb", "google"),
            "https://www.google.com/search?q=laptop+celeron+4gb"
        );
        assert_eq!(
            resolve_omnibox_input("laptop celeron", "duckduckgo"),
            "https://duckduckgo.com/?q=laptop+celeron"
        );
    }

    #[test]
    fn blocks_known_ad_hosts_but_allows_google_and_youtube() {
        assert!(is_blocked_ad_url("https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"));
        assert!(is_blocked_ad_url("https://securepubads.g.doubleclick.net/tag/js/gpt.js"));
        assert!(!is_blocked_ad_url("https://www.google.com/search?q=rust"));
        assert!(!is_blocked_ad_url("https://www.youtube.com/watch?v=aqz-KE-bpKQ"));
    }

    #[test]
    fn sqlite_persists_settings_bookmarks_and_history() {
        let storage = Storage::open_in_memory().expect("open sqlite in memory");

        let mut s = storage.load_settings();
        assert_eq!(s.auto_sleep_minutes, 3);
        s.auto_sleep_minutes = 1;
        s.theme = "dark".to_string();
        storage.save_settings(&s);

        let loaded = storage.load_settings();
        assert_eq!(loaded.auto_sleep_minutes, 1);
        assert_eq!(loaded.theme, "dark");

        assert!(storage.is_bookmarked("https://www.google.com/"));
        let added = storage.toggle_bookmark("Rust Lang", "https://www.rust-lang.org/");
        assert!(added);
        assert!(storage.is_bookmarked("https://www.rust-lang.org"));

        let removed = storage.toggle_bookmark("Rust Lang", "https://www.rust-lang.org/");
        assert!(!removed);
        assert!(!storage.is_bookmarked("https://www.rust-lang.org/"));

        storage.add_history("YouTube", "https://www.youtube.com/");
        let hist = storage.list_history(20);
        assert_eq!(hist.len(), 1);
        assert_eq!(hist[0].title, "YouTube");

        storage.clear_history();
        assert!(storage.list_history(20).is_empty());
    }

    #[test]
    fn bookmarks_can_be_saved_with_custom_name_and_edited() {
        let storage = Storage::open_in_memory().expect("open sqlite in memory");
        let saved = storage
            .save_bookmark(None, "Dokumentasi Rust Favorit", "https://doc.rust-lang.org/")
            .expect("bookmark saved");
        assert_eq!(saved.title, "Dokumentasi Rust Favorit");
        assert_eq!(saved.url, "https://doc.rust-lang.org/");

        let updated = storage
            .save_bookmark(
                Some(saved.id),
                "Panduan Rust Cepat",
                "https://doc.rust-lang.org/book/",
            )
            .expect("bookmark updated");
        assert_eq!(updated.id, saved.id);
        assert_eq!(updated.title, "Panduan Rust Cepat");
        assert_eq!(updated.url, "https://doc.rust-lang.org/book/");
    }
}
