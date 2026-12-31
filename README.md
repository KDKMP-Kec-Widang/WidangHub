# Widang Hub POS

## 1. Coba dulu (mode demo)
Unggah semua file ke repository GitHub, lalu Settings > Pages > Deploy from a branch > main.
Admin `admin` / `123456`, SPV `kasir1` s.d. `kasir3` / `111111`. SPV mengelola cabangnya sendiri; admin melihat laporan semua cabang, mengubah harga, dan membuat akun.

## 2. Sambungkan ke Google Sheets
1. Buat Spreadsheet baru, buka Extensions > Apps Script.
2. Isi `Code.gs` dengan file Code.gs. Tambah file script `Core` dan isi dengan core.js.
3. Jalankan fungsi `setup` satu kali (beri izin). PIN admin acak muncul di Execution log. Database mulai kosong: masuk sebagai admin, tambah desa di menu Cabang.
4. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone.
5. Salin URL ke `const API=''` di app.js, unggah ulang.
6. Jangan bagikan spreadsheet ke siapa pun selain pengelola.

Bila core.js atau Code.gs diubah: Deploy > Manage deployments > New version.

## Catatan
- Aplikasi butuh internet untuk bertransaksi.
- Scanner fisik (USB/Bluetooth mode keyboard): klik kolom cari, lalu pindai.
- Backend sementara: data dibaca penuh tiap permintaan, jadi akan melambat saat transaksi sudah ribuan. Rencanakan pindah ke database sungguhan.
- PIN tersimpan sebagai teks biasa di sheet.

## Memindahkan data lama
1. Di aplikasi lama, unduh CSV pelanggan dan transaksi per gerai.
2. Masuk sebagai admin, pilih desa, lalu Pelanggan > Impor pelanggan.
3. Buat aturan di menu Jatah (nama produk harus sama persis), lalu Impor riwayat jatah.
4. Matikan deployment Apps Script lama setelah data dicek.

**Jangan pernah mengunggah file CSV data warga ke GitHub.**
