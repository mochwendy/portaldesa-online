# CLAUDE.md — Arsitektur & Aturan Kerja Proyek SIMDESTA

## 1. ATURAN KERAS DEPLOYMENT (WAJIB DIPATUHI)
- **ZONA KERJA LOKAL ONLY:** Seluruh pengembangan kode, pengujian, dan build (`npm run build`) WAJIB dilakukan HANYA di lingkungan lokal (`/Users/macpro-2014/Documents/simdesta_portaldesa_online_v2/Code` pada `localhost:5173`).
- **DILARANG MENYENTUH CLOUDFLARE WORKERS:** Dilarang keras menjalankan perintah `wrangler deploy`, mengubah konfigurasi staging (`simdesta-premium`), maupun production (`portal-tagogapu`) tanpa izin eksplisit dari pemilik proyek.

## 2. ARSITEKTUR MULTI-TENANT & MASTER DATA KEMENDAGRI
- **Standar App ID Klien:** Menggunakan 10 digit Kode Wilayah Administrasi Pemerintahan Kemendagri tanpa titik (contoh: `3217082005` untuk Desa Tagog Apu, `3217082001` untuk Desa Kertamulya), selain ID legacy bawaan (`default` dan `tagogapu`).
- **Komponen Utama Manajemen Klien & Master Desa:**
  - `src/pages/admin/ManajemenModulAdmin.jsx`: Pengelolaan klien multi-tenant, pilihan paket (`Basic`, `Medium`, `Premium`, `Mode Custom`), dan sakelar 18 modul.
  - `src/components/admin/MasterDesaReferensiDialog.jsx` & `src/data/masterDesaKemendagri.js`: Pencarian, referensi, serta fitur Export/Import CSV & XLSX kode desa Kemendagri.
  - `supabase/migrations/20260304_master_desa_kemendagri.sql`: Skema tabel referensi `master_desa_kemendagri`.
- **Sinkronisasi Modul Aktif:** Pengaturan modul per `app_id` disimpan di `WebsiteSetting` dan langsung mengontrol tampilan Sidebar Admin, Dashboard Admin, Navbar/Beranda Portal Publik, serta Route Guard.

## 3. ARSITEKTUR RBAC 7 GRUP RESMI (TANPA HIERARKI)
- **Kode Grup Valid (Hanya 7):** `SU`, `ADM`, `KADES`, `SEKDES`, `STAF`, `WARGA`, `GUEST` (dilarang menggunakan kode lama seperti `ADMDES` atau `SUPERUSER`).
- **Tanpa Struktur Hierarki:** Hak akses ditentukan murni dari irisan (**Intersection**) antara jatah paket modul klien (`active_modules` per `app_id`) dan matriks izin grup (`Group Permissions`), bukan perbandingan level jabatan.
- **Hak Akses Khusus `SU`:** Grup `SU` (Pemilik Aplikasi / Super Admin) memiliki akses penuh ke seluruh modul aktif pada klien terkait dan satu-satunya grup yang dapat mengakses menu **Manajemen Klien**.

## 4. STANDAR BACKEND, STORAGE, & WHATSAPP GATEWAY
- **Kontrak Adapter Supabase (`src/api/supabaseAdapter.js`):** Seluruh metode CRUD (`create`, `update`, `list`, `filter`) wajib mengembalikan format standar `{ data, error }`.
- **Storage Buckets Supabase (Public):** `aspirasi-bukti`, `realisasi`, `surat-pdf`, dan `umkm`.
- **Notifikasi WhatsApp Otomatis (`src/lib/whatsappService.js` & `src/lib/whatsapp.js`):**
  - Menggunakan WhatsApp Gateway otomatis (`Custom` endpoint) untuk pengajuan/status Layanan Surat serta pengajuan/tanggapan Aspirasi Warga.
  - Penamaan desa pada seluruh template pesan WA wajib memakai helper `resolveNamaDesa()` dari `src/lib/websiteSettings.js` dengan fallback `"SIMDESTA"` (menghasilkan `"Desa SIMDESTA"` jika nama instansi belum diisi).

## 5. PROTOKOL HEMAT TOKEN & ANTI-TIMEOUT
- Jangan mencetak ulang isi file kode yang panjang di dalam respons teks chat; tulis perubahan langsung ke file target dan laporkan ringkasan singkat beserta hasil verifikasi `npm run build`.

## 6. ROADMAP V1.6 — LANDING PAGE PEMASARAN SAAS SIMDESTA
- Target berikutnya: Membangun *Landing Page* pemasaran resmi SIMDESTA (terinspirasi struktur `kolabo.id`: Hero CTA Demo & WA, Katalog 18 Modul, Tabel Perbandingan Paket Basic/Medium/Premium/Custom, Patch Notes, dan Registrasi Demo berbasis Kode Desa Kemendagri 10 digit dari tabel `master_desa_kemendagri`).
- Routing domain utama (`portaldesa.online` tanpa `app_id` klien spesifik) akan diarahkan ke Landing Page Marketing SIMDESTA, sedangkan subdomain desa atau parameter `?app_id=` merender Portal Publik Desa terkait.
