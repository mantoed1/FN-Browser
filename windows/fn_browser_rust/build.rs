fn main() {
    println!("cargo:rerun-if-changed=assets/fn_browser.ico");
    println!("cargo:rerun-if-changed=assets/app.manifest");

    if std::env::var("CARGO_CFG_TARGET_OS").as_deref() == Ok("windows") {
        let mut res = winresource::WindowsResource::new();

        if let Some(sdk_bin) = find_windows_sdk_x64_bin() {
            res.set_toolkit_path(&sdk_bin);
        }

        res.set_icon("assets/fn_browser.ico")
            .set("ProductName", "FN Browser")
            .set(
                "FileDescription",
                "FN Browser — Peramban Web Ringan Berbasis Chromium WebView2",
            )
            .set("CompanyName", "FN Browser")
            .set("OriginalFilename", "FNBrowser.exe")
            .set("InternalName", "FNBrowser")
            .set("LegalCopyright", "Copyright (C) 2026 FN Browser (Apache-2.0)")
            .set_manifest_file("assets/app.manifest");

        if let Err(err) = res.compile() {
            panic!("Gagal menyematkan ikon & manifest Windows: {err}");
        }
    }
}

fn find_windows_sdk_x64_bin() -> Option<String> {
    let base = std::path::Path::new(r"C:\Program Files (x86)\Windows Kits\10\bin");
    let entries = std::fs::read_dir(base).ok()?;
    let mut candidates: Vec<std::path::PathBuf> = entries
        .flatten()
        .map(|entry| entry.path().join("x64"))
        .filter(|path| path.join("rc.exe").is_file())
        .collect();
    candidates.sort();
    candidates
        .pop()
        .and_then(|p| p.to_str().map(ToString::to_string))
}
