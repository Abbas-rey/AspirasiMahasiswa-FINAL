# Panduan Deployment & Pengujian Lingkungan Staging (ASMA)

Folder `staging/` ini adalah salinan bersih dan terisolasi dari aplikasi **ASMA** yang sudah dikonfigurasi khusus untuk kebutuhan **Staging, Testing, dan UAT** (banner penanda Staging, pemblokiran SEO `noindex`, endpoint `/api/health`, serta suite Unit Testing).

## 1. Jalankan Unit Testing Lokal

Pastikan menggunakan **Node.js `>= 22.18` (disarankan Node 24)** agar `node --test` dapat menjalankan file `.ts` secara langsung. Sebelum deploy ke server Staging, jalankan pengujian otomatis di dalam folder `staging/`:

```powershell
cd "C:\Users\hp\Documents\antigravity\APIRASI MAHASISWA FINAL\staging"
npm test
```

Pastikan seluruh unit test (`security.test.ts`, `utils.test.ts`, dan `staging-config.test.ts`) berstatus **pass**.

## 2. Siapkan Database & Storage Khusus Staging (Supabase)

Buat **1 project Supabase baru khusus Staging** (jangan gunakan project Supabase milik Production):

1. Ambil connection string PostgreSQL **Session Pooler (port 5432)** untuk `DATABASE_URL` agar `prisma db push` berjalan lancar (saat runtime di Vercel, `src/lib/prisma.ts` otomatis mengonversi `pooler.supabase.com:5432` ke Transaction Pooler port `6543` dengan `?pgbouncer=true`).
2. Buat bucket Storage baru bernama `asma-staging-attachments` (akses sesuai kebutuhan preview lampiran).
3. Catat `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` dari menu *Project Settings -> API*.

## 3. Inisialisasi Skema & Data Dummy UAT

Setel environment variable `DATABASE_URL` ke database Supabase Staging (atau buat file `.env` lokal dari `env.staging.template`), lalu jalankan:

```powershell
npm install
npm run staging:setup
```

Perintah `staging:setup` akan menjalankan:
- `prisma generate`
- `prisma db push` (membuat seluruh tabel di DB Staging)
- `node prisma/seed.js` (mengisi 6 kategori, akun demo Mahasiswa/Akademisi/Admin, dan data aspirasi uji untuk UAT)

## 4. Deploy Online ke Vercel (Branch `staging` Terpisah dari `main`)

1. Pastikan seluruh pembaruan sudah di-push ke branch `staging` pada repository GitHub.
2. Di dashboard Vercel, klik **Add New Project** dan impor repository tersebut.
3. Pada pengaturan **Root Directory**, pilih `staging`.
4. Setelah project dibuat, masuk ke **Settings -> Git -> Production Branch** dan ubah menjadi **`staging`** (agar setiap push ke branch `staging` otomatis men-deploy website Staging, tanpa mengganggu branch `main` milik Production).
5. Isi **Environment Variables** di Vercel sesuai `env.staging.template`:
   - `DATABASE_URL` (Supabase Staging — Session Pooler port `5432`; runtime otomatis naik ke port `6543`)
   - `JWT_SECRET` (buat string acak baru min. 32 karakter, berbeda dari Production)
   - `NEXT_PUBLIC_APP_ENV=staging`
   - `NEXT_PUBLIC_APP_URL` (URL lengkap berawalan `https://` dari domain Vercel Staging Anda)
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET=asma-staging-attachments`
6. Klik **Deploy**.

## 5. Verifikasi Pasca-Deploy (Smoke Test & UAT)

1. Buka `<URL-STAGING>/api/health` dan pastikan respons JSON menunjukkan `"status": "ok"` serta `"database": "connected"`.
2. Buka `<URL-STAGING>/robots.txt` dan pastikan isinya `Disallow: /`, serta `<URL-STAGING>/sitemap.xml` kosong (tidak mencantumkan URL Production).
3. Pastikan banner kuning **LINGKUNGAN STAGING & UAT** tampil di bagian atas halaman.
4. Laksanakan seluruh skenario uji di `uat/UAT_TEST_CASES.md` dan ambil tangkapan layar sebagai lampiran Laporan Staging & Production Requirement.
