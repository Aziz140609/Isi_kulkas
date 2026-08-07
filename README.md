# 🍲 Isi Kulkas

**Masak dari apa yang ada.**

Isi Kulkas adalah aplikasi web yang membantu kamu menemukan resep masakan berdasarkan bahan-bahan yang sudah ada di rumah — atau kalau kamu sudah tahu masakan spesifik yang ingin dibuat, tinggal ketik namanya. Tidak perlu bingung lagi mau masak apa, dan tidak perlu belanja bahan yang sebenarnya tidak dibutuhkan.

---

## ✨ Kenapa Isi Kulkas?

Sering kali kita punya beberapa bahan di kulkas tapi bingung mau dimasak jadi apa. Di sisi lain, kadang kita sudah tahu ingin masak apa (misalnya rendang) tapi butuh resep dan takaran yang jelas. Isi Kulkas menjawab dua kebutuhan itu sekaligus dalam satu aplikasi sederhana — lengkap dengan info nutrisi dan instruksi langkah demi langkah dalam Bahasa Indonesia.

---

## 🎬 Video Demo

Tonton video demo aplikasi di bawah ini:

[![Video Demo Isi Kulkas](https://img.youtube.com/vi/aelWEOLb4Bw/0.jpg)](https://youtu.be/aelWEOLb4Bw)

---

## 🖥️ Tampilan & Cara Kerja

### 1. Halaman Utama

Begitu dibuka, kamu akan disambut tampilan hangat bertema dapur dengan dua mode pencarian yang bisa dipilih di bagian atas: **Dari Bahan** atau **Dari Nama Makanan**.

![Tampilan awal](screenshots/01-tampilan-awal.png)

### 2. Masukkan Bahan yang Kamu Punya

Di mode **Dari Bahan**, ketik bahan satu per satu (atau pilih dari daftar bahan umum yang sudah disediakan seperti telur, ayam, bawang putih, dll). Kamu juga bisa mengaktifkan filter Vegetarian, Halal, atau Pedas sesuai kebutuhan.

![Input bahan](screenshots/02-input-bahan.png)

### 3. Rekomendasi Resep Muncul Otomatis

Begitu bahan atau filter diubah, hasil resep langsung diperbarui secara otomatis — tidak perlu klik tombol cari. Setiap kartu resep menampilkan foto, nama masakan, dan status bahan: apakah bisa langsung dimasak dengan bahan yang ada, atau masih perlu membeli beberapa bahan tambahan.

![Rekomendasi resep](screenshots/03-rekomendasi-resep.png)

### 4. Lihat Detail Resep

Klik salah satu kartu resep untuk membuka tampilan detail lengkap, termasuk foto besar dan ringkasan informasi nutrisi (kalori, protein, lemak, karbohidrat).

![Detail resep](screenshots/04-detail-resep.png)

### 5. Bahan Lengkap & Langkah Memasak

Scroll ke bawah pada tampilan detail untuk melihat daftar bahan lengkap — bahan yang sudah kamu punya ditandai berbeda dari yang belum — beserta langkah-langkah memasak yang jelas dan berurutan.

![Detail bahan dan langkah memasak](screenshots/05-detail-bahan-langkah.png)

### 6. Simpan Resep Favorit

Suka dengan resepnya? Tinggal tekan tombol simpan (ikon hati) — baik langsung dari kartu resep maupun dari halaman detail — supaya bisa dibuka lagi kapan saja tanpa perlu mencari ulang.

![Tombol simpan resep](screenshots/06-tombol-simpan.png)

### 7. Akses Resep yang Sudah Disimpan

Semua resep yang pernah disimpan bisa dilihat di halaman **Tersimpan**, lengkap dengan keterangan kapan disimpan. Resep yang tidak lagi diinginkan bisa dihapus langsung dari sini.

![Resep tersimpan](screenshots/07-resep-tersimpan.png)

---

## 🧩 Fitur Utama

| Fitur | Penjelasan |
|---|---|
| 🔍 **Dua mode pencarian** | Cari resep dari bahan yang dipunya, atau dari nama makanan spesifik |
| ⚡ **Pencarian otomatis (live search)** | Hasil resep langsung update setiap kali bahan/filter/kata kunci diubah |
| 🥦 **Filter diet** | Vegetarian, Halal, dan Pedas — khusus mode pencarian dari bahan |
| 🍽️ **Info nutrisi lengkap** | Kalori, protein, lemak, dan karbohidrat untuk setiap resep |
| ✅ **Penanda bahan** | Menampilkan bahan mana yang sudah kamu punya dan mana yang masih perlu dibeli |
| ❤️ **Simpan resep favorit** | Tanpa perlu membuat akun atau login |
| 🗂️ **Halaman resep tersimpan** | Kumpulan resep favoritmu tersimpan rapi, bisa dihapus kapan saja |
| 🇮🇩 **Bahasa Indonesia** | Semua tampilan dan konten resep sudah diterjemahkan otomatis |

---

## 🛠️ Cara Kerja di Balik Layar

- **Data resep** diambil dari [Spoonacular API](https://spoonacular.com/food-api), sumber data resep global yang lengkap dengan info nutrisi.
- **Terjemahan** ke Bahasa Indonesia dilakukan otomatis menggunakan layanan bawaan Google (`LanguageApp`) — bahan yang kamu ketik juga diterjemahkan ke Bahasa Inggris di balik layar sebelum dicocokkan, supaya hasil pencariannya akurat.
- **Penyimpanan resep favorit** menggunakan Google Sheet sebagai penyimpanan data, tanpa perlu sistem login. Setiap perangkat/browser punya "tanda pengenal" sendiri secara otomatis, sehingga resep yang kamu simpan tidak akan tercampur dengan milik orang lain.
- Aplikasi ini dibangun di atas **Google Apps Script**, sehingga bisa diakses langsung lewat browser tanpa instalasi apapun.

---

## 📝 Catatan

- Karena mengandalkan API pihak ketiga dengan kuota gratis, ada kemungkinan pencarian resep tidak bisa dilakukan jika kuota harian sudah habis — aplikasi akan memberi tahu dengan jelas jika ini terjadi.
- Aplikasi ini bersifat publik dan tidak memerlukan login, sehingga cocok digunakan untuk keperluan personal maupun berbagi dengan keluarga/teman.
