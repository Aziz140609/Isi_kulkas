# Rancangan Aplikasi: Isi Kulkas

**Tagline:** masak dari apa yang ada
**Platform:** Google Apps Script (web app, akses via browser, publik)
**Bahasa:** Indonesia (UI + konten resep, hasil translate)

---

## 1. Ringkasan Konsep

Isi Kulkas adalah web app yang membantu user menemukan resep masakan berdasarkan bahan yang sudah mereka punya di rumah. User input bahan, app mencari resep yang cocok lewat Spoonacular API, lalu menampilkan hasil dalam bentuk kartu yang bisa disimpan sebagai favorit.

### Vibe visual
Warm & homey — palet warna terracotta/oranye dan krem, terkesan hangat seperti dapur rumahan.

---

## 2. Fitur Utama

- Input bahan: ketik manual (tag system) + pilih dari daftar bahan umum
- Filter: Vegetarian, Halal, Pedas / Tidak Pedas
- Cari resep berdasarkan bahan yang dimiliki (Spoonacular `findByIngredients`)
- Info nutrisi lengkap: kalori, protein, lemak, karbohidrat
- Save / unsave resep favorit (ikon hati di kartu ATAU tombol besar di modal detail)
- Translate otomatis Inggris → Indonesia (nama resep, instruksi) pakai `LanguageApp` bawaan GAS — gratis, tanpa API key tambahan
- Setiap user (device) punya daftar tersimpan sendiri-sendiri, tanpa perlu login

### Daftar bahan umum (quick-pick)
Telur, ayam, garam, bawang putih, bawang merah, nasi, tahu, tempe, cabai, tomat, minyak goreng, gula, kecap manis, daun bawang, wortel

---

## 3. Struktur Halaman & Navigasi

Total **2 halaman** + **1 modal** (modal bukan halaman ketiga — ia adalah `<div>` yang di-show/hide dengan JS di atas halaman yang sedang aktif, bukan reload atau pindah URL).

### Halaman 1 — Cari Resep
1. Header: nama app + tagline
2. Tab nav (switch ke Halaman 2, tanpa reload)
3. Input bahan (tag system + quick-pick chip)
4. Filter (Vegetarian / Halal / Pedas)
5. Tombol "Cari resep"
6. Grid kartu hasil pencarian (2 kolom mobile, 4 kolom desktop — Tailwind responsive)
7. Tiap kartu: foto (jika ada dari API), nama resep, badge status bahan ("kurang X bahan" / "bahan lengkap"), ikon hati quick-save

### Halaman 2 — Resep Tersimpan
1. Tab nav yang sama
2. Grid kartu resep tersimpan **milik device ini saja** (difilter berdasarkan `device_id`)
3. Tiap kartu: tombol hapus langsung, info "disimpan X hari lalu"
4. Empty state jika belum ada resep tersimpan

### Modal Detail Resep (popup di atas halaman aktif)
Layout: single scroll, urutan dari atas ke bawah:
1. Foto besar + tombol close (X)
2. Judul resep + badge status bahan
3. Metric card nutrisi (4 kolom: kalori, protein, lemak, karbo)
4. Daftar bahan (centang hijau = punya, ikon keranjang = belum punya)
5. Langkah masak (numbered list)
6. Tombol "Simpan resep" besar di bawah

---

## 4. Layout Responsif

Menggunakan **1 struktur HTML adaptive** dengan Tailwind breakpoints (bukan 2 layout terpisah untuk mobile/desktop):
- Grid kartu: `grid-cols-2 md:grid-cols-4`
- Modal: full-width di mobile, max-width terpusat di desktop
- Tailwind di-load via CDN (`<script src="https://cdn.tailwindcss.com">`) — tidak butuh build tools

---

## 5. Data & Penyimpanan

- **Tidak ada sistem login.**
- Setiap browser/device otomatis mendapat **device ID unik** (generate random, disimpan di `localStorage`) saat pertama kali membuka app.
- Semua resep tersimpan ditulis ke **satu Google Sheet bersama**, tapi tiap device hanya melihat & bisa menghapus resep dengan `device_id` miliknya sendiri.
- Siapapun tetap bisa menyimpan resep baru (tidak butuh device ID untuk browsing/cari resep, hanya untuk fitur simpan).

### Struktur kolom Google Sheet
```
id | judul | gambar | bahan | nutrisi | instruksi | filter | tanggal_save | device_id
```

### Catatan konsekuensi (disepakati)
- Karena data bersama dan publik, tetap ada risiko kecil penyalahgunaan (spam save). Ini diterima sebagai trade-off untuk kesederhanaan.

---

## 6. Struktur Folder Project

Google Apps Script tidak punya folder beneran (semua file "flat" dalam satu project), tapi penamaan file tetap harus rapi dan konsisten:

```
Isi Kulkas (GAS Project)
│
├── Code.gs              → semua fungsi backend (Bagian 7)
│
├── Index.html            → kerangka utama, isi Halaman 1 + Halaman 2 + Modal
│                           (dipanggil oleh doGet)
│
├── Style.html             → semua CSS/Tailwind config tambahan
│                           (di-include ke Index.html lewat <?!= include('Style') ?>)
│
├── ScriptHalaman1.html    → JS khusus logic Halaman 1
│                           (input bahan, filter, cari, render kartu hasil)
│
├── ScriptHalaman2.html    → JS khusus logic Halaman 2
│                           (render saved, hapus, filter by device_id)
│
├── ScriptModal.html       → JS khusus logic modal detail
│                           (buka/tutup modal, render detail resep)
│
└── ScriptShared.html      → JS yang dipakai bersama semua halaman
                            (device ID generator, helper format angka,
                            helper panggil google.script.run, dll)
```

### Aturan penamaan & organisasi
- Semua file `.html` yang berisi `<script>` diberi prefix `Script` biar gampang dibedain dari file HTML struktural (`Index.html`, `Style.html`)
- Satu file `.gs` saja (`Code.gs`) — jangan pecah jadi banyak file backend kecuali project sudah berkembang jauh lebih besar dari rancangan ini
- Include file lain ke `Index.html` pakai pola:
  ```html
  <?!= include('Style'); ?>
  <?!= include('ScriptShared'); ?>
  <?!= include('ScriptHalaman1'); ?>
  <?!= include('ScriptHalaman2'); ?>
  <?!= include('ScriptModal'); ?>
  ```
  dengan fungsi bantu di `Code.gs`:
  ```javascript
  function include(filename) {
    return HtmlService.createHtmlOutputFromFile(filename).getContent();
  }
  ```
- Urutan include penting: `Style` dan `ScriptShared` duluan (karena dipakai file lain), baru diikuti script per-halaman

---

## 7. Alur Kerja & Struktur Fungsi Backend (Code.gs)

Urutan pengerjaan (step by step):

### Step 1 — Setup project
- Buat file: `Code.gs` (backend), `Index.html` (halaman utama, isi semua section: Halaman 1, Halaman 2, modal), gunakan `<style>` dan `<script>` inline atau file terpisah yang di-`include()`

### Step 2 — Setup Google Sheet
- Buat spreadsheet baru dengan kolom sesuai struktur di atas (Bagian 5)

### Step 3 — Fungsi backend inti

**`doGet(e)`**
Fungsi wajib GAS, dipanggil saat web app pertama dibuka. Return HTML halaman utama.

**`cariResep(bahan, filter)`**
- Input: array bahan, object filter
- Sebelum manggil API: cek `CacheService` (key = kombinasi bahan+filter). Jika ada cache valid (< 1 jam), pakai itu.
- Jika tidak ada cache: panggil Spoonacular `findByIngredients`, filter hasil sesuai diet, simpan ke cache
- Output: array resep (judul, gambar, id, badge status bahan)
- Jika API gagal: return object error dengan tipe (`quota_habis` / `network_error`) agar frontend tahu pesan mana yang ditampilkan

**`ambilDetailResep(id)`**
- Input: ID resep Spoonacular
- Panggil endpoint detail, ambil bahan lengkap + nutrisi + instruksi
- Panggil `terjemahkanTeks()` untuk translate teks (bukan angka nutrisi)
- Output: object detail lengkap untuk modal

**`terjemahkanTeks(teks)`**
- Input: string bahasa Inggris
- Proses: `LanguageApp.translate(teks, "en", "id")`
- Output: string bahasa Indonesia
- Hanya dipanggil dari dalam `ambilDetailResep`, bukan langsung dari frontend

**`simpanResep(dataResep, deviceId)`**
- Cek dulu: apakah kombinasi id resep + deviceId sudah ada di Sheet (hindari duplikat)
- Jika belum ada: tulis baris baru
- Output: konfirmasi sukses/gagal

**`ambilResepTersimpan(deviceId)`**
- Baca Sheet, filter baris yang `device_id`-nya cocok
- Output: array resep tersimpan milik device tersebut

**`hapusResepTersimpan(id, deviceId)`**
- Cari baris dengan id + deviceId yang cocok, hapus barisnya
- (Device lain tidak bisa hapus resep yang bukan miliknya)

### Step 4 — Frontend Halaman 1
Form input bahan (tag + quick-pick) + filter + tombol cari + grid hasil + ikon hati quick-save

### Step 5 — Frontend Halaman 2
Grid saved (query berdasar device ID dari localStorage) + tombol hapus per kartu + empty state

### Step 6 — Modal detail
Struktur single-scroll sesuai Bagian 3, dipanggil lewat `google.script.run` ke `ambilDetailResep()`

### Step 7 — Styling
Tailwind CDN, palet warna warm/homey, responsive sesuai Bagian 4

### Step 8 — Koneksi Spoonacular API key
API key ditulis langsung di `Code.gs` (backend), **tidak** boleh muncul di file HTML/frontend manapun

### Step 9 — Device ID system
Script kecil di frontend: cek localStorage, jika belum ada generate ID random dan simpan. ID ini dikirim ke backend setiap kali memanggil `simpanResep` / `ambilResepTersimpan` / `hapusResepTersimpan`

### Step 10 — Error handling
Implementasi sesuai skenario di Bagian 7

### Step 11 — Testing alur lengkap
Dari input bahan → hasil pencarian → buka modal → simpan → cek muncul di Halaman 2 → hapus

---

## 8. Error Handling

| Skenario | Penanganan |
|---|---|
| Input bahan kosong saat klik "Cari" | Peringatan di bawah input: "Isi minimal 1 bahan dulu ya" + border merah sebentar. Tidak boleh lanjut memanggil API. |
| Hasil pencarian kosong (tidak ada resep cocok) | Teks + ikon ramah, misal: "Belum nemu resep yang cocok, coba tambah bahan lain atau kurangi filter" |
| Kuota API harian habis (error 402) | Pesan spesifik: "Kuota pencarian resep hari ini udah habis. Coba lagi besok ya!" — tanpa tombol "coba lagi" |
| Error jaringan/koneksi/timeout | Pesan: "Gagal terhubung, coba lagi" + tombol "Coba lagi" |

---

## 9. Larangan untuk AI (Development Constraints)

1. **API key** boleh ditulis langsung di `Code.gs` (backend), tapi **dilarang keras** muncul di file HTML/JS frontend manapun.
2. **Dilarang mengarang/generate resep sendiri** jika Spoonacular API gagal atau kuota habis — harus tampilkan pesan error yang jujur ke user, bukan data palsu.
3. **Boleh menggunakan Tailwind** (via CDN), tapi **dilarang menggunakan React, Vue, atau framework JS berat lain** — GAS tidak mendukung build tools.
4. **Dilarang menambah fitur di luar yang disepakati** dalam dokumen ini (misalnya sistem login) tanpa didiskusikan terlebih dahulu.
5. **Wajib ada validasi input** — jika user klik "Cari" tanpa mengisi bahan, harus muncul peringatan, tidak boleh lanjut memanggil API dengan input kosong.
6. **Angka nutrisi/kalori tidak boleh diubah** saat proses translate — hanya teks (nama resep, instruksi) yang diterjemahkan, angka harus tetap identik dengan data asli dari API.

---

## 10. Deployment

- **Execute as:** Me (pemilik script) — agar Sheet & API key tetap bisa diakses oleh siapapun yang membuka app
- **Who has access:** Anyone — app bersifat publik, bisa diakses siapapun yang punya link, tanpa perlu akun Google
