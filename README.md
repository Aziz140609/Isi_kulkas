# Isi Kulkas

Aplikasi pencari resep masakan berbasis Google Apps Script — menemukan resep dari bahan yang sudah ada di rumah, atau langsung cari berdasarkan nama makanan. Lengkap dengan info nutrisi, langkah memasak, dan fitur simpan resep favorit.

## Tech Stack

- Google Apps Script
- Google Sheets (database resep tersimpan)
- Spoonacular API (data resep global)
- LanguageApp / Google Translate API (translate otomatis EN → ID)
- HTML, CSS (Tailwind CDN), JavaScript

## Screenshot

![Tampilan Awal](./screenshots/01-tampilan-awal.png)
![Input Bahan](./screenshots/02-input-bahan.png)
![Rekomendasi Resep](./screenshots/03-rekomendasi-resep.png)
![Detail Resep](./screenshots/04-detail-resep.png)
![Bahan & Langkah Masak](./screenshots/05-detail-bahan-langkah.png)
![Tombol Simpan](./screenshots/06-tombol-simpan.png)
![Resep Tersimpan](./screenshots/07-resep-tersimpan.png)

## Cara Menjalankan

1. Buka [Google Apps Script Editor](https://script.google.com)
2. Clone atau impor project ini menggunakan [clasp](https://github.com/nicell/clasp):
   ```bash
   npm install -g @nicell/clasp
   git clone https://github.com/USERNAME/isi-kulkas.git
   cd isi-kulkas
   clasp push
   ```
3. Buat Google Sheets baru, salin **Sheet ID** dari URL
4. Buka file `Code.gs`, ganti nilai `SPREADSHEET_ID` dengan Sheet ID milikmu
5. Jalankan fungsi `setupSheet()` sekali untuk membuat header kolom
6. Deploy sebagai Web App: **Deploy > New Deployment > Web App**
   - Execute as: **Me**
   - Who has access: **Anyone**
7. Akses URL yang diberikan untuk membuka aplikasi

## Demo Live

[Coba aplikasi di sini](https://script.google.com/macros/s/AKfycbylNBq3EhvOqXz_5vvZ5UoXlFBSX8PO0ybm3hhI/dev)

## Portofolio Lengkap

Lihat detail lengkap project ini, termasuk Jurnal Keputusan dan hasil penilaian industri di [Edusoft Portfolio](https://portfolio.edusoftcenter.com/projects/isi-kulkas)
