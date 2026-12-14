<p align="center">
  <img src="public/fn-browser-icon.png" alt="Logo FN Browser" width="112" height="112" />
</p>

<h1 align="center">FN Browser</h1>

<p align="center">
  <strong>Peramban web Windows ringan berbasis Rust &amp; Microsoft Edge WebView2 (Chromium)</strong><br />
  Antarmuka modern bergaya Google Chrome yang dirancang khusus untuk laptop Intel Celeron dan RAM 4GB.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Core-Rust%20Native-orange?style=flat-square" alt="Rust Native" />
  <img src="https://img.shields.io/badge/Engine-Edge%20WebView2%20(Chromium)-0b57d0?style=flat-square" alt="WebView2 Chromium" />
  <img src="https://img.shields.io/badge/Database-SQLite%20(rusqlite)-137333?style=flat-square" alt="SQLite" />
  <img src="https://img.shields.io/badge/Platform-Windows%2010%20%2F%2011%20x64-0078d4?style=flat-square" alt="Windows 10/11" />
  <img src="https://img.shields.io/badge/License-Apache%202.0-555555?style=flat-square" alt="Apache 2.0" />
</p>

---

## Tentang FN Browser

Laptop dengan prosesor **Intel Celeron** (seri N3000/N4000/N5000) dan **RAM 4GB** sering mengalami *lag* atau kehabisan memori saat menjalankan peramban modern konvensional karena proses latar belakang yang berat.

**FN Browser** dibangun ulang sepenuhnya menggunakan bahasa pemrograman **Rust** (`tao` + `wry` WebView2 + `rusqlite` + `windows-sys`) untuk menghadirkan tampilan dan kelengkapan fitur **setara Google Chrome**, namun dengan jejak memori jauh lebih hemat, *cold startup* cepat, dan pemutaran YouTube 1080p 60fps yang mulus.

### Komponen Utama dalam Repositori

1. **Peramban Desktop Windows Native (`windows/fn_browser_rust/`)**
   Aplikasi desktop Rust mandiri (`FNBrowser.exe`) dengan **Google Chrome Refresh UI**, membuka `https://www.google.com/` sebagai beranda awal, mendukung multi-tab, pencarian tab (`Tab Search`), *Tab Hibernation* (`ICoreWebView2_3::TrySuspend`), pemangkasan memori Windows (`SetProcessWorkingSetSize`), pemblokir iklan & pelacak, injeksi H.264/VP9 + YouTube Lite Mode, Mode Penyamaran (*InPrivate*), Penanda, dan Riwayat berbasis SQLite.
2. **Pratinjau Web Interaktif (`src/`)**
   Antarmuka web bergaya Google Chrome dan simulator anggaran RAM 4GB untuk menguji navigasi, YouTube player, pemblokir iklan, dan membandingkan konsumsi memori terhadap Chrome standar.
3. **Installer & Otomatisasi GitHub Actions (`windows/installer/` & `.github/workflows/`)**
   Pipeline CI/CD otomatis untuk kompilasi Rust, unit test, dan pembuatan installer Windows **`.exe` (Inno Setup)** serta **`.msi` (WiX Toolset v5)** lengkap dengan ikon aplikasi dan metadata Windows PE.

---

## Kepatuhan Standar & Sertifikasi Setara Google Chrome

FN Browser menyelaraskan standar kompatibilitas web, keamanan runtime, dan spesifikasi aplikasi desktop Windows agar setara dengan peramban Google Chrome:

| Aspek Standar | Implementasi di FN Browser | Kesetaraan Google Chrome |
| :--- | :--- | :--- |
| **Rendering & JavaScript Engine** | Microsoft Edge WebView2 Runtime (Evergreen Blink + V8) | Dukungan penuh HTML5, CSS3, ES2024, WebAssembly, dan WebGL2 |
| **Standar Keamanan & Jaringan** | TLS 1.3, isolasi proses renderer (`--process-per-site`), *InPrivate* tanpa jejak disk | Setara standar keamanan *Site Isolation* & *Incognito* Chromium |
| **Dekoding Multimedia GPU** | Akselerasi perangkat keras DXVA2 / D3D11 + prioritas codec H.264/VP9 | Pemutaran YouTube HD/60fps mulus tanpa membebani CPU Celeron |
| **Manifes Aplikasi Windows** | UAC `asInvoker`, Windows 10/11 Compatibility GUIDs, `PerMonitorV2` DPI-aware, `longPathAware` | Setara spesifikasi manifes resmi `chrome.exe` pada Windows 10/11 |
| **Identitas PE & Ikon Aplikasi** | Multi-resolution `.ico` (`16–256 px`) & PE `VersionInfo` tersemat via `build.rs` (`winres`) | Ikon tajam di Taskbar, Start Menu, Desktop, dan Installed Apps |
| **Tanda Tangan Digital (Authenticode)** | Dukungan otomatis `signtool.exe` SHA-256 + DigiCert Timestamp di GitHub Actions | Siap ditandatangani dengan sertifikat EV/OV Code Signing `.pfx` resmi |

> **Catatan Authenticode Signing**: Pada `.github/workflows/release-windows.yml`, langkah penandatanganan digital SHA-256 akan aktif otomatis apabila Anda menambahkan GitHub Repository Secrets `WINDOWS_PFX_BASE64` dan `WINDOWS_PFX_PASSWORD`.

---

## Fitur Utama

- **Antarmuka Google Chrome Modern (Datar / Tanpa Blur)**: Tab aktif menyatu mulus ke toolbar, Omnibox berbentuk pil (Google / DuckDuckGo), menu 3-titik (`⋮`), Tab Search (`▾`), Bookmark Bar, dan opsi Mode Terang / Gelap solid agar hemat siklus GPU terintegrasi.
- **Aggressive Tab Hibernation & Tombol Boost RAM**: Tab latar belakang yang diam disuspensi otomatis melalui `TrySuspend` WebView2 dan `SetProcessWorkingSetSize`, dilengkapi pembacaan **`RAM: ... MB`** nyata secara *real-time* di toolbar.
- **Pemblokir Iklan & Pelacak Bawaan**: Menyaring domain iklan/tracker populer sebelum dimuat untuk menghemat 30–40% penggunaan CPU dan RAM.
- **Optimasi YouTube Celeron Edition**: Menolak decoding software **AV1** pada level `MediaCapabilities` sehingga YouTube otomatis memilih **H.264 / VP9**, serta menyediakan **YouTube Lite Mode**.
- **Penyimpanan Lokal SQLite (`rusqlite`)**: Penanda (*Bookmarks*), riwayat penjelajahan, dan pengaturan tersimpan cepat di `%LOCALAPPDATA%\FNBrowser\fn_browser.db`.

---

## Target Spesifikasi Perangkat

| Komponen | Spesifikasi Target |
| :--- | :--- |
| **Sistem Operasi** | Windows 10 (1809+) atau Windows 11 (64-bit) |
| **Prosesor** | Intel Celeron (N3000 / N4000 / N5000) / AMD Athlon Silver |
| **Anggaran Memori** | Sistem 4 GB (`< 180–250 MB` saat idle, `< 600 MB` untuk 5 tab + 1 YouTube) |
| **GPU** | Integrated Intel HD / UHD Graphics (DXVA2 / D3D11) |
| **Ukuran Installer** | `< 25 MB` (memanfaatkan WebView2 Evergreen sistem) |

---

## Pengembangan Lokal

Prasyarat: **Node.js 20+** (pratinjau web) dan **Rust stable + Visual Studio Build Tools** (aplikasi desktop Windows).

```bash
# 1. Pasang dependensi pratinjau web
npm install

# 2. Jalankan pratinjau web di http://localhost:3000
npm run dev

# 3. Verifikasi TypeScript & unit test logika memori
npm run lint
npx --yes tsx --test src/engine/browserModel.test.ts

# 4. Uji & kompilasi aplikasi desktop Rust Windows
cargo test --manifest-path windows/fn_browser_rust/Cargo.toml
cargo build --release --manifest-path windows/fn_browser_rust/Cargo.toml
```

---

## Build & Release Installer Windows (.exe & .msi) via GitHub Actions

1. Push repositori ini ke GitHub.
2. Buka tab **Actions** → pilih workflow **Build & Release Windows Installer (.exe & .msi)**.
3. Klik **Run workflow**, masukkan versi (contoh `1.0.0`), dan centang **Publikasikan ke GitHub Releases** jika ingin langsung merilis ke halaman **Releases**.
4. Atau buat tag rilis otomatis:
   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```

Hasil rilis yang dihasilkan:
- `FNBrowserSetup-<versi>-x64.exe` — Installer Inno Setup dengan ikon resmi & deteksi WebView2 Evergreen Runtime.
- `FNBrowserSetup-<versi>-x64.msi` — Paket Windows Installer (`.msi`) berbasis WiX Toolset v5.

---

## Struktur Proyek

```text
├── .github/workflows/
│   └── release-windows.yml        # CI/CD build Rust, signing opsional, & release .exe / .msi
├── public/
│   ├── fn-browser-icon.png          # Ikon aplikasi resolusi tinggi (512x512 RGBA)
│   └── favicon.ico                  # Favicon multi-resolusi
├── src/
│   ├── components/                  # Antarmuka Google Chrome Refresh & halaman uji interaktif
│   ├── engine/                      # Logika murni tab, anggaran RAM/CPU, dan unit test
│   └── App.tsx
├── windows/
│   ├── fn_browser_rust/             # Aplikasi desktop Rust (tao + wry WebView2 + rusqlite + winres)
│   │   ├── assets/                  # fn_browser.ico & icon_64.rgba
│   │   ├── build.rs                 # Resource ikon, PE VersionInfo, & Manifest PerMonitorV2
│   │   └── src/                     # main.rs, chrome_ui.rs, storage.rs, memory.rs
│   └── installer/                   # Skrip Inno Setup (.iss), WiX Toolset (.wxs), & ikon installer
├── package.json
└── README.md
```

---

## Lisensi

Apache-2.0
