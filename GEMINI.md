# GEMINI.md — Memori Arsitektur & Status Proyek SIMDESTA

**Pemilik Proyek:** Juan  
**Direktori Kerja Utama:** `/Users/macpro-2014/Documents/kelola_desa_id/Code`  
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

---

## 7. MILESTONE V1.6 — OFFICIAL WEBSITE & KENDALI PUSAT PENJUALAN (TERVERIFIKASI LOKAL)
- **Halaman Depan Official SIMDESTA (`src/pages/SaasLandingPage.jsx` & `src/components/saas/SaasRolePreviews.jsx`):**
  - Desain *clean light slate & royal blue* selaras dengan Backoffice Kendali Pusat Super User.
  - Pratinjau interaktif 3 ekosistem (*Desktop Backoffice Perangkat Desa*, *Mobile Portal Warga Modern Social + Bottom Navbar Android*, dan *Kendali Multi-Tenant Kabupaten*).
  - Akses demo dikunci melalui formulir permohonan terverifikasi (dengan kolom *Catatan Tambahan*) untuk melindungi keunikan sistem.
- **Kendali Pusat Super User (`SU`) — 5 Menu Terstruktur:**
  1. **Ringkasan Platform (`/admin`)**
  2. **Manajemen Klien & Paket (`/admin/manajemen-modul`)** — Kontrol 18 modul, subdomain, custom domain `.desa.id`, serta isolasi klien **Desa Kertamulya (`3217082001`)** & akun **`ADM`** terverifikasi bersih.
  3. **Permohonan Demo & Mitra (`/admin/permohonan-saas`)** — Manajemen prospek masuk dengan ikon lonceng notifikasi (`SaasLeadNotifications.jsx`) dan tindak lanjut WhatsApp.
  4. **Tagihan, Kontrak & Lisensi (`/admin/tagihan-lisensi`)** — Pencatatan masa aktif langganan Cloud Official & lisensi **On-Premise (Desa & Kabupaten)**.
  5. **Pengaturan Halaman Depan (`/admin/cms-saas`)** — CMS mandiri untuk harga paket, nomor WhatsApp tujuan, dan riwayat rilis (*Patch Notes*).
  6. **Manajemen Mitra Wilayah (`/admin/mitra-wilayah`)** — Pengelolaan jaringan mitra wilayah, kode referral, komisi, dan desa binaan.
  7. **Akun Admin Lintas Klien (`/admin/akun-lintas-klien`)** — Kendali terpusat pembuatan akun `ADM`, reset kata sandi darurat, dan pintasan login per klien desa.
  8. **Sistem Helpdesk Dua Arah (`src/lib/saasHelpdesk.js`):** Menu **Helpdesk & Bantuan (`/admin/helpdesk-klien`)** di setiap tenant desa yang terhubung langsung ke **Tiket Helpdesk Klien (`/admin/helpdesk-pusat`)** di Kendali Pusat Super User untuk balasan solusi dan pelacakan status tiket.
  9. **Suite Lengkap Official & Kendali Pusat (`v1.6-official-suite` — 04 Des 2026):**
     - **Dashboard Official (`/admin`):** Ringkasan KPI bisnis lintas klien, antrean permohonan baru, tiket helpdesk terbuka, dan kontrak jatuh tempo.
     - **Generator Penawaran Resmi (`/admin/proposal-generator`):** Cetak/PDF surat penawaran ber-kop resmi **PT Cinta Karya Kita** (`/logo-pt-ckk.jpeg`).
     - **Verifikasi Lisensi & Mitra (`LicenseVerifyWidget.jsx`):** Pengecekan keaslian nomor lisensi instansi dan kode referral mitra di Halaman Depan Official.
     - **Buku Saku Panduan Cepat:** Terpasang di halaman **Helpdesk & Bantuan (`/admin/helpdesk-klien`)**.

---

## 8. MILESTONE V1.6-FINAL — ARSITEKTUR MULTI-DOMAIN `SIMDESTA.ID` & KENDALI PUSAT OFFICIAL (TERVERIFIKASI LOKAL 04 DES 2026)
- **Arsitektur Satu Domain Tiga Tujuan (`src/lib/tenantConfig.js` & `src/pages/Login.jsx`):**
  - **Domain Utama (`simdesta.id` / lokal `simdesta.test:5173`):** Selalu menampilkan **Halaman Official SIMDESTA** (dilindungi oleh `PRIORITY 1.5: Root Official Domain` agar tidak pernah tertimpa cache tenant) dan mengarahkan login Super User (`SU`) ke **Dashboard Official (`/admin?app_id=reset`)**.
  - **Subdomain ID Desa Kemendagri 10 Digit (`<id_desa>.simdesta.id` / lokal `<id_desa>.simdesta.test:5173`):** Resolusi otomatis langsung via `PRIORITY 2.5` ke masing-masing tenant terisolasi (teruji: `3217082005.simdesta.test:5173` → **Desa Tagog Apu**, `3217082001.simdesta.test:5173` → **Desa Kertamulya**). Login admin desa dari domain utama otomatis dialihkan ke subdomain ID Desanya.
  - **Custom Domain Pemerintah (`*.desa.id` / Kabupaten):** Didukung penuh melalui resolusi `custom_domain`.
- **9 Menu Terpadu Kendali Pusat Super User (`SU`):**
  1. **Dashboard Official (`/admin`):** Ringkasan KPI bisnis lintas klien, antrean permohonan baru, tiket helpdesk aktif, dan kontrak jatuh tempo.
  2. **Manajemen Klien & Paket (`/admin/manajemen-modul`):** Kontrol 18 modul, subdomain ID Desa, custom domain, serta wizard aktivasi klien baru.
  3. **Akun Admin Lintas Klien (`/admin/akun-lintas-klien`):** Pembuatan akun `ADM` perdana, reset sandi darurat, dan pintasan login per desa.
  4. **Permohonan Demo & Mitra (`/admin/permohonan-saas`):** Manajemen prospek masuk dengan ikon lonceng notifikasi dan tindak lanjut WhatsApp.
  5. **Tiket Helpdesk Klien (`/admin/helpdesk-pusat`):** Sistem dukungan dua arah yang terhubung ke menu **Helpdesk & Bantuan (`/admin/helpdesk-klien`)** di setiap tenant desa yang terhubung langsung ke **Tiket Helpdesk Klien (`/admin/helpdesk-pusat`)** di Kendali Pusat Super User untuk balasan solusi dan pelacakan status tiket.
  6. **Manajemen Mitra Wilayah (`/admin/mitra-wilayah`):** Pengelolaan jaringan mitra daerah, kode referral, komisi, dan desa binaan.
  7. **Tagihan, Kontrak & Lisensi (`/admin/tagihan-lisensi`):**
     - Mendukung 3 skema infrastruktur: `Cloud Official`, **`On-Premise (Hosting PT CKK)`** *(flag tagihan perpanjangan tahunan khusus Hosting, Domain & SSL)*, dan `On-Premise (Server Mandiri Instansi)`.
     - Teruji dengan data kontrak nyata **Desa Tagog Apu (`3217082005`)** — Paket Basic On-Premise (Rp 35.000.000, Lisensi `SMD-OP-2026-2005`, Invoice `INV/CKK/2026/001`), tombol **`+ Tagihan Thn Berikutnya`**, cetak Invoice/Kuitansi PDF ber-kop **PT Cinta Karya Kita** (`/logo-pt-ckk.jpeg`), item kustom dinamis, serta notifikasi pengingat kontekstual (`TenantBillingNotice.jsx`) di Dashboard & Helpdesk klien desa.
  8. **Penawaran Resmi (PDF) (`/admin/proposal-generator`):** Generator surat penawaran resmi ber-kop **PT Cinta Karya Kita**.
  9. **Log Aktivitas Lintas Klien (`/admin/log-aktivitas`) & Pengaturan Halaman Depan (`/admin/cms-saas`):** Audit log terpusat serta CMS mandiri harga paket, nomor WhatsApp tujuan, dan *Patch Notes*.

---

## 9. PRODUKSI LIVE — KELOLA DESA (`HTTPS://KELOLA-DESA.ID`) & WORKER `KELOLA-DESA-OFFICIAL`
- **Status Produksi:** LIVE di Cloudflare Workers (`kelola-desa-official`) dengan Universal & Wildcard SSL (`*.kelola-desa.id`).
- **Perintah Deploy Produksi Resmi:** `npm run build && npx wrangler deploy --config wrangler.kelola-desa.jsonc`
- **Peta Alamat Live:**
  - **Official Website & Kendali Pusat Super User (`SU`):** `https://kelola-desa.id`
  - **Portal Desa Tagog Apu (`3217082005`):** `https://kelola-desa.id`
  - **Portal Desa Kertamulya (`3217082001`):** `https://kelola-desa.id`

---

## 10. MILESTONE FINAL PRODUKSI — REBRANDING `KELOLA DESA` (`KELOLA-DESA.ID`) & LIVE DESA TAGOG APU (05 DES 2026)
- **Identitas & Infrastruktur Produksi Resmi:**
  - **Merek Resmi:** **KELOLA DESA** (`https://kelola-desa.id`) — dikelola oleh **PT Cinta Karya Kita (PT CKK)** (*"Inovasi Teknologi untuk Kemandirian Bangsa"*).
  - **Cloudflare Worker Produksi:** `kelola-desa-official` (`wrangler.kelola-desa.jsonc`) dengan Universal & Wildcard SSL (`*.kelola-desa.id` → DNS `A * 192.0.2.1` Proxied).
- **Resolusi Multi-Domain & Subdomain Aktif (`src/lib/tenantConfig.js`):**
  - **Official Website & Kendali Pusat Super User (`SU`):** `https://kelola-desa.id` & `https://kelola-desa.id`.
  - **Subdomain Berbasis ID Desa Kemendagri 10 Digit:** `https://<id_desa>.kelola-desa.id` (contoh: `https://kelola-desa.id` untuk Desa Tagog Apu, `https://kelola-desa.id` untuk Desa Kertamulya).
  - **Alias Subdomain Bernama:** `https://kelola-desa.id` → `3217082005` & `https://kelola-desa.id` → `3217082001`.
- **Perbaikan Pengaturan & Identitas Admin Desa (`websiteSettings.js` & `Layout.jsx`):**
  - `syncWithWebsiteSetting` telah disinkronkan penuh ke skema kolom JSONB `data` pada `WebsiteSetting` (`data->>app_id`), memastikan seluruh pengaturan **Footer, Kontak, Tautan & Hak Cipta** tersimpan utuh dan tampil di portal publik.
  - **Favicon & Judul Tab Admin Dinamis (`Layout.jsx`):** Halaman admin/backoffice desa otomatis memuat logo desa masing-masing sebagai favicon browser (`Admin Desa <Nama> — KELOLA DESA`).
- **Status Live Production Desa Tagog Apu:** Aman dan siap ditinjau secara live di `https://kelola-desa.id` dan `https://kelola-desa.id`.

---

## 11. MILESTONE LOKAL — OFFICIAL LANDING PAGE & KENDALI PUSAT BACK-OFFICE (12 MEI 2026)
- **Direktori proyek:** telah dipindah menjadi `/Users/macpro-2014/Documents/kelola_desa_id/Code`.
- **Halaman Official `kelola-desa.id`:** tayang live di lokal, staging (`simdesta-premium`), dan production (`kelola-desa-official`) dengan logo bulat baru, 4 tab ekosistem (Warga, Desa, Kabupaten, Mitra), Helpdesk 24/7, dan tanpa penyebutan kode 10 digit.
- **Fokus saat ini:** pengembangan Back-Office Kendali Pusat Super User, dimulai dari pembersihan data klien desa agar hanya menghitung klien aktif real (1 desa: Desa Tagog Apu).

---

## 8. MILESTONE V1.7 — SINGLE SOURCE OF TRUTH & PERBAIKAN PENGATURAN TENANT (06 DES 2026)
- **Penyelarasan Modul Klien, Role, & Hak Akses (`Single Source of Truth`):**
  - Menyatukan sinkronisasi modul aktif (`active_modules`) dari Manajemen Klien ke matriks izin 7 grup (`SU`, `ADM`, `KADES`, `SEKDES`, `STAF`, `WARGA`, `GUEST`) per `app_id` tanpa hierarki dan tanpa tumpang tindih.
- **Perbaikan Pengaturan Aplikasi Multi-Tenant (`src/pages/admin/PengaturanWebsite.jsx` & `src/lib/websiteSettings.js`):** Memperbaiki `ReferenceError: supabase is not defined`, `TypeError: toast.error is not a function`, serta normalisasi pencarian `app_id` pada `fetchSettings` dan `handleSave` dampak restrukturisasi manajemen klien.
- **Status Verifikasi Lokal (06 Des 2026):** Tenant Desa Cempaka Mekar (`3217082004`) dan Desa Tagog Apu (`3217082005`) telah terverifikasi menyimpan perubahan Identitas Instansi (logo, nama desa, kab/kota, kecamatan) dan tetap bertahan setelah logout dan login ulang.
---

## 8. MILESTONE V1.7 — SINGLE SOURCE OF TRUTH & SINKRONISASI MULTI-TENANT (06 DES 2026 — TERVERIFIKASI LOKAL)
- **Domain Production Terdaftar:** Kendali Pusat Super User (`https://kelola-desa.id`) & Tenant Desa Tagog Apu (`https://kelola-desa.id`), dengan zona pengembangan tetap terkunci di **LOKAL ONLY** (`http://localhost:5173`).
- **Perbaikan Pengaturan Aplikasi (`src/pages/admin/PengaturanWebsite.jsx` & `src/lib/websiteSettings.js`):** Menyelesaikan `ReferenceError: supabase is not defined` dan `TypeError: toast.error is not a function` saat menyimpan Identitas Instansi, serta menormalisasi `fetchSettings` untuk pembacaan langsung JSONB `WebsiteSetting` across seluruh tenant (`3217082005`, `3217082004`, `3217082001`).
- **Sinkronisasi Modul Klien & Sidebar Tenant (`src/pages/admin/ManajemenModulAdmin.jsx`, `src/components/Layout.jsx`, `src/config/moduleRegistry.js`):**
  - Menyatukan pembacaan `chosenRawRow.data.active_modules` (mendukung format *Array* maupun *Object* boolean) sehingga status ON/OFF seluruh 20 modul (termasuk `bansos` dan `aset_desa`) tersimpan dan terbaca konsisten.
  - Menghapus fallback *cache* usang `localStorage` di `Layout.jsx` dan menyambungkan langsung ke `useActiveModules()` (`WebsiteSetting` Supabase sebagai *Single Source of Truth*).
- **Status Smoke Test Multi-Tenant (Lulus 100%):**
  - **Desa Tagog Apu (`3217082005`):** Toggle ON/OFF 20 modul dari Super User langsung berdampak *real-time* pada sidebar Admin Desa.
  - **Desa Cempaka Mekar (`3217082004`):** Identitas instansi (logo, nama desa, kab/kota, kecamatan), matriks grup, dan daftar modul terisolasi bersih.
  - **Desa Kertamulya (`3217082001`):** Isolasi data dan daftar modul aktif tetap utuh dan independen.

---

## 9. UPDATE STATUS RILIS & INFRASTRUKTUR (06 DES 2026 MALAM)
- **Konsolidasi Cloudflare Workers (Selesai & Bersih):**
  - Menghapus 5 worker lama (`portal-tagogapu-staging`, `simdesta-premium`, `simdesta-official`, `portal-tagogapu`, dan `portaldesa-online`).
  - Akun Cloudflare kini hanya menggunakan **2 worker resmi**: `kelola-desa-official` (Production: `kelola-desa.id` & `*.kelola-desa.id`) dan `kelola-desa-staging` (Staging: `staging.kelola-desa.id`).
- **Sinkronisasi Modul & Konfigurasi Lokal/Staging:**
  - `src/lib/tenantConfig.js`: Menambahkan `staging.kelola-desa.id` ke `officialHosts` serta memprioritaskan parameter URL `?app_id=` pada `getCurrentAppId()`.
  - `src/pages/admin/ManajemenModulAdmin.jsx`: Memperbarui label preview subdomain menjadi `.kelola-desa.id` dan memastikan pembacaan raw `active_modules` untuk 20 modul (`bansos` & `aset_desa`).
- **Agenda Lanjutan Sesi Berikutnya (Belum Selesai):**
  - **Bug Simulasi Front-Office (`Buka Simulasi` / `?app_id=...`):** Memeriksa komponen front-office (`Beranda.jsx` / `PublicLayout.jsx` / query tabel `ProfilDesa` & `WebsiteSetting` publik) yang masih mengarahkan seluruh link simulasi front-office (`3217082005` Tagog Apu, `3217082001` Kertamulya) ke tampilan desa **Cempaka Mekar (`3217082004`)**.
  - **Deploy Final Production:** Menjalankan `npx wrangler deploy --config wrangler.jsonc` ke `kelola-desa-official` setelah bug simulasi front-office teratasi dan terverifikasi di Staging.

---

## Pembaruan Sesi — 7 Desember 2026 (Landing Page Official Gov & Penyelarasan Modul)

### 1. Identitas & Aset Visual Resmi
- **Brand Utama:** `KELOLA DESA ID` (`kelola-desa.id`) menggunakan logo bulat transparan (`/logo-kelola-desa.png`) dan favicon khusus (`/favicon-32x32.png`, `/apple-touch-icon.png`).
- **Perusahaan Pengembang:** `PT Cinta Karya Kita (PT CKK)` dengan logo `/logo-pt-ckk.png` dan sub-judul resmi *"Mitra Solusi Transformasi Digital Desa & Kabupaten di Indonesia"* (ditampilkan pada bagian kontak, *footer*, dan kop surat proposal penawaran, serta tidak dicantumkan di *Hero Section*).

### 2. Halaman Official Versi Tata Kelola Pemerintahan Desa (`src/pages/GovLandingPage.jsx`)
- **Status Default:** Ditetapkan sebagai tampilan halaman utama bawaan (`landing_version: 'gov'`) pada `src/lib/saasCmsConfig.js` dan dapat diganti sewaktu-waktu melalui `/admin/cms-saas` (`SaasCmsAdmin.jsx`).
- **Hero Section Mewah & Interaktif:** Latar *Deep Royal Navy* dengan *badge* **One-Stop Solution Tata Kelola Pemerintahan & Penguatan Ekosistem .desa.id**, serta kartu pratinjau kanan dengan **3 tab interaktif** (`Meja Perangkat`, `Portal Warga`, `Transparansi`).
- **Arsitektur Sinergi (3 Kartu):**
  1. *Mesin Kerja Kelola Desa ID* (Ruang Kerja Digital Perangkat Desa — Kades, Sekdes, Kaur, Kasi, Kadus dengan MFA & SSL).
  2. *Output Otomatis Portal Warga* (Transparansi & Layanan Mandiri — Layanan SUKET ber-QR, APBDes, aspirasi, UMKM).
  3. *Penguat Fungsi Website Resmi Desa* (*Complementary service layer* terintegrasi yang memperkaya website `.desa.id` eksisting tanpa menggantikannya).
- **Katalog 20 Modul & Dukungan Operasional:** Disusun dalam **5 Pilar Tata Kelola Pemerintahan Desa** ditambah **1 Kartu Dukungan Teknis & Helpdesk Terpadu** (simetris 3 × 2).
- **Sitemap Lengkap Ekosistem KELOLA DESA ID:** Diagram pohon (*Tree Hierarchy*) 4 lapis (`01 Portal Official`, `02 Ruang Simulasi`, `03 Output Portal Warga`, `04 Panel Admin & Keamanan`).
- **Skema Pengadaan On-Premise Pemerintah:** Fokus khusus proyek pemerintah (*On-Premise Pemerintah Desa* & *On-Premise Multi-Desa Pemerintah Kabupaten / Diskominfo / Dinas PMD*) tanpa mencantumkan daftar harga maupun rincian modul SaaS.
- **Formulir Pengajuan & Koneksi WhatsApp:** Terhubung otomatis ke database prospek Super User (`createSaasLead`) dan tautan WhatsApp resmi CMS (`https://wa.me{cms.whatsapp_number}?text=...`), dilengkapi 6 kategori instansi pada tab **Pendaftaran Mitra Wilayah**.

### 3. Penyelarasan Kendali Pusat Super User
- **Generator Penawaran Resmi PDF (`src/pages/admin/ProposalGeneratorAdmin.jsx`):** Menggunakan logo `/logo-pt-ckk.png`, narasi *One-Stop Solution* & **Layanan SUKET**, serta otomatis menyembunyikan rincian harga dan daftar modul saat model **On-Premise** dipilih.
- **Manajemen Modul Klien (`src/pages/admin/ManajemenModulAdmin.jsx`):** Label `Layanan Surat` diseragamkan menjadi **`Layanan SUKET`** dan setiap modul dilengkapi keterangan **`[PIC: Jabatan Perangkat Desa]`**.
- **Aturan Deployment:** Seluruh perubahan dikerjakan dan diverifikasi *build* di lokal (`/Users/macpro-2014/Documents/kelola_desa_id/Code`) sebelum izin *deploy* ke Cloudflare Workers.

### 5. Floating Bottom Navbar Mobile (`src/pages/GovLandingPage.jsx`)
- **Navigasi Gantung Khusus Ponsel (`md:hidden`):** Menampilkan 5 menu akses cepat (`Beranda`, `Sinergi`, **`Demo`** sebagai tombol utama *elevated center pill* bergradien biru-indigo dengan ikon emas di tengah, `20 Modul`, dan `Sitemap`) serta penyesuaian ruang bawah *footer* (`pb-24 md:pb-8`).
- **Status Rilis:** Terverifikasi *build* lokal, dicatat ke Git, dan dirilis ke **`staging.kelola-desa.id`** serta **Production (`kelola-desa.id` / `kelola-desa-official`)** pada 7 Desember 2026.

### 6. Penguatan Narasi Otonomi Digital Desa & Interoperabilitas (7 Desember 2026)
- **Halaman Official (`src/pages/GovLandingPage.jsx`) & Proposal PDF (`src/pages/admin/ProposalGeneratorAdmin.jsx`):** Menambahkan blok **Kedaulatan & Otonomi Digital Desa (Amanat UU Desa)** serta **Interoperabilitas Data Lintas Instansi** (sinkronisasi data terstandar ke Kecamatan, Dinas PMD, dan Diskominfo tanpa input ulang manual).

### 7. Penguatan Pilar Standar Tata Kelola Lanjutan (7 Desember 2026)
- **Halaman Official (`src/pages/GovLandingPage.jsx`) & Proposal Resmi PDF (`src/pages/admin/ProposalGeneratorAdmin.jsx`):** Menambahkan 4 pilar kapabilitas tata kelola pemerintahan desa:
  1. **API & Ekspor Terstandar (Interoperabilitas):** Pertukaran data terstruktur (Excel/CSV/JSON) untuk sinkronisasi ke Kecamatan, Dinas PMD, Diskominfo, dan BPS.
  2. **Jejak Audit (*Audit Trail*):** Pencatatan riwayat pembuatan, verifikasi, dan pengesahan dokumen/keuangan untuk kesiapan audit Inspektorat & BPK.
  3. **Kesiapan Integrasi TTE (BSrE):** Arsitektur persuratan siap terhubung dengan Tanda Tangan Elektronik tersertifikasi mendampingi verifikasi QR Code.
  4. **Indikator Kematangan Digitalisasi Desa:** Pemantauan skor keterisian data, publikasi APBDes, respons aspirasi warga, dan keaktifan Layanan SUKET untuk evaluasi serta lomba desa digital.

### 8. Jalur Khusus Dashboard Eksekutif Wilayah Kabupaten & Kecamatan (7 Desember 2026)
- **Kode Grup Eksekutif Wilayah (`src/lib/AuthContext.jsx` & `src/pages/Login.jsx`):** Menambahkan grup **`KAB`** (*Pemerintah Kabupaten / Dinas PMD / Diskominfo*) dan **`KEC`** (*Pemerintah Kecamatan / Camat / Kasi*) dengan pengalihan otomatis ke **`/wilayah/dashboard`** setelah login.
- **Dashboard Eksekutif Wilayah (`src/pages/wilayah/WilayahDashboard.jsx` & `src/App.jsx`):**
  - Mendukung pengalihan mode pratinjau cepat antara **Mode Kabupaten** dan **Mode Kecamatan**, filter wilayah dinamis, serta penguncian otomatis cakupan kecamatan bagi akun level **`KEC`**.
  - Menampilkan agregasi **4 Indikator Eksekutif Wilayah**, tabel **Rekapitulasi Kinerja & Indeks Kematangan Digital Per Desa**, tombol tinjau portal desa, serta fitur **Ekspor Rekap CSV** terstandar untuk pelaporan lintas instansi (Dinas PMD, Diskominfo, BPS).
  - Terhubung langsung dari menu sidebar Control Center (`src/components/Layout.jsx`) melalui tautan **Kendali Wilayah (Kab/Kec)**.
- **Rencana Pengembangan Agregasi Produksi (`WilayahDashboard.jsx`):** Seluruh metrik dan grafik di dashboard wilayah dapat langsung diperkaya secara *real-time* dari tabel produksi masing-masing tenant desa (`Penduduk`, `Surat` / SUKET, `APBDes`, `Realisasi`, `Bansos`, `AsetDesa`, `Aspirasi`, dan `UMKM`) berdasarkan relasi `app_id` kode desa Kemendagri tanpa mengubah struktur basis data eksisting.

### 9. Integrasi Kode Kemendagri & Pembuatan Akun Wilayah (Lokal — 7 Desember 2026)
- **Standarisasi Kode Hierarkis Kemendagri (`src/pages/admin/AkunLintasKlienAdmin.jsx` & `src/api/supabaseAdapter.js`):**
  - Menyambungkan seluruh operasi pembuatan, pembaruan sandi, dan penghapusan akun lintas klien ke entitas tunggal **`AkunAkses`** (*Single Source of Truth*).
  - Menambahkan 2 tab pembuatan akun: **1. Akun Desa (10 Digit Kemendagri)** dan **2. Akun Wilayah Kemendagri (`KAB` 4 digit Kabupaten / `KEC` 6 digit Kecamatan)** dengan *autocomplete* dari `masterDesaKemendagri.js`.
  - Mendaftarkan grup `KAB` dan `KEC` pada `normalizeGroupKode` dan `getGroupNamaFromKode` di `supabaseAdapter.js`, serta menerapkan filter awalan kode Kemendagri (`app_id.startsWith(...)`) pada `WilayahDashboard.jsx`.

### 10. Isolasi Otoritas & Penguncian Cakupan Wilayah (Lokal — 7 Desember 2026)
- **Pengalihan Login Otomatis (`src/pages/Login.jsx` & `src/lib/AuthContext.jsx`):** Akun dengan grup **`KAB`** (4 digit Kemendagri) dan **`KEC`** (6 digit Kemendagri) otomatis dialihkan ke **`/wilayah/dashboard`** setelah login tanpa melewati portal desa.
- **Penguncian Scope pada `WilayahDashboard.jsx`:**
  - Tombol **Panel Pusat (`/admin`)** dan pengalih mode simulasi disembunyikan untuk akun `KAB` maupun `KEC` (hanya tampil bagi `SU`).
  - Akun `KAB` terkunci pada kabupatennya sendiri (dapat memilih filter kecamatan di dalamnya), sedangkan akun `KEC` terkunci penuh pada kabupaten dan kecamatannya sendiri.
- **Pemisahan Daftar Pengguna (`src/pages/admin/UserAccounts.jsx`):** Akun eksekutif wilayah (`KAB` & `KEC`) disaring dari menu *Seluruh Pengguna Desa* dan dikelola khusus melalui menu *Akun Admin Lintas Klien*.

### 11. Sinkronisasi Data Produksi Aktual & Normalisasi Wilayah (`WilayahDashboard.jsx` — 7 Desember 2026)
- **Agregasi Data Produksi Riil:** `WilayahDashboard.jsx` terhubung langsung ke tabel produksi Supabase (`WebsiteSetting`, `ProfilDesa`, `Penduduk` dengan paginasi penuh >1.000 baris, `SuratKeterangan`, `APBDes`, dan `Aspirasi`) dengan pemetaan alias desa aktif (`TAGOGAPU_ALIASES` dan `CEMPAKA_ALIASES`) serta sinkronisasi status `Aktif (Live)` vs `Non-Aktif (Demo)`.
- **Normalisasi Nama Wilayah:** Penyeragaman otomatis awalan `Kec.` / `Kab.` serta perbandingan filter *case-insensitive* agar seluruh desa pada suatu kecamatan maupun kabupaten tampil akurat 100%.
- **Status Lingkungan:** Tersimpan bersih dan terverifikasi `npm run build` di lokal (`/Users/macpro-2014/Documents/kelola_desa_id/Code`), siap untuk pengujian lanjutan atau rilis saat Anda perintahkan nanti.

### 12. Penyempurnaan Narasi Footer Visi-Misi Platform (`src/pages/GovLandingPage.jsx` — 7 Desember 2026)
- Memperbarui deskripsi *footer* menjadi: *"One-Stop Solution Tata Kelola Pemerintahan Desa & Interoperabilitas Wilayah. Mewujudkan otonomi digital desa, penguatan ekosistem asset dan infrastruktur digital Desa (desa.id), serta pelayanan publik dan pengelolaan pembangunan yang transparan, akuntabel, dan terintegrasi."*

### 13. Banner Pendampingan Regulasi PERDES/PERKADES & Penyempurnaan UI Footer/Kontak (7 Desember 2026)
- **Pendampingan Regulasi (`src/pages/GovLandingPage.jsx` & `src/pages/admin/ProposalGeneratorAdmin.jsx`):** Menambahkan banner khusus **Pendampingan Penyusunan Regulasi PERDES & PERKADES (Juklak / Juknis)** di bawah seksi *Alur Implementasi & Kerja Sama Pemerintah Desa* serta menyertakannya dalam proposal PDF resmi.
- **Penyempurnaan UI Desktop:** Menyejajarkan proporsi tinggi kartu formulir pengajuan demo dengan kolom kiri dan memperbarui warna teks narasi visi-misi *footer* menjadi kuning emas (`text-amber-300`).

### 14. Pembaruan Generator Penawaran Resmi PDF: Surat Pengantar Audiensi, Dropdown Jenis Dokumen & QR E-Document (8 Desember 2026)
- **Dropdown Jenis Dokumen (`src/pages/admin/ProposalGeneratorAdmin.jsx`):** Mengubah navigasi jenis dokumen menjadi *dropdown list* yang mencakup **1. Surat Penawaran Implementasi (Desa / Daerah)**, **2. Surat Pengantar Audiensi (Dinas PMD / Diskominfo)**, dan **3. Surat Penawaran Kemitraan Wilayah**.
- **QR Code Verifikasi E-Document Ber-Logo PT CKK:** Menambahkan komponen SVG lokal `QrVerifikasiCkk` dengan logo PT CKK di tengah untuk seluruh 3 tipe dokumen resmi.
- **Optimasi Cetak & Simpan PDF A4 (`@media print`):** Mengatur `#proposal-print-area` agar mencetak bersih 1 halaman penuh ukuran A4 Portrait tanpa terpotong elemen layout admin.


### 15. Pembaruan Form Official KELOLA DESA ID, Import Dataset Kemendagri Jawa Barat & Penguatan Eksekutif Wilayah (8 Desember 2026)
- **Form Pengajuan Official (`src/pages/GovLandingPage.jsx`):** Memperbarui judul formulir menjadi **Formulir Pengajuan Demo & Implementasi KELOLA DESA ID** serta menambahkan kolom input opsional **URL Website Desa Anda (opsional)** yang terintegrasi ke database prospek dan pesan otomatis WhatsApp.
- **Import Dataset Wilayah Kepmendagri Jawa Barat (`src/data/masterDesaKemendagri.js` & `src/components/admin/MasterDesaReferensiDialog.jsx`):** Memperluas referensi wilayah dari 27 desa Kec. Padalarang menjadi **5.957 desa/kelurahan se-Provinsi Jawa Barat** sesuai Kepmendagri 2025, serta menaikkan batas *fetch* dialog referensi menjadi 10.000 baris.
- **Pengayaan & Sistem Pendukung Keputusan Dashboard Wilayah (`src/pages/wilayah/WilayahDashboard.jsx`):**
  - Menambahkan **Panel Peringatan Dini & Prioritas Pembinaan Wilayah** (*Rekomendasi Tindak Lanjut Camat / Dinas PMD / Diskominfo*).
  - Menambahkan tab **Rekap Per Kecamatan**, **Modal Detail Cepat Per Desa** (daftar realisasi pembangunan & aspirasi terbaru), serta tombol **Cetak Laporan PDF** siap tanda tangan pejabat wilayah.
  - Memperkaya konsolidasi demografi (KK, Wajib KTP, komposisi gender, kelompok usia Anak/Produktif/Lansia, Top 5 Mata Pencaharian), nominal pagu vs realisasi APBDes & progres fisik, breakdown status SUKET, rincian 3 status Aspirasi Warga, UMKM, dan publikasi berita desa.

## Pembaruan Arsitektur & Konfigurasi (Desember 2026)
- **Single Source of Truth Tenant Tagog Apu (`3217082005`)**: Seluruh alias historis (`3217082005`, `tagogapu`, `tagogapu-kelola`, `default`, `portal-tagogapu`, `simdesta-premium`) dinormalisasi ke satu ID kanonik `3217082005` melalui `resolveCanonicalAppId()` di `src/lib/tenantConfig.js`, dengan *smart merge* non-destruktif di `src/lib/websiteSettings.js` dan `src/pages/admin/PengaturanWebsite.jsx` agar aset `logo_url` dan `header_image_url` tidak pernah tertimpa kosong.
- **Isolasi Tenant Desa Lain**: Tenant `3217082001` (Desa Kertamulya) dan `3217082004` (Desa Cempakamekar) terisolasi ketat berdasarkan kode Kemendagri 10-digit dan terdaftar pada pemetaan subdomain `*.kelola-desa.id` serta custom domain `*.desa.id`.
- **Clean Portal URL**: Tombol **Lihat Portal** di `src/components/Layout.jsx` otomatis mengarah ke `/` (tanpa parameter `?app_id=`) saat diakses melalui subdomain tenant atau domain `.desa.id`.
- **WhatsApp Gateway Fonnte**: Default URL endpoint pada `src/pages/IntegrasiSistem.jsx` dan `src/lib/whatsappService.js` menggunakan `https://fonnte.com` secara otomatis dengan proteksi anti-autofill browser pada kolom token.

## Pembaruan Mitra Wilayah, Menu Portal & Mode Pemerintahan Kelurahan (Desember 2026)
- **Otomasi Kemitraan Wilayah (`MitraWilayahAdmin.jsx`)**: Penambahan *auto-generate* kode referral mitra (`MTR-XXXX-NNN`), pembuatan dan pemulihan otomatis akun login `OFFICIAL_MITRA` dengan username singkat (`mtr...`) pada tabel `AkunAkses`, serta pengiriman pesan koordinasi & kredensial login otomatis melalui WhatsApp Gateway Fonnte.
- **Pengaturan Menu Portal (`MenuPortalAdmin.jsx` & `PublicNavbar.jsx`)**: Fitur *drag-and-drop* baris menu dan tombol geser naik/turun dengan penyimpanan nomor urut otomatis, tombol *Lengkapi Menu Bawaan* (11 menu portal tanpa duplikat), serta penyortiran numerik di navbar publik.
- **Floating Badge Darurat Dinamis (`EmergencyWidget.jsx`)**: Otomatis tampil pada setiap tenant desa maupun kelurahan dengan fallback nomor darurat nasional (`112`, `119`, `113`) bila kontak lokal belum diisi, serta nama wilayah tujuan yang menyesuaikan tenant aktif.
- **Dukungan Multi-Tenant Kelurahan (`resolveJenisWilayah` & `getTerminologiWilayah`)**: Deteksi otomatis pemerintahan tingkat kelurahan berdasarkan kode wilayah Kemendagri 10-digit (`digit ke-7 & ke-8 = '10'`, seperti Kota Cimahi `3277...`) maupun awalan nama instansi. Menyesuaikan seluruh 20 modul admin, struktur jabatan resmi (Lurah, Sekretaris Lurah, Kasi, Kepala Lingkungan/RW), portal publik, judul tab browser (`KELOLA KELURAHAN`), serta narasi notifikasi WhatsApp tanpa mengubah isolasi tenant Desa.

## Pembaruan Official Landing Page Dual-Mode Desa & Kelurahan (Desember 2026)
- **Komunikasi Dual-Mode Pemerintahan (`GovLandingPage.jsx`)**: Penyelarasan menu navigasi (`Sinergi .desa.id / .go.id`), Hero Section, sakelar interaktif *Pemerintahan Desa* vs *Pemerintahan Kelurahan* pada matriks tupoksi 7 peran, seksi *Arsitektur Terpadu & Mandiri*, *Kendali Eksekutif Wilayah* (Kecamatan, Kabupaten & Kota), *Alur Implementasi & Regulasi* (PERDES/PERKADES & SK Lurah), *Skema On-Premise*, opsi instansi *Pemerintah Kelurahan* pada formulir demo, serta *Footer*.
