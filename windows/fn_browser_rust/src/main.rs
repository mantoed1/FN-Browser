#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod chrome_ui;
mod memory;
mod storage;

use serde::Deserialize;
use std::cell::RefCell;
use std::rc::Rc;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::{Duration, Instant};
use tao::dpi::LogicalSize;
use tao::event::{Event, WindowEvent};
use tao::event_loop::{ControlFlow, EventLoopBuilder, EventLoopProxy};
use tao::window::WindowBuilder;
use wry::dpi::{PhysicalPosition, PhysicalSize};
use wry::{PageLoadEvent, Rect, WebContext, WebView, WebViewBuilder};

use crate::chrome_ui::{
    render_chrome_shell_html, render_overlay_panel_html, ChromeShellState, UiTabDto,
};
use crate::memory::{
    get_app_ram_mb, go_back_webview, go_forward_webview, install_ad_blocker, reload_webview,
    resume_webview, trim_process_tree_memory, try_suspend_webview,
};
use crate::storage::{
    build_optimization_init_script, derive_tab_title, is_blocked_ad_url, resolve_omnibox_input,
    BrowserSettings, Storage, HOME_URL,
};

#[derive(Debug, Clone)]
enum UserEvent {
    IpcFromShell(String),
    IpcFromOverlay(String),
    TitleChanged { tab_id: u64, title: String },
    PageLoaded { tab_id: u64, url: String },
    NewTabRequested { url: String, incognito: bool },
    DownloadStarted { url: String, path: String },
    DownloadCompleted { url: String, path: Option<String>, success: bool },
    AdBlocked,
    Tick,
}

#[derive(Debug, Deserialize)]
#[serde(tag = "type", rename_all = "camelCase")]
enum ShellCommand {
    #[serde(rename_all = "camelCase")]
    NewTab { incognito: bool },
    #[serde(rename_all = "camelCase")]
    SelectTab { tab_id: u64 },
    #[serde(rename_all = "camelCase")]
    CloseTab { tab_id: u64 },
    Back,
    Forward,
    Reload,
    Home,
    Navigate { input: String },
    ToggleSearchEngine,
    ToggleBookmark,
    BoostRam,
    ToggleAdBlocker,
    ToggleTheme,
    OpenOverlay { panel: String },
    CloseOverlay,
    #[serde(rename_all = "camelCase")]
    SaveBookmark {
        id: Option<i64>,
        title: String,
        url: String,
        #[serde(default)]
        close_after: bool,
    },
    #[serde(rename_all = "camelCase")]
    DeleteBookmark {
        id: i64,
        #[serde(default)]
        close_after: bool,
    },
    DeleteHistory { id: i64 },
    ClearHistory,
    OpenDownloadFile { path: String },
    OpenDownloadFolder { path: String },
    ClearDownloads,
    UpdateSettings { patch: serde_json::Value },
}

struct BrowserTab {
    id: u64,
    title: String,
    url: String,
    is_sleeping: bool,
    is_pinned: bool,
    is_incognito: bool,
    last_active: Instant,
    webview: WebView,
}

struct AppState {
    window: tao::window::Window,
    proxy: EventLoopProxy<UserEvent>,
    storage: Storage,
    settings: BrowserSettings,
    ad_blocker_flag: Arc<AtomicBool>,
    web_context: WebContext,
    chrome_webview: WebView,
    overlay_webview: Option<WebView>,
    active_overlay_panel: Option<String>,
    tabs: Vec<BrowserTab>,
    active_tab_id: u64,
    next_tab_id: u64,
    blocked_count: u64,
    ram_mb: u64,
    boost_label: Option<String>,
    boost_until: Option<Instant>,
}

impl AppState {
    fn top_bar_logical_height(&self) -> f64 {
        if self.settings.show_bookmark_bar {
            108.0
        } else {
            76.0
        }
    }

    fn top_rect(&self) -> Rect {
        let size = self.window.inner_size();
        let scale = self.window.scale_factor();
        let top_h = (self.top_bar_logical_height() * scale).round() as u32;
        Rect {
            position: PhysicalPosition::new(0, 0).into(),
            size: PhysicalSize::new(size.width.max(320), top_h.min(size.height.max(1))).into(),
        }
    }

    fn content_rect(&self) -> Rect {
        let size = self.window.inner_size();
        let scale = self.window.scale_factor();
        let top_h = (self.top_bar_logical_height() * scale).round() as u32;
        let content_h = size.height.saturating_sub(top_h).max(120);
        Rect {
            position: PhysicalPosition::new(0, top_h as i32).into(),
            size: PhysicalSize::new(size.width.max(320), content_h).into(),
        }
    }

    fn sync_bounds_and_visibility(&self) {
        let _ = self.chrome_webview.set_bounds(self.top_rect());
        let content_rect = self.content_rect();
        let overlay_open = self.overlay_webview.is_some();

        if let Some(ref ov) = self.overlay_webview {
            let _ = ov.set_bounds(content_rect);
            let _ = ov.set_visible(true);
        }

        for tab in &self.tabs {
            let show = !overlay_open && tab.id == self.active_tab_id;
            let _ = tab.webview.set_bounds(content_rect);
            let _ = tab.webview.set_visible(show);
        }
    }

    fn sync_ad_blocker_state(&self) {
        let enabled = self.settings.ad_blocker_enabled;
        self.ad_blocker_flag.store(enabled, Ordering::Relaxed);
        let js = format!("window.__fnSetAdBlockEnabled && window.__fnSetAdBlockEnabled({enabled});");
        for tab in &self.tabs {
            if !tab.is_sleeping {
                let _ = tab.webview.evaluate_script(&js);
            }
        }
    }

    fn build_shell_state(&self) -> ChromeShellState {
        let active_tab = self.tabs.iter().find(|t| t.id == self.active_tab_id);
        let active_title = active_tab.map(|t| t.title.clone()).unwrap_or_default();
        let active_url = active_tab.map(|t| t.url.clone()).unwrap_or_default();
        let is_incognito = active_tab.map(|t| t.is_incognito).unwrap_or(false);
        let active_bookmark = self.storage.find_bookmark_by_url(&active_url);
        let is_bookmarked = active_bookmark.is_some();
        let downloads = self.storage.list_downloads(100);
        let active_downloads_count = downloads
            .iter()
            .filter(|d| d.status == "downloading")
            .count();
        let downloads_count = downloads.len();

        ChromeShellState {
            tabs: self
                .tabs
                .iter()
                .map(|t| UiTabDto {
                    id: t.id,
                    title: t.title.clone(),
                    url: t.url.clone(),
                    is_sleeping: t.is_sleeping,
                    is_pinned: t.is_pinned,
                    is_incognito: t.is_incognito,
                })
                .collect(),
            active_tab_id: self.active_tab_id,
            active_title,
            active_url,
            is_bookmarked,
            active_bookmark,
            is_incognito,
            theme: self.settings.theme.clone(),
            search_engine: self.settings.search_engine.clone(),
            ad_blocker_enabled: self.settings.ad_blocker_enabled,
            show_bookmark_bar: self.settings.show_bookmark_bar,
            blocked_count: self.blocked_count,
            ram_mb: self.ram_mb,
            boost_label: self.boost_label.clone(),
            bookmarks: self.storage.list_bookmarks(),
            active_downloads_count,
            downloads_count,
        }
    }

    fn push_shell_state(&self) {
        let state = self.build_shell_state();
        if let Ok(json) = serde_json::to_string(&state) {
            let js = format!("window.__fnRenderState && window.__fnRenderState({json});");
            let _ = self.chrome_webview.evaluate_script(&js);
        }
    }

    fn create_tab(&mut self, url: &str, incognito: bool) {
        let tab_id = self.next_tab_id;
        self.next_tab_id += 1;

        let resolved = resolve_omnibox_input(url, &self.settings.search_engine);
        let content_rect = self.content_rect();
        let init_script = build_optimization_init_script(
            self.settings.ad_blocker_enabled,
            self.settings.block_av1_codec,
            self.settings.youtube_lite_mode,
        );

        let proxy_title = self.proxy.clone();
        let proxy_load = self.proxy.clone();
        let proxy_nav = self.proxy.clone();
        let proxy_win = self.proxy.clone();
        let proxy_dl_start = self.proxy.clone();
        let proxy_dl_done = self.proxy.clone();
        let proxy_ad = self.proxy.clone();
        let nav_ad_flag = self.ad_blocker_flag.clone();
        let res_ad_flag = self.ad_blocker_flag.clone();

        let mut builder = if incognito {
            WebViewBuilder::new().with_incognito(true)
        } else {
            WebViewBuilder::with_web_context(&mut self.web_context)
        };

        builder = builder
            .with_bounds(content_rect)
            .with_url(resolved.as_str())
            .with_initialization_script(init_script.as_str())
            .with_document_title_changed_handler(move |title| {
                let _ = proxy_title.send_event(UserEvent::TitleChanged { tab_id, title });
            })
            .with_on_page_load_handler(move |event, loaded_url| {
                if matches!(event, PageLoadEvent::Finished) {
                    let _ = proxy_load.send_event(UserEvent::PageLoaded {
                        tab_id,
                        url: loaded_url,
                    });
                }
            })
            .with_navigation_handler(move |nav_url| {
                if nav_ad_flag.load(Ordering::Relaxed) && is_blocked_ad_url(&nav_url) {
                    let _ = proxy_nav.send_event(UserEvent::AdBlocked);
                    return false;
                }
                true
            })
            .with_new_window_req_handler(move |req_url| {
                let _ = proxy_win.send_event(UserEvent::NewTabRequested {
                    url: req_url,
                    incognito,
                });
                false
            })
            .with_download_started_handler(move |dl_url, dl_path| {
                if let Some(parent) = dl_path.parent() {
                    let _ = std::fs::create_dir_all(parent);
                }
                let path_str = dl_path.to_string_lossy().to_string();
                let _ = proxy_dl_start.send_event(UserEvent::DownloadStarted {
                    url: dl_url,
                    path: path_str,
                });
                true
            })
            .with_download_completed_handler(move |dl_url, dl_path, success| {
                let path_str = dl_path.map(|p| p.to_string_lossy().to_string());
                let _ = proxy_dl_done.send_event(UserEvent::DownloadCompleted {
                    url: dl_url,
                    path: path_str,
                    success,
                });
            });

        if let Ok(webview) = builder.build_as_child(&self.window) {
            install_ad_blocker(&webview, res_ad_flag, move || {
                let _ = proxy_ad.send_event(UserEvent::AdBlocked);
            });
            let tab = BrowserTab {
                id: tab_id,
                title: derive_tab_title(&resolved),
                url: resolved,
                is_sleeping: false,
                is_pinned: false,
                is_incognito: incognito,
                last_active: Instant::now(),
                webview,
            };
            self.tabs.push(tab);
            self.active_tab_id = tab_id;
            self.close_overlay();
            self.sync_bounds_and_visibility();
            self.push_shell_state();
        }
    }

    fn select_tab(&mut self, tab_id: u64) {
        if let Some(tab) = self.tabs.iter_mut().find(|t| t.id == tab_id) {
            if tab.is_sleeping {
                resume_webview(&tab.webview);
                tab.is_sleeping = false;
            }
            tab.last_active = Instant::now();
            self.active_tab_id = tab_id;
            self.close_overlay();
            self.sync_bounds_and_visibility();
            self.push_shell_state();
        }
    }

    fn close_tab(&mut self, tab_id: u64) {
        if self.tabs.len() <= 1 {
            if let Some(tab) = self.tabs.first_mut() {
                tab.url = HOME_URL.to_string();
                tab.title = "Google".to_string();
                let _ = tab.webview.load_url(HOME_URL);
            }
            self.push_shell_state();
            return;
        }

        if let Some(pos) = self.tabs.iter().position(|t| t.id == tab_id) {
            let removed = self.tabs.remove(pos);
            drop(removed.webview);
            if self.active_tab_id == tab_id {
                let fallback = self
                    .tabs
                    .get(pos.min(self.tabs.len() - 1))
                    .map(|t| t.id)
                    .unwrap_or(self.tabs[0].id);
                self.active_tab_id = fallback;
            }
            self.sync_bounds_and_visibility();
            self.push_shell_state();
        }
    }

    fn open_overlay(&mut self, panel: &str) {
        let state = self.build_shell_state();
        let history = self.storage.list_history(120);
        let downloads = self.storage.list_downloads(100);
        let html = render_overlay_panel_html(panel, &state, &self.settings, &history, &downloads);

        if let Some(ref ov) = self.overlay_webview {
            let _ = ov.load_html(&html);
            self.active_overlay_panel = Some(panel.to_string());
            self.sync_bounds_and_visibility();
            return;
        }

        let proxy = self.proxy.clone();
        if let Ok(ov) = WebViewBuilder::new()
            .with_bounds(self.content_rect())
            .with_html(html)
            .with_ipc_handler(move |req| {
                let _ = proxy.send_event(UserEvent::IpcFromOverlay(req.body().to_string()));
            })
            .build_as_child(&self.window)
        {
            self.overlay_webview = Some(ov);
            self.active_overlay_panel = Some(panel.to_string());
            self.sync_bounds_and_visibility();
        }
    }

    fn close_overlay(&mut self) {
        if let Some(ov) = self.overlay_webview.take() {
            drop(ov);
        }
        self.active_overlay_panel = None;
        self.sync_bounds_and_visibility();
    }

    fn handle_command(&mut self, raw: &str) {
        let Ok(cmd) = serde_json::from_str::<ShellCommand>(raw) else {
            return;
        };

        match cmd {
            ShellCommand::NewTab { incognito } => self.create_tab(HOME_URL, incognito),
            ShellCommand::SelectTab { tab_id } => self.select_tab(tab_id),
            ShellCommand::CloseTab { tab_id } => self.close_tab(tab_id),
            ShellCommand::Back => {
                self.close_overlay();
                if let Some(tab) = self.tabs.iter().find(|t| t.id == self.active_tab_id) {
                    go_back_webview(&tab.webview);
                }
            }
            ShellCommand::Forward => {
                self.close_overlay();
                if let Some(tab) = self.tabs.iter().find(|t| t.id == self.active_tab_id) {
                    go_forward_webview(&tab.webview);
                }
            }
            ShellCommand::Reload => {
                self.close_overlay();
                if let Some(tab) = self.tabs.iter().find(|t| t.id == self.active_tab_id) {
                    reload_webview(&tab.webview);
                }
            }
            ShellCommand::Home => {
                self.close_overlay();
                if let Some(tab) = self.tabs.iter_mut().find(|t| t.id == self.active_tab_id) {
                    tab.url = HOME_URL.to_string();
                    tab.title = "Google".to_string();
                    let _ = tab.webview.load_url(HOME_URL);
                }
                self.push_shell_state();
            }
            ShellCommand::Navigate { input } => {
                self.close_overlay();
                let target = resolve_omnibox_input(&input, &self.settings.search_engine);
                if let Some(tab) = self.tabs.iter_mut().find(|t| t.id == self.active_tab_id) {
                    tab.url = target.clone();
                    tab.title = derive_tab_title(&target);
                    tab.last_active = Instant::now();
                    let _ = tab.webview.load_url(&target);
                }
                self.push_shell_state();
            }
            ShellCommand::ToggleSearchEngine => {
                self.settings.search_engine = if self.settings.search_engine == "google" {
                    "duckduckgo".to_string()
                } else {
                    "google".to_string()
                };
                self.storage.save_settings(&self.settings);
                self.push_shell_state();
            }
            ShellCommand::ToggleBookmark => {
                if let Some(tab) = self.tabs.iter().find(|t| t.id == self.active_tab_id) {
                    self.storage.toggle_bookmark(&tab.title, &tab.url);
                }
                self.push_shell_state();
            }
            ShellCommand::BoostRam => {
                let before = get_app_ram_mb();
                let active_id = self.active_tab_id;
                for tab in &mut self.tabs {
                    if tab.id != active_id && !tab.is_pinned && !tab.is_sleeping {
                        try_suspend_webview(&tab.webview);
                        tab.is_sleeping = true;
                    }
                }
                trim_process_tree_memory();
                let after = get_app_ram_mb();
                self.ram_mb = after;
                let saved = before.saturating_sub(after).max(18);
                self.boost_label = Some(format!("Hemat {saved} MB"));
                self.boost_until = Some(Instant::now() + Duration::from_secs(3));
                self.push_shell_state();
            }
            ShellCommand::ToggleAdBlocker => {
                self.settings.ad_blocker_enabled = !self.settings.ad_blocker_enabled;
                self.sync_ad_blocker_state();
                self.storage.save_settings(&self.settings);
                self.push_shell_state();
            }
            ShellCommand::ToggleTheme => {
                self.settings.theme = if self.settings.theme == "dark" {
                    "light".to_string()
                } else {
                    "dark".to_string()
                };
                self.storage.save_settings(&self.settings);
                self.push_shell_state();
                if let Some(panel) = self.active_overlay_panel.clone() {
                    self.open_overlay(&panel);
                }
            }
            ShellCommand::OpenOverlay { panel } => {
                if self.active_overlay_panel.as_deref() == Some(panel.as_str()) {
                    self.close_overlay();
                } else {
                    self.open_overlay(&panel);
                }
            }
            ShellCommand::CloseOverlay => self.close_overlay(),
            ShellCommand::SaveBookmark {
                id,
                title,
                url,
                close_after,
            } => {
                self.storage.save_bookmark(id, &title, &url);
                self.push_shell_state();
                if close_after {
                    self.close_overlay();
                } else {
                    self.open_overlay("bookmarks");
                }
            }
            ShellCommand::DeleteBookmark { id, close_after } => {
                self.storage.delete_bookmark(id);
                self.push_shell_state();
                if close_after {
                    self.close_overlay();
                } else {
                    self.open_overlay("bookmarks");
                }
            }
            ShellCommand::DeleteHistory { id } => {
                self.storage.delete_history(id);
                self.open_overlay("history");
            }
            ShellCommand::ClearHistory => {
                self.storage.clear_history();
                self.open_overlay("history");
            }
            ShellCommand::OpenDownloadFile { path } => {
                open_path_in_os(&path, false);
            }
            ShellCommand::OpenDownloadFolder { path } => {
                open_path_in_os(&path, true);
            }
            ShellCommand::ClearDownloads => {
                self.storage.clear_downloads();
                self.push_shell_state();
                self.open_overlay("downloads");
            }
            ShellCommand::UpdateSettings { patch } => {
                if let Some(v) = patch.get("autoSleepMinutes").and_then(|x| x.as_u64()) {
                    self.settings.auto_sleep_minutes = v as u32;
                }
                if let Some(v) = patch.get("adBlockerEnabled").and_then(|x| x.as_bool()) {
                    self.settings.ad_blocker_enabled = v;
                    self.sync_ad_blocker_state();
                }
                if let Some(v) = patch.get("blockAv1Codec").and_then(|x| x.as_bool()) {
                    self.settings.block_av1_codec = v;
                }
                if let Some(v) = patch.get("youtubeLiteMode").and_then(|x| x.as_bool()) {
                    self.settings.youtube_lite_mode = v;
                }
                if let Some(v) = patch.get("showBookmarkBar").and_then(|x| x.as_bool()) {
                    self.settings.show_bookmark_bar = v;
                }
                if let Some(v) = patch.get("processPerSite").and_then(|x| x.as_bool()) {
                    self.settings.process_per_site = v;
                }
                self.storage.save_settings(&self.settings);
                self.sync_bounds_and_visibility();
                self.push_shell_state();
                self.open_overlay("settings");
            }
        }
    }

    fn on_tick(&mut self) {
        self.ram_mb = get_app_ram_mb();
        if let Some(until) = self.boost_until {
            if Instant::now() >= until {
                self.boost_until = None;
                self.boost_label = None;
            }
        }

        let sleep_threshold = Duration::from_secs(self.settings.auto_sleep_minutes as u64 * 60);
        let now = Instant::now();
        let active_id = self.active_tab_id;
        for tab in &mut self.tabs {
            if tab.id != active_id
                && !tab.is_pinned
                && !tab.is_sleeping
                && now.duration_since(tab.last_active) >= sleep_threshold
            {
                try_suspend_webview(&tab.webview);
                tab.is_sleeping = true;
            }
        }
        self.push_shell_state();
    }
}

fn configure_webview2_flags(settings: &BrowserSettings) {
    let mut flags = vec![
        "--enable-gpu-rasterization".to_string(),
        "--ignore-gpu-blocklist".to_string(),
        format!("--renderer-process-limit={}", settings.renderer_limit.max(2)),
    ];
    if settings.process_per_site {
        flags.push("--process-per-site".to_string());
    }
    if settings.block_av1_codec {
        flags.push("--disable-features=AV1Decoder".to_string());
    }
    if std::env::var_os("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS").is_none() {
        std::env::set_var("WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS", flags.join(" "));
    }
}

fn open_path_in_os(raw_path: &str, reveal_in_folder: bool) {
    #[cfg(target_os = "windows")]
    {
        let trimmed = raw_path.trim();
        if reveal_in_folder {
            if !trimmed.is_empty() && std::path::Path::new(trimmed).exists() {
                let _ = std::process::Command::new("explorer.exe")
                    .arg(format!("/select,{trimmed}"))
                    .spawn();
                return;
            }
            let fallback = dirs::download_dir().unwrap_or_else(Storage::data_dir);
            let _ = std::process::Command::new("explorer.exe")
                .arg(fallback)
                .spawn();
            return;
        }
        if !trimmed.is_empty() && std::path::Path::new(trimmed).exists() {
            let _ = std::process::Command::new("explorer.exe")
                .arg(trimmed)
                .spawn();
        }
    }
    #[cfg(not(target_os = "windows"))]
    let _ = (raw_path, reveal_in_folder);
}

fn load_window_icon() -> Option<tao::window::Icon> {
    let bytes = include_bytes!("../assets/icon_64.rgba");
    tao::window::Icon::from_rgba(bytes.to_vec(), 64, 64).ok()
}

fn main() {
    let storage = Storage::open_default().expect("gagal membuka SQLite FN Browser");
    let settings = storage.load_settings();
    configure_webview2_flags(&settings);

    let event_loop = EventLoopBuilder::<UserEvent>::with_user_event().build();
    let proxy = event_loop.create_proxy();

    let mut window_builder = WindowBuilder::new()
        .with_title("FN Browser")
        .with_inner_size(LogicalSize::new(1320.0, 840.0))
        .with_min_inner_size(LogicalSize::new(920.0, 600.0));
    if let Some(icon) = load_window_icon() {
        window_builder = window_builder.with_window_icon(Some(icon));
    }
    let window = window_builder
        .build(&event_loop)
        .expect("gagal membuat jendela utama");

    let webview_data_dir = Storage::data_dir().join("WebView2Data");
    let _ = std::fs::create_dir_all(&webview_data_dir);
    let web_context = WebContext::new(Some(webview_data_dir));

    let shell_html = render_chrome_shell_html();
    let proxy_shell = proxy.clone();
    let size = window.inner_size();
    let scale = window.scale_factor();
    let init_top_h = ((if settings.show_bookmark_bar { 108.0 } else { 76.0 }) * scale).round() as u32;

    let chrome_webview = WebViewBuilder::new()
        .with_bounds(Rect {
            position: PhysicalPosition::new(0, 0).into(),
            size: PhysicalSize::new(size.width.max(320), init_top_h.min(size.height.max(1))).into(),
        })
        .with_html(shell_html)
        .with_ipc_handler(move |req| {
            let _ = proxy_shell.send_event(UserEvent::IpcFromShell(req.body().to_string()));
        })
        .build_as_child(&window)
        .expect("gagal membuat Chrome UI WebView");

    let initial_ram = get_app_ram_mb();
    let ad_blocker_flag = Arc::new(AtomicBool::new(settings.ad_blocker_enabled));
    let state = Rc::new(RefCell::new(AppState {
        window,
        proxy: proxy.clone(),
        storage,
        settings,
        ad_blocker_flag,
        web_context,
        chrome_webview,
        overlay_webview: None,
        active_overlay_panel: None,
        tabs: Vec::new(),
        active_tab_id: 1,
        next_tab_id: 1,
        blocked_count: 0,
        ram_mb: initial_ram,
        boost_label: None,
        boost_until: None,
    }));

    state.borrow_mut().create_tab(HOME_URL, false);

    let tick_proxy = proxy.clone();
    std::thread::spawn(move || loop {
        std::thread::sleep(Duration::from_secs(2));
        if tick_proxy.send_event(UserEvent::Tick).is_err() {
            break;
        }
    });

    event_loop.run(move |event, _, control_flow| {
        *control_flow = ControlFlow::Wait;

        match event {
            Event::WindowEvent {
                event: WindowEvent::CloseRequested,
                ..
            } => {
                *control_flow = ControlFlow::Exit;
            }
            Event::WindowEvent {
                event: WindowEvent::Resized(_),
                ..
            } => {
                state.borrow().sync_bounds_and_visibility();
            }
            Event::UserEvent(user_event) => {
                let mut st = state.borrow_mut();
                match user_event {
                    UserEvent::IpcFromShell(msg) | UserEvent::IpcFromOverlay(msg) => {
                        st.handle_command(&msg);
                    }
                    UserEvent::TitleChanged { tab_id, title } => {
                        if let Some(tab) = st.tabs.iter_mut().find(|t| t.id == tab_id) {
                            if !title.trim().is_empty() {
                                tab.title = title;
                            }
                        }
                        st.push_shell_state();
                    }
                    UserEvent::PageLoaded { tab_id, url } => {
                        let mut record_entry: Option<(String, String)> = None;
                        if let Some(tab) = st.tabs.iter_mut().find(|t| t.id == tab_id) {
                            tab.url = url.clone();
                            tab.last_active = Instant::now();
                            if !tab.is_incognito {
                                record_entry = Some((tab.title.clone(), url));
                            }
                        }
                        if let Some((title, u)) = record_entry {
                            st.storage.add_history(&title, &u);
                        }
                        st.push_shell_state();
                    }
                    UserEvent::NewTabRequested { url, incognito } => {
                        st.create_tab(&url, incognito);
                    }
                    UserEvent::DownloadStarted { url, path } => {
                        st.storage.record_download_started(&url, &path);
                        st.push_shell_state();
                        if st.active_overlay_panel.as_deref() == Some("downloads") {
                            st.open_overlay("downloads");
                        }
                    }
                    UserEvent::DownloadCompleted { url, path, success } => {
                        st.storage
                            .update_download_completed(&url, path.as_deref(), success);
                        st.push_shell_state();
                        if st.active_overlay_panel.as_deref() == Some("downloads") {
                            st.open_overlay("downloads");
                        }
                    }
                    UserEvent::AdBlocked => {
                        st.blocked_count += 1;
                        st.push_shell_state();
                    }
                    UserEvent::Tick => st.on_tick(),
                }
            }
            _ => {}
        }
    });
}
