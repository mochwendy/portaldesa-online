# SIMDESTA — Sistem Informasi & Layanan Digital Desa Mandiri

**SIMDESTA (Desa Digital Mandiri)** adalah platform layanan administrasi dan portal informasi desa terpadu yang dirancang sebagai jembatan komunikasi dua arah antara Pemerintah Desa dan warga. Platform ini terdiri dari **Portal Publik (Front Office)** yang responsif (mendukung PWA / *Add to Home Screen*) serta **Panel Administrasi (Back Office)** dengan pengaturan paket modul fleksibel untuk skema *SaaS Multi-Tenant* maupun *On-Premise*.

---

## Fitur Utama

### 1. Portal Publik Warga (Front Office)
* **Identitas Instansi Dinamis:** Nama desa, kabupaten/kota, logo instansi, *favicon*, dan latar *hero section* beranda terhubung langsung dengan pengaturan aplikasi tanpa *hardcode*.
* **Layanan Surat Mandiri Online:** Pengajuan surat warga berbasis validasi NIK, formulir dinamis per jenis surat, pelacakan status pengajuan, serta unduhan dokumen PDF otomatis untuk surat bertanda tangan digital / QR SIMDESTA.
* **Kanal Aspirasi & Pengaduan Dua Arah:** Warga dapat mengirimkan laporan atau aspirasi beserta lampiran foto dan memantau tindak lanjut dari perangkat desa.
* **Transparansi APBDes & Pembangunan:** Infografis Pendapatan, Belanja, Pembiayaan (SiLPA) multi-tahun, serta dokumentasi progres realisasi fisik desa (`0%` – `50%` – `100%`).
* **Perencanaan Pembangunan (RKP Desa):** Publikasi daftar usulan masyarakat, rancangan RKP Desa, dan Daftar Usulan RKP (DU-RKP) sesuai alur musyawarah desa.
* **Informasi & Ekonomi Desa:** Profil desa, struktur perangkat desa, berita warga, pengumuman resmi, direktori UMKM & BUMDes, serta widget panggilan cepat **Nomor Darurat Desa**.

### 2. Panel Administrasi Perangkat Desa (Back Office)
* **Manajemen Klien & Paket Layanan (`SU`):** Aktivasi fitur per instansi desa (`App ID`) dengan preset paket **Basic**, **Medium**, **Premium**, maupun konfigurasi **Custom** dari satu basis kode (*single codebase*).
* **Manajemen Kependudukan:** Pengelolaan basis data penduduk dan Kartu Keluarga (KK) lengkap dengan statistik demografi otomatis dan import massal CSV.
* **Pemrosesan Surat & WhatsApp Gateway Otomatis:** Verifikasi permohonan warga, penomoran surat otomatis, penerbitan dokumen PDF, dan pengiriman notifikasi status via WhatsApp Gateway *self-hosted*.
* **Pengelolaan APBDes & Baliho Infografis:** Import massal data anggaran format CSV / Siskeudes, penyalinan akun lintas tahun, serta generator cetak poster/baliho APBDes resolusi tinggi (PNG & PDF).
* **Manajemen Konten (CMS):** Pengelolaan berita, pengumuman, menu navigasi portal, kontak darurat, serta identitas visual instansi.

---

## Paket Layanan & Struktur Hak Akses

### Paket Layanan (*Multi-Tenant Configuration*)
* **Paket Basic:** Dashboard, Data Penduduk, Layanan Surat, Berita & Pengumuman, Profil & Perangkat Desa, Manajemen Pengguna, dan Pengaturan Aplikasi.
* **Paket Medium:** Seluruh fitur Basic ditambah Transparansi APBDes, Usulan & Realisasi Pembangunan, Direktori UMKM & BUMDes, Aspirasi Warga, dan Nomor Darurat.
* **Paket Premium:** Seluruh fitur Medium ditambah Import Massal CSV / Siskeudes, Generator Cetak Baliho APBDes, Alur SOP RKP Desa (Permendagri 114/2014), serta Integrasi Sistem Lanjutan.

### Kode Grup Pengguna (*Role-Based Access Control*)
* `SU` — Super Admin (Pemilik Aplikasi / Manajemen Klien)
* `ADM` — Admin Desa (Operator Utama Pemerintah Desa)
* `KADES` — Kepala Desa
* `SEKDES` — Sekretaris Desa
* `STAF` — Staf / Perangkat Pelayanan Desa
* `WARGA` — Akun Warga Terdaftar
* `GUEST` — Pengunjung Portal Publik

---

## Arsitektur & Teknologi (*Tech Stack*)

* **Frontend:** React 18, Vite, Tailwind CSS, Shadcn/UI, Lucide Icons, Recharts
* **Ekspor Dokumen & Grafis:** `jsPDF`, `html2canvas`
* **Backend & Database:** Supabase (PostgreSQL & Row Level Security)
* **Penyimpanan Media:** Supabase Storage (*Public Buckets* terpisah untuk dokumen surat PDF, berita, realisasi pembangunan, UMKM, dan aset instansi)
* **Hosting & Edge Deployment:** Cloudflare Workers / Pages (terintegrasi GitHub CI/CD)
* **Notifikasi Otomatis:** WhatsApp Gateway API (*Self-Hosted* / Fonnte fallback)

---

## Panduan Instalasi & Pengembangan Lokal

### 1. Prasyarat
* Node.js versi 18 atau lebih baru
* Akun dan proyek **Supabase** aktif

### 2. Instalasi Dependensi
Masuk ke direktori kode sumber aplikasi dan pasang seluruh paket yang dibutuhkan:

```bash
cd Code
npm install
```

### 3. Konfigurasi Variabel Lingkungan (`.env`)
Buat file `.env` di dalam direktori `Code/` dan sesuaikan dengan kredensial proyek Anda:

```env
VITE_SUPABASE_URL=https://supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
VITE_APP_ID=default
VITE_DEFAULT_PACKAGE=medium
```

### 4. Menjalankan Server Pengembangan
```bash
npm run dev
```
Aplikasi dapat diakses secara lokal melalui `http://localhost:5173`.

### 5. Build Produksi
```bash
npm run build
```
Hasil kompilasi siap tayang akan tersimpan di direktori `Code/dist/`.

---

## Lisensi & Hak Cipta
Hak Cipta © 2026 **SIMDESTA — Portal Desa Digital Mandiri**. Dikembangkan untuk mendukung transformasi digital dan keterbukaan informasi pemerintahan desa di Indonesia.
