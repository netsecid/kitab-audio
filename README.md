# Kitab Audio — Katalog Audio Gear 📱

Katalog & tier-list **audio gear** mobile-first, dibuat dari spreadsheet **Kitab Audio**
oleh **[Fernanda Gunsan](https://www.instagram.com/fernandagunsan/)** (`@fernandagunsan`).

- ✅ **100% statis** — tanpa login, tanpa backend, tanpa database, tanpa tracking.
- 🏠 **Homepage** — tile kategori untuk masuk cepat ke katalog (TWS, IEM, Kabel, DAC, dst).
- 🔍 **Cari + filter** — nama produk, kategori, tier (S/A/B/C/D/E), rentang harga,
  sortir, dan filter spesifik per kategori (driver IEM, chip DAC, tipe headphone, dst).
- 📊 **Skor suara** divisualisasikan (bass, treble, soundstage, timbre, dll).
- 📄 **Pagination** — daftar produk tidak pernah kepanjangan.
- 🌗 **Dark/light toggle** — tema disimpan di perangkat.
- 🔗 **Link afiliasi asli** (Tokopedia / Shopee / TikTok / review / EQ) dipertahankan.
- 🎧 **PWA** — bisa di-install ke layar utama, jalan offline.

> Review **sangat subjektif**. Semua produk sudah dites/coba oleh penulis.
> **Trust your ears.** Data dan review sepenuhnya milik penulis asli.

---

## Struktur

```
kitab-audio/
  data/kitab-audio.xlsx        # sumber (gitignored) — file Excel asli
  scripts/extract.py           # konversi .xlsx → JSON
  src/data/catalogue.json      # hasil ekstraksi (committed, dipakai build)
  src/lib/data.ts              # tipe, helper, konfigurasi facet & ikon kategori
  src/layouts/Layout.astro     # shell: <head>, tema, footer + disclaimer
  src/components/              # App, ProductCard, ProductDetail, TierBadge, ScoreBar, ThemeToggle
  src/pages/                   # index.astro (home), katalog.astro, tentang.astro
  src/styles/global.css        # design system (dark + light theme)
```

**Halaman:** `/` (home, tile kategori) · `/katalog` (cari + filter + pagination) · `/tentang` (glossary).

## Menjalankan lokal

```bash
npm install
npm run dev        # http://localhost:4321
```

## Update data (saat file Excel baru)

1. Taruh file `.xlsx` terbaru ke `data/kitab-audio.xlsx`.
2. **Update tanggal** di `scripts/extract.py` (field `"updated"` di bagian `source`).
3. Jalankan ulang ekstraksi:
   ```bash
   npm run extract
   ```
4. Build / commit perubahan `src/data/catalogue.json`.

> `npm run extract` = `python3 scripts/extract.py`. Butuh Python 3 dengan `openpyxl`
> (`pip install openpyxl`).

## Deploy ke Vercel (gratis)

1. Push repo ini ke GitHub.
2. Di [vercel.com](https://vercel.com), **Import Project** → pilih repo.
3. Vercel mendeteksi Astro otomatis. Klik **Deploy**.

Atau alternatif gratis lain: **Cloudflare Pages** / **Netlify**
(build command: `npm run build`, output dir: `dist`).

## Kredit

Seluruh isi (nama produk, tier, skor, review, link) adalah milik
**Fernanda Gunsan**. Jika kamu terbantu, dukung penulisnya via link afiliasi di
setiap produk atau [Saweria](https://www.instagram.com/fernandagunsan/) di bio IG/TikTok.
