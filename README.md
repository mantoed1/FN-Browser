# FN Browser

**Peramban web Windows ringan untuk perangkat Intel Celeron dan RAM 4GB**, memadukan antarmuka modern datar (*flat UI*) dengan arsitektur **Microsoft Edge WebView2** serta optimasi memori dan video perangkat keras.

---

## Ringkasan

Peramban konvensional sering memicu lonjakan penggunaan memori dan CPU pada laptop berspesifikasi rendah (Intel Celeron seri N3000/N4000/N5000 dengan RAM 4GB). **FN Browser** dirancang dengan target jejak memori rendah, pemutaran video YouTube 1080p 60fps yang mulus, serta antarmuka bebas efek blur/transparansi berat.

Repositori ini berisi:
1. **Aplikasi Web & Simulator Interaktif (`src/`)** — Prototipe antarmuka FN Browser lengkap dengan pengukur RAM/CPU real-time, simulasi *Tab Hibernation*, pembanding codec YouTube (`H.264/VP9` vs `AV1`), uji *Ad-Blocker*, dan kalkulator anggaran RAM 4GB.
2. **Host Desktop Windows Native (`windows/FNBrowser.Host/`)** — Pembungkus ringan berbasis **.NET 8 + Microsoft Edge WebView2** dengan argumen optimasi proses Chromium.
3. **Konfigurasi Installer & GitHub Actions (`windows/installer/` & `.github/workflows/`)** — Otomatisasi pembuatan paket installer Windows **`.exe` (Inno Setup)** dan **`.msi` (WiX Toolset)**.

---

## Fitur Utama

- **Core Browsing Minimalis**: Tab bar di bagian atas, Omnibox (Google / DuckDuckGo), navigasi Back/Forward/Reload/Home, pin & duplikasi tab, buka kembali tab tertutup (`Ctrl+Shift+T`), Mode Penyamaran (*InPrivate*), Bookmark Bar, dan Manajer Unduhan.
- **Aggressive Tab Hibernation (Auto-Sleep)**: Tab latar belakang yang tidak aktif otomatis dibekukan menjadi placeholder ringan (`6 MB`) hingga diklik kembali.
- **Tombol Boost RAM & Indikator Memori**: Pembersihan cache instan dan peniduran tab latar belakang dari toolbar, dilengkapi indikator `RAM: ... MB` di pojok kanan atas.
- **Built-in Lightweight Ad & Tracker Blocker**: Memblokir skrip iklan dan pelacak berat untuk menghemat penggunaan CPU dan RAM.
- **Optimasi Pemutaran YouTube**:
  - Memaksa akselerasi perangkat keras GPU (**H.264 / VP9 DXVA2 / D3D11**) dan memblokir codec **AV1** yang membebani CPU Celeron.
  - **YouTube Lite Mode** untuk menyembunyikan elemen berat (Live Chat otomatis, Ambient Mode, dan autoplay preview).
  - **Picture-in-Picture (PiP)** melayang saat berpindah ke tab kerja lain.
- **Antarmuka Datar (Flat Modern UI)**: Opsi Mode Terang & Mode Gelap solid tanpa efek blur/acrylic/mica yang membebani GPU terintegrasi.

---

## Target Spesifikasi & Performa

| Komponen | Spesifikasi Target |
| :--- | :--- |
| **Sistem Operasi** | Windows 10 (1809 ke atas) atau Windows 11 (64-bit / 32-bit) |
| **Prosesor** | Intel Celeron (seri N3000/N4000/N5000) / AMD Athlon Silver |
| **RAM** | 4 GB (Target: `< 180–250 MB` saat idle, `< 600 MB` untuk 5 tab + 1 YouTube) |
| **GPU** | Integrated Intel HD / UHD Graphics (DXVA2 / D3D11) |
| **Ukuran Installer** | `< 25 MB` (memanfaatkan WebView2 Evergreen Bootstrapper) |

---

## Pengembangan Lokal

Prasyarat: **Node.js 20+**

```bash
# 1. Pasang dependensi
npm install

# 2. Jalankan server pengembangan di http://localhost:3000
npm run dev

# 3. Verifikasi tipe TypeScript & unit test logika memori
npm run lint
npx --yes tsx --test src/engine/browserModel.test.ts

# 4. Build produksi web (output ke folder dist/)
npm run build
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
   - Centang **Create GitHub Release** jika ingin langsung memublikasikan ke halaman **Releases** (jika tidak dicentang, file `.exe` dan `.msi` tetap tersedia di bagian **Artifacts** pada hasil run workflow).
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
│   └── release-windows.yml      # GitHub Actions untuk build & release .exe dan .msi
├── src/
│   ├── components/              # Shell browser (TabStrip, NavToolbar, BookmarkBar, PiP) & halaman uji
│   ├── engine/                  # Logika murni tab, memori RAM/CPU, dan unit test (node:test)
│   └── App.tsx
├── windows/
│   ├── FNBrowser.Host/          # Proyek C# .NET 8 + WebView2 Runtime host ringan
│   └── installer/               # Skrip Inno Setup (.iss) & WiX Toolset (.wxs)
├── package.json
└── README.md
```

---

## Lisensi

Apache-2.0
