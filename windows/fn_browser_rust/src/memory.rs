use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;

#[cfg(target_os = "windows")]
use std::collections::{HashMap, HashSet};
#[cfg(target_os = "windows")]
use std::mem::size_of;
#[cfg(target_os = "windows")]
use webview2_com::Microsoft::Web::WebView2::Win32::{
    ICoreWebView2, ICoreWebView2_2, ICoreWebView2_3, COREWEBVIEW2_WEB_RESOURCE_CONTEXT_ALL,
};
#[cfg(target_os = "windows")]
use webview2_com::{take_pwstr, TrySuspendCompletedHandler, WebResourceRequestedEventHandler};
#[cfg(target_os = "windows")]
use windows_core::{Interface, HSTRING, PWSTR};
#[cfg(target_os = "windows")]
use windows_sys::Win32::Foundation::{CloseHandle, HANDLE, INVALID_HANDLE_VALUE};
#[cfg(target_os = "windows")]
use windows_sys::Win32::System::Diagnostics::ToolHelp::{
    CreateToolhelp32Snapshot, Process32FirstW, Process32NextW, PROCESSENTRY32W, TH32CS_SNAPPROCESS,
};
#[cfg(target_os = "windows")]
use windows_sys::Win32::System::ProcessStatus::{
    K32GetProcessMemoryInfo, PROCESS_MEMORY_COUNTERS,
};
#[cfg(target_os = "windows")]
use windows_sys::Win32::System::Threading::{
    OpenProcess, SetProcessWorkingSetSize, PROCESS_QUERY_INFORMATION, PROCESS_SET_QUOTA,
    PROCESS_VM_READ,
};
#[cfg(target_os = "windows")]
use wry::{MemoryUsageLevel, WebViewExtWindows};

#[cfg(target_os = "windows")]
fn collect_process_tree_pids() -> Vec<u32> {
    let root_pid = std::process::id();
    let mut children_map: HashMap<u32, Vec<u32>> = HashMap::new();

    unsafe {
        let snapshot: HANDLE = CreateToolhelp32Snapshot(TH32CS_SNAPPROCESS, 0);
        if snapshot == INVALID_HANDLE_VALUE {
            return vec![root_pid];
        }

        let mut entry: PROCESSENTRY32W = std::mem::zeroed();
        entry.dwSize = size_of::<PROCESSENTRY32W>() as u32;

        if Process32FirstW(snapshot, &mut entry) != 0 {
            loop {
                children_map
                    .entry(entry.th32ParentProcessID)
                    .or_default()
                    .push(entry.th32ProcessID);
                if Process32NextW(snapshot, &mut entry) == 0 {
                    break;
                }
            }
        }
        CloseHandle(snapshot);
    }

    let mut visited = HashSet::new();
    let mut stack = vec![root_pid];
    let mut result = Vec::new();

    while let Some(pid) = stack.pop() {
        if !visited.insert(pid) {
            continue;
        }
        result.push(pid);
        if let Some(children) = children_map.get(&pid) {
            for &child in children {
                stack.push(child);
            }
        }
    }

    result
}

#[cfg(target_os = "windows")]
pub fn get_app_ram_mb() -> u64 {
    let pids = collect_process_tree_pids();
    let mut total_bytes: u64 = 0;

    unsafe {
        for pid in pids {
            let handle = OpenProcess(PROCESS_QUERY_INFORMATION | PROCESS_VM_READ, 0, pid);
            if handle.is_null() {
                continue;
            }
            let mut counters: PROCESS_MEMORY_COUNTERS = std::mem::zeroed();
            counters.cb = size_of::<PROCESS_MEMORY_COUNTERS>() as u32;
            if K32GetProcessMemoryInfo(handle, &mut counters, counters.cb) != 0 {
                total_bytes = total_bytes.saturating_add(counters.WorkingSetSize as u64);
            }
            CloseHandle(handle);
        }
    }

    let mb = (total_bytes as f64 / (1024.0 * 1024.0)).round() as u64;
    mb.max(24)
}

#[cfg(not(target_os = "windows"))]
pub fn get_app_ram_mb() -> u64 {
    148
}

#[cfg(target_os = "windows")]
pub fn trim_process_tree_memory() {
    let pids = collect_process_tree_pids();
    unsafe {
        for pid in pids {
            let handle = OpenProcess(PROCESS_SET_QUOTA | PROCESS_QUERY_INFORMATION, 0, pid);
            if handle.is_null() {
                continue;
            }
            let _ = SetProcessWorkingSetSize(handle, usize::MAX, usize::MAX);
            CloseHandle(handle);
        }
    }
}

#[cfg(not(target_os = "windows"))]
pub fn trim_process_tree_memory() {}

#[cfg(target_os = "windows")]
fn core_webview2(webview: &wry::WebView) -> Option<ICoreWebView2> {
    let controller = webview.controller();
    unsafe { controller.CoreWebView2().ok() }
}

#[cfg(target_os = "windows")]
pub fn try_suspend_webview(webview: &wry::WebView) {
    let _ = webview.set_memory_usage_level(MemoryUsageLevel::Low);
    if let Some(core) = core_webview2(webview) {
        if let Ok(wv3) = core.cast::<ICoreWebView2_3>() {
            let handler = TrySuspendCompletedHandler::create(Box::new(|_hr, _ok| Ok(())));
            unsafe {
                let _ = wv3.TrySuspend(&handler);
            }
        }
    }
}

#[cfg(not(target_os = "windows"))]
pub fn try_suspend_webview(_webview: &wry::WebView) {}

#[cfg(target_os = "windows")]
pub fn resume_webview(webview: &wry::WebView) {
    let _ = webview.set_memory_usage_level(MemoryUsageLevel::Normal);
    if let Some(core) = core_webview2(webview) {
        if let Ok(wv3) = core.cast::<ICoreWebView2_3>() {
            unsafe {
                let _ = wv3.Resume();
            }
        }
    }
}

#[cfg(not(target_os = "windows"))]
pub fn resume_webview(_webview: &wry::WebView) {}

#[cfg(target_os = "windows")]
pub fn go_back_webview(webview: &wry::WebView) {
    if let Some(core) = core_webview2(webview) {
        unsafe {
            let _ = core.GoBack();
        }
    }
}

#[cfg(not(target_os = "windows"))]
pub fn go_back_webview(webview: &wry::WebView) {
    let _ = webview.evaluate_script("history.back()");
}

#[cfg(target_os = "windows")]
pub fn go_forward_webview(webview: &wry::WebView) {
    if let Some(core) = core_webview2(webview) {
        unsafe {
            let _ = core.GoForward();
        }
    }
}

#[cfg(not(target_os = "windows"))]
pub fn go_forward_webview(webview: &wry::WebView) {
    let _ = webview.evaluate_script("history.forward()");
}

#[cfg(target_os = "windows")]
pub fn reload_webview(webview: &wry::WebView) {
    if let Some(core) = core_webview2(webview) {
        unsafe {
            let _ = core.Reload();
        }
    }
}

#[cfg(not(target_os = "windows"))]
pub fn reload_webview(webview: &wry::WebView) {
    let _ = webview.evaluate_script("location.reload()");
}

#[cfg(target_os = "windows")]
pub fn install_ad_blocker<F>(webview: &wry::WebView, enabled: Arc<AtomicBool>, on_blocked: F)
where
    F: Fn() + Send + Sync + 'static,
{
    let Some(core) = core_webview2(webview) else {
        return;
    };
    let Ok(core_wv2) = core.cast::<ICoreWebView2_2>() else {
        return;
    };
    let Ok(env) = (unsafe { core_wv2.Environment() }) else {
        return;
    };

    unsafe {
        let filter = HSTRING::from("*");
        let _ = core.AddWebResourceRequestedFilter(&filter, COREWEBVIEW2_WEB_RESOURCE_CONTEXT_ALL);

        let mut token: i64 = 0;
        let handler = WebResourceRequestedEventHandler::create(Box::new(move |_, args| {
            if !enabled.load(Ordering::Relaxed) {
                return Ok(());
            }
            let Some(args) = args else {
                return Ok(());
            };
            unsafe {
                let request = args.Request()?;
                let uri = {
                    let mut uri_pwstr = PWSTR::null();
                    request.Uri(&mut uri_pwstr)?;
                    take_pwstr(uri_pwstr)
                };
                if crate::storage::is_blocked_ad_url(&uri) {
                    let reason = HSTRING::from("No Content");
                    let headers = HSTRING::from("Content-Type: text/plain\r\n");
                    if let Ok(response) =
                        env.CreateWebResourceResponse(None, 204, &reason, &headers)
                    {
                        let _ = args.SetResponse(&response);
                        on_blocked();
                    }
                }
            }
            Ok(())
        }));
        let _ = core.add_WebResourceRequested(&handler, &mut token);
    }
}

#[cfg(not(target_os = "windows"))]
pub fn install_ad_blocker<F>(_webview: &wry::WebView, _enabled: Arc<AtomicBool>, _on_blocked: F)
where
    F: Fn() + Send + Sync + 'static,
{
}
