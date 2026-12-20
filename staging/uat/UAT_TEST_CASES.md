# Lembar Pengujian UAT (User Acceptance Testing) — ASMA Staging

Dokumen ini digunakan sebagai panduan eksekusi pengujian dan bukti UAT pada website **Staging ASMA** sebelum promosi ke lingkungan Production.

## Informasi Pengujian

| Field | Isi |
| :--- | :--- |
| **Nama Aplikasi** | ASMA (Sistem Aspirasi Mahasiswa FST UIN Jakarta) |
| **Lingkungan** | Staging (Cloud Online) |
| **URL Staging** | *(Isi setelah deploy online)* |
| **Tanggal Pengujian** | *(Isi tanggal pelaksanaan UAT)* |
| **Penguji (Tester)** | *(Nama anggota kelompok / perwakilan pengguna)* |

## Prasyarat Sebelum UAT

1. Endpoint `/api/health` mengembalikan `"status": "ok"` dan `"database": "connected"`.
2. Banner kuning **LINGKUNGAN STAGING & UAT** tampil di bagian atas halaman.
3. Database Staging telah di-seed (`npm run staging:setup`) sehingga akun uji untuk Mahasiswa, Akademisi (Jurusan, Fakultas, Universitas), dan Admin tersedia.

## Daftar Skenario Uji UAT

### A. Publik (Tanpa Login)

| ID | Fitur | Langkah Uji | Hasil yang Diharapkan | Status (Pass/Fail) | Catatan / Bukti |
| :--- | :--- | :--- | :--- | :--- | :--- |
| UAT-01 | Landing Page & Banner Staging | Buka URL utama Staging di browser | Halaman tampil responsif, judul tab diawali `[STAGING]`, banner Staging tampil jelas | [ ] | |
| UAT-02 | Pelacakan Tiket Publik (`/lacak`) | Masukkan kode tiket `ASP-YYYY-XXXXXX` yang valid dari data seed | Status aspirasi, timeline log, dan respon tampil tanpa perlu login | [ ] | |
| UAT-03 | Pelacakan Tiket Tidak Valid | Masukkan kode tiket acak `ASP-9999-000000` | Sistem menampilkan pesan tiket tidak ditemukan tanpa error server (500) | [ ] | |

### B. Autentikasi & Kebijakan Keamanan

| ID | Fitur | Langkah Uji | Hasil yang Diharapkan | Status (Pass/Fail) | Catatan / Bukti |
| :--- | :--- | :--- | :--- | :--- | :--- |
| UAT-04 | Login Akun Valid | Login menggunakan akun Mahasiswa demo | Redirect ke dashboard Mahasiswa, cookie sesi aktif | [ ] | |
| UAT-05 | Penegakan Password Default | Login pertama kali dengan password default `Uin<NIM>` | Muncul prompt ubah password dengan validasi 6 kriteria real-time; opsi "Nanti" berfungsi | [ ] | |
| UAT-06 | Proteksi Brute-Force | Masukkan password salah berulang kali (> 10x dalam 5 menit) | Sistem memblokir sementara dengan respons HTTP 429 dan pesan rate-limit | [ ] | |
| UAT-07 | Proteksi RBAC & Anti-IDOR | Saat login sebagai Mahasiswa, coba akses `/dashboard/admin` atau hapus tiket milik mahasiswa lain | Akses ditolak (redirect / 403 Forbidden) | [ ] | |

### C. Mahasiswa (Pelapor)

| ID | Fitur | Langkah Uji | Hasil yang Diharapkan | Status (Pass/Fail) | Catatan / Bukti |
| :--- | :--- | :--- | :--- | :--- | :--- |
| UAT-08 | Ajukan Aspirasi Transparan | Isi formulir 2 langkah dengan mode **Pakai Nama Saya**, lampirkan foto JPG/PNG (< 4MB) | Tiket `ASP-YYYY-XXXXXX` terbit, lampiran tersimpan di Supabase Storage Staging, muncul di dashboard | [ ] | |
| UAT-09 | Ajukan Aspirasi Anonim | Isi formulir 2 langkah dengan mode **Kirim Anonim** | Tiket terbit; saat dilihat oleh Akademisi, nama & NIM tersensor menjadi Anonim | [ ] | |
| UAT-10 | Validasi File Upload | Coba unggah file bukan JPG/PNG/PDF/WEBP (misal `.txt` diubah ekstensi jadi `.jpg`) | Server menolak file berdasarkan pengecekan magic bytes | [ ] | |
| UAT-11 | Hapus Aspirasi Mandiri | Hapus salah satu aspirasi milik sendiri dari dashboard Mahasiswa | Modal konfirmasi muncul, data & lampiran terhapus dari database dan storage | [ ] | |

### D. Akademisi (Jurusan / Fakultas / Universitas)

| ID | Fitur | Langkah Uji | Hasil yang Diharapkan | Status (Pass/Fail) | Catatan / Bukti |
| :--- | :--- | :--- | :--- | :--- | :--- |
| UAT-12 | Filter Scope Wewenang | Login sebagai Akademisi tingkat Jurusan | Hanya aspirasi dengan `target_level = JURUSAN` yang dapat dikelola | [ ] | |
| UAT-13 | Disposisi Berjenjang | Alihkan aspirasi dari `JURUSAN` ke `FAKULTAS` disertai catatan disposisi | Status berubah menjadi `DIALIHKAN`, `DispositionLog` tercatat, tiket muncul di dashboard Fakultas | [ ] | |
| UAT-14 | Update Status & Tanggapan Resmi | Ubah status ke `DIPROSES` lalu `SELESAI` dengan tanggapan resmi | `StatusLog` dan `Response` tersimpan, terlihat secara real-time di dashboard Mahasiswa dan `/lacak` | [ ] | |

### E. Administrator Pusat

| ID | Fitur | Langkah Uji | Hasil yang Diharapkan | Status (Pass/Fail) | Catatan / Bukti |
| :--- | :--- | :--- | :--- | :--- | :--- |
| UAT-15 | Statistik Global | Login sebagai Admin dan buka dashboard | Total aspirasi, rasio tindak lanjut, dan status penyelesaian sesuai data DB Staging | [ ] | |
| UAT-16 | CRUD Pengguna | Tambah 1 pengguna baru (uji juga validasi NIM duplikat), reset password ke default, lalu hapus pengguna tersebut | Pesan error duplikat tampil di dalam modal, reset password berhasil, pengguna baru bisa login dengan password default, dan terhapus bersih | [ ] | |
| UAT-17 | Bulk Import CSV | Unggah file CSV berisi 3 data pengguna valid + 1 baris duplikat/tidak valid | Preview memisahkan baris valid & invalid dengan tepat; impor hanya memasukkan baris valid | [ ] | |

## Tanda Tangan Persetujuan UAT

| Peran | Nama | Tanggal | Keputusan (Diterima / Revisi) |
| :--- | :--- | :--- | :--- |
| Lead Developer | | | |
| QA / Tester | | | |
| Perwakilan Pengguna | | | |
