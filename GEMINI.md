# GEMINI.md — Memori Arsitektur & Status Proyek SIMDESTA

**Pemilik Proyek:** Juan  
**Direktori Kerja Utama:** `/Users/macpro-2014/Documents/simdesta_portaldesa_online_v2/Code`  
**Status Lingkungan Aktif:** `LOKAL ONLY` (`http://localhost:5173`)  

---

## 1. ATURAN KERAS DEPLOYMENT (WAJIB DIPATUHI)
- **ZONA KERJA LOKAL ONLY:** Seluruh pengembangan kode, pengujian, dan build (`npm run build`) WAJIB dilakukan HANYA di lingkungan lokal (`/Users/macpro-2014/Documents/simdesta_portaldesa_online_v2/Code`).
- **DILARANG MENYENTUH CLOUDFLARE WORKERS:** Dilarang keras men-deploy atau mengubah Worker Staging (`simdesta-premium`) maupun Worker Production (`portal-tagogapu`) tanpa izin eksplisit dari pemilik proyek.

---

## 2. RIWAYAT MILESTONE & BASELINE TERKINI
- **Production Live (`v1.2`):** Rilis di `portal-tagogapu` dengan kontrak `supabaseAdapter.js` (`{ data, error }`), upload foto bukti Aspirasi Warga ke bucket `aspirasi-bukti`, dan WhatsApp Gateway dinamis (`resolveNamaDesa()` dengan fallback `"SIMDESTA"`).
- **Lokal Milestone (`v1.3-kemendagri-saas`):**
  - Skema tabel `master_desa_kemendagri` (`supabase/migrations/20260304_master_desa_kemendagri.sql`) & data referensi 27 desa Kecamatan Padalarang (`src/data/masterDesaKemendagri.js`).
  - Dialog referensi, pencarian, serta Export/Import CSV & XLSX kode desa Kemendagri (`src/components/admin/MasterDesaReferensiDialog.jsx`).
  - Halaman **Manajemen Klien & Paket Layanan SaaS** (`src/pages/admin/ManajemenModulAdmin.jsx`) dengan deduplikasi dropdown klien, pilihan paket (`Basic`, `Medium`, `Premium`, `Mode Custom`), dan kontrol 18 modul.
- **Lokal Milestone (`v1.3.1-tenant-isolation`):**
  - Isolasi multi-tenant penuh berbasis parameter `?app_id=` (`src/lib/tenantConfig.js`), isolasi query CRUD & `count()` pada `src/api/supabaseAdapter.js`, serta isolasi statistik demografi pada `src/lib/pendudukStats.js`.
  - Terverifikasi: Klien baru **`3217082001` (Desa Kertamulya)** bersih dimulai dari **0 data**, sementara klien eksisting **`default` / `tagogapu` (Desa Tagog Apu)** tetap utuh dan aman.

---

## 3. ARSITEKTUR RBAC 7 GRUP RESMI (TANPA HIERARKI)
- **Kode Grup Valid (Hanya 7):** `SU`, `ADM`, `KADES`, `SEKDES`, `STAF`, `WARGA`, `GUEST` (dilarang menggunakan kode lama seperti `ADMDES` atau `SUPERUSER`).
- **Tanpa Struktur Hierarki:** Hak akses ditentukan murni dari irisan (**Intersection**) antara jatah paket modul klien (`active_modules` per `app_id`) dan matriks izin grup (`Group Permissions`), bukan perbandingan level jabatan.
- **Hak Akses Khusus `SU`:** Grup `SU` (Pemilik Aplikasi) memiliki bypass akses penuh ke seluruh modul aktif klien dan satu-satunya grup yang dapat mengakses menu **Manajemen Klien**.

---

## 4. STANDAR BACKEND, STORAGE, & WHATSAPP GATEWAY
- **Kontrak Adapter Supabase (`src/api/supabaseAdapter.js`):** Seluruh metode (`create`, `update`, `list`, `filter`, `count`) mengembalikan format standar `{ data, error }` serta otomatis menerapkan isolasi `data->>app_id`.
- **Storage Buckets Supabase (Public):** `aspirasi-bukti`, `realisasi`, `surat-pdf`, `umkm`.
- **Template WhatsApp Gateway (`src/lib/whatsappService.js` & `src/lib/whatsapp.js`):** Menggunakan helper `resolveNamaDesa()` dari `src/lib/websiteSettings.js` dengan fallback `"SIMDESTA"`.

---

## 5. AGENDA LANJUTAN
1. **Simulasi Admin Desa (`ADM`) Klien Baru (`3217082001` — Desa Kertamulya):** Pengujian login akun `ADM` terikat ke `app_id = 3217082001`, pengisian Identitas Instansi perdana, dan pembatasan menu sesuai paket klien.
2. **Import Dataset Wilayah Nasional/Jawa Barat Kepmendagri 2025:** Menggunakan fitur Import CSV/XLSX di panel Referensi Kode Desa Kemendagri.
3. **Verifikasi Akhir Multi-Tenant & Persiapan Staging (Hanya Jika Diizinkan).**

- **Database Master Kemendagri Aktif:** Tabel `public.master_desa_kemendagri` beserta RLS SIMDESTA dan fitur Export/Import CSV telah dieksekusi dan terverifikasi di Supabase.

- **Live Deployment Verified (03 Des 2026):** Production `portal-tagogapu` dan Staging `simdesta-premium` (via `wrangler.staging.jsonc`) aktif dan terverifikasi penuh untuk isolasi multi-tenant Desa Kertamulya (`3217082001`) vs Desa Tagog Apu.

---

## 6. ROADMAP V1.6 — LANDING PAGE PEMASARAN SAAS SIMDESTA (REFERENSI: KOLABO.ID)
- **Konsep Utama:** Posisikan SIMDESTA sebagai **"Sistem Operasi Desa Digital Mandiri — Satu Platform untuk Administrasi, Pelayanan Warga, Transparansi Anggaran, & Portal Publik Desa"**.
- **Struktur Halaman Marketing (`/` pada domain utama tanpa `app_id` klien):**
  1. **Hero Section & CTA Instan:** Judul proposisi nilai, pratinjau antarmuka Admin + Portal Publik, tombol **Coba Demo Gratis**, dan tombol **Konsultasi WhatsApp**.
  2. **Perbandingan Masalah vs Solusi Desa:** Perbandingan pengelolaan manual/aplikasi terpisah versus ekosistem terpadu SIMDESTA berbasis **Kode Wilayah Kemendagri 10 Digit** yang siap *go-live* dalam hitungan menit.
  3. **Katalog 18 Modul Terintegrasi:** Daftar interaktif seluruh modul (Kependudukan & LAMPID, Layanan Surat + QR Verifikasi, Transparansi APBDes & Baliho Digital, Musdus & Realisasi Pembangunan, UMKM Desa, Aspirasi Warga, dan WhatsApp Gateway).
  4. **Tabel Paket Layanan SaaS (Basic, Medium, Premium, Custom):** Transparansi fitur tiap paket beserta matriks perbandingan terhadap sistem konvensional.
  5. **Alur Registrasi / Permintaan Demo Mandiri:** Integrasi *autocomplete* Kode Desa Kemendagri 10 digit dari tabel `master_desa_kemendagri` untuk pengajuan aktivasi demo desa baru.
  6. **Riwayat Update (Patch Notes) & Kontak Onboarding:** Catatan rilis versi sistem dan widget kontak langsung tim pendamping desa.
