# FN Browser

**Peramban web Windows ringan untuk perangkat Intel Celeron dan RAM 4GB**, memadukan antarmuka modern datar (*flat UI*) dengan arsitektur **Microsoft Edge WebView2** serta optimasi memori dan video perangkat keras.

---

## Ringkasan

Peramban konvensional sering memicu lonjakan penggunaan memori dan CPU pada laptop berspesifikasi rendah (Intel Celeron seri N3000/N4000/N5000 dengan RAM 4GB). **FN Browser** dirancang dengan target jejak memori rendah, pemutaran video YouTube 1080p 60fps yang mulus, serta antarmuka bebas efek blur/transparansi berat.

Repositori ini berisi:
1. **Peramban Desktop Windows Native (`windows/fn_browser_rust/`)** — Aplikasi peramban publik lengkap berbasis **Rust (`tao` + `wry` WebView2 + `rusqlite` SQLite + `windows-sys`)** dengan antarmuka **Google Chrome**, membuka **`https://www.google.com`** sebagai beranda awal, mendukung penjelajahan situs publik (`youtube.com`, pencarian web, tab ganda, *Tab Hibernation* `TrySuspend`, *Ad-Blocker* & injeksi H.264/VP9 + YouTube Lite Mode, Mode Penyamaran *InPrivate*, Penanda, dan Riwayat SQLite).
2. **Pratinjau Web Interaktif (`src/`)** — Antarmuka web bergaya Google Chrome & kalkulator anggaran RAM 4GB untuk meninjau arsitektur dan menyimulasikan performa Intel Celeron langsung di browser.
3. **Konfigurasi Installer & GitHub Actions (`windows/installer/` & `.github/workflows/`)** — Otomatisasi kompilasi Rust (`FNBrowser.exe`) dan pembuatan paket installer Windows **`.exe` (Inno Setup)** serta **`.msi` (WiX Toolset)** tanpa memerlukan runtime .NET tambahan.

---

## Fitur Utama

- **Antarmuka Mirip Google Chrome (Ringan & Datar)**: Tab strip di bagian atas dengan tab aktif menyatu mulus ke toolbar, Omnibox berbentuk pil (Google / DuckDuckGo), tombol Back/Forward/Reload/Home, Bookmark Bar, menu 3-titik Chrome, pin & duplikasi tab, Mode Penyamaran (*InPrivate*), dan Manajer Unduhan.
- **Aggressive Tab Hibernation (Auto-Sleep)**: Tab latar belakang yang tidak aktif otomatis disuspensi melalui WebView2 `TrySuspend` hingga diklik kembali.
- **Tombol Boost RAM & Indikator Memori**: Pemangkasan memori proses (`SetProcessWorkingSetSize`) dan peniduran tab latar belakang instan dari toolbar, dilengkapi indikator `RAM: ... MB` nyata di pojok kanan atas.
- **Built-in Lightweight Ad & Tracker Blocker**: Memblokir skrip iklan dan pelacak berat sebelum dimuat untuk menghemat CPU dan RAM.
- **Optimasi Pemutaran YouTube**:
  - Memaksa akselerasi perangkat keras GPU (**H.264 / VP9 DXVA2 / D3D11**) dan memblokir codec **AV1** yang membebani CPU Celeron.
  - **YouTube Lite Mode** untuk menyembunyikan elemen berat (Live Chat otomatis, Ambient Mode, dan autoplay preview).
- **Antarmuka Datar (Flat Modern UI)**: Opsi Mode Terang & Mode Gelap solid tanpa efek blur/acrylic/mica yang membebani GPU terintegrasi.

---

## Target Spesifikasi & Performa

| Komponen | Spesifikasi Target |
| :--- | :--- |
| **Sistem Operasi** | Windows 10 (1809 ke atas) atau Windows 11 (64-bit) |
| **Prosesor** | Intel Celeron (seri N3000/N4000/N5000) / AMD Athlon Silver |
| **RAM** | 4 GB (Target: `< 180–250 MB` saat idle, `< 600 MB` untuk 5 tab + 1 YouTube) |
| **GPU** | Integrated Intel HD / UHD Graphics (DXVA2 / D3D11) |
| **Binary & Installer** | Binary Rust native mandiri (`FNBrowser.exe`) · Installer `< 25 MB` |

---

## Pengembangan Lokal

Prasyarat: **Node.js 20+** (untuk pratinjau web) dan **Rust stable + Visual Studio Build Tools** (untuk kompilasi native Windows).

```bash
# 1. Pasang dependensi web
npm install

# 2. Jalankan pratinjau web di http://localhost:3000
npm run dev

# 3. Verifikasi tipe TypeScript & unit test logika memori
npm run lint
npx --yes tsx --test src/engine/browserModel.test.ts

# 4. Uji & kompilasi binary Rust Windows (di Windows dengan Rust toolchain)
cargo test --manifest-path windows/fn_browser_rust/Cargo.toml
cargo build --release --manifest-path windows/fn_browser_rust/Cargo.toml
```

---

## Build & Release Installer Windows (.exe & .msi) via GitHub Actions

Workflow CI/CD sudah tersedia di `.github/workflows/release-windows.yml` dan dapat dijalankan langsung dari menu **Actions** di GitHub.

### Cara Menjalankan dari Menu GitHub Actions

1. Push repositori ini ke GitHub.
2. Buka tab **Actions** pada repositori GitHub Anda.
3. Pilih workflow **Build & Release Windows Installer (.exe & .msi)**.
4. Klik **Run workflow**:
   - Masukkan nomor versi (contoh: `1.0.0`).
   - Centang **Publikasikan ke GitHub Releases** jika ingin langsung memublikasikan ke halaman **Releases** (jika tidak dicentang, file `.exe` dan `.msi` tetap tersedia di bagian **Artifacts** pada hasil run workflow).
5. Atau cukup buat tag versi untuk rilis otomatis:
   ```bash
   git tag v1.0.0
   git push origin v1.0.0
   ```

### Hasil Build yang Dihasilkan

- `FNBrowserSetup-<versi>-x64.exe` — Installer Windows berbasis Inno Setup (dilengkapi pengecekan otomatis WebView2 Runtime Bootstrapper).
- `FNBrowserSetup-<versi>-x64.msi` — Paket Windows Installer (`.msi`) berbasis WiX Toolset untuk instalasi standar maupun deployment enterprise.

---

## Struktur Proyek

```text
├── .github/workflows/
│   └── release-windows.yml      # GitHub Actions untuk build Rust & release .exe / .msi
├── src/
│   ├── components/              # Antarmuka Google Chrome UI & halaman pratinjau interaktif
│   ├── engine/                  # Logika murni tab, memori RAM/CPU, dan unit test (node:test)
│   └── App.tsx
├── windows/
│   ├── fn_browser_rust/         # Aplikasi desktop Rust native (tao + wry WebView2 + SQLite)
│   └── installer/               # Skrip Inno Setup (.iss) & WiX Toolset (.wxs)
├── package.json
└── README.md
```

---

## Lisensi

Apache-2.0
