export const SAAS_PACKAGES = [
  {
    id: 'basic',
    name: 'Starter',
    badge: 'Perintis',
    price: 'Rp 3.500.000',
    period: '/ tahun (±Rp 291.000/bulan)',
    modulesCount: '7 Modul Inti',
    desc: 'Cocok untuk digitalisasi profil desa, informasi publik, dan pencatatan warga dasar.',
    features: [
      'Dashboard Eksekutif & Statistik Kependudukan',
      'Manajemen Data Penduduk & Kartu Keluarga (KK)',
      'Portal Publik & Profil Desa Modern',
      'Berita & Pengumuman Resmi Desa',
      'Direktori Perangkat Desa & Nomor Darurat',
      'Pemetaan Fasilitas Umum & Wilayah Desa',
      'Pengaturan Identitas & Tata Kelola Portal Dasar',
      'Subdomain *.kelola-desa.id & SSL Gratis',
    ],
    popular: false,
  },
  {
    id: 'medium',
    name: 'Reguler',
    badge: 'Paling Diminati',
    price: 'Rp 7.500.000',
    period: '/ tahun (±Rp 625.000/bulan)',
    modulesCount: '13 Modul Terpadu',
    desc: 'Optimal untuk efisiensi tupoksi pelayanan surat, aspirasi warga, dan katalog UMKM.',
    features: [
      'Semua fitur Paket Starter (7 Modul)',
      'Layanan Surat Mandiri + QR Verifikasi',
      'Aspirasi Warga Berfoto + Tracking',
      'Transparansi APBDes & Realisasi',
      'Notifikasi Otomatis WhatsApp Gateway',
    ],
    popular: true,
  },
  {
    id: 'premium',
    name: 'Premium',
    badge: 'Desa Mandiri',
    price: 'Rp 14.500.000',
    period: '/ tahun (±Rp 1.200.000/bulan)',
    modulesCount: '18 Modul Lengkap',
    desc: 'Ekosistem penuh tata kelola desa, transparansi anggaran APBDes, hingga custom domain.',
    features: [
      'Semua fitur Paket Reguler (13 Modul)',
      'Perencanaan Pembangunan/RKPDes',
      'Inventarisasi Aset & Tanah Kas Desa',
      'Potensi UMKM/Wisata/BUMDes',
      'TTE BSrE & Cetak Baliho/Infografis',
    ],
    popular: false,
  },
  {
    id: 'onpremise',
    name: 'On-Premise',
    badge: 'Server Mandiri',
    price: 'Penyesuaian Khusus',
    period: 'Sesuai spesifikasi server desa atau skala konsorsium kabupaten',
    modulesCount: 'Kustomisasi Penuh',
    desc: 'Instalasi server mandiri untuk Pemerintah Desa maupun Pemerintah Kabupaten dengan kepemilikan infrastruktur penuh.',
    features: [
      'Instalasi pada Server Lokal Desa atau Server Daerah Kabupaten',
      'Kedaulatan & Kendali Penuh Basis Data Mandiri',
      'Integrasi Domain Resmi (.desa.id) & Sertifikat Keamanan SSL',
      'Kustomisasi Alur Kerja, Instalasi & Bimbingan Teknis Perangkat',
      'Dukungan Pemeliharaan Berkala & Skema Kemitraan Wilayah',
    ],
    popular: false,
  },
];

export const SAAS_MODULE_GROUPS = [
  {
    category: 'Tata Kelola & Tupoksi Perangkat',
    items: ['Dashboard Eksekutif', 'Data Kependudukan & LAMPID', 'Perangkat & Struktur Desa', 'RBAC 7 Grup Tanpa Hierarki', 'Profil & Identitas Instansi'],
  },
  {
    category: 'Pelayanan & Interaksi Sosial Warga',
    items: ['Layanan Surat Mandiri (QR)', 'Aspirasi & Pengaduan Warga', 'Portal Berita & Agenda Desa', 'Pengumuman Resmi & Nomor Darurat'],
  },
  {
    category: 'Transparansi, Pembangunan & Ekonomi',
    items: ['Transparansi APBDes Digital', 'Usulan Musdus & Perencanaan', 'Realisasi & Progres Proyek', 'Katalog UMKM & BUMDes'],
  },
  {
    category: 'Kendali Sistem & Otomasi',
    items: ['WhatsApp Gateway Dinamis', 'Pengaturan Menu Portal Publik', 'Konfigurasi Tampilan & Tema', 'Isolasi & Keamanan Data Desa', 'Manajemen Akun Pengguna'],
  },
];

export const SAAS_PATCH_NOTES = [
  { version: 'v1.6', date: 'Des 2026', title: 'Landing Page SaaS & Portal Kemitraan Wilayah', desc: 'Halaman pemasaran resmi SIMDESTA, katalog 18 modul, dan aktivasi demo berbasis Kode Desa Kemendagri.' },
  { version: 'v1.4', date: 'Des 2026', title: 'Multi-Tenant SaaS & Custom Domain (.desa.id)', desc: 'Resolusi otomatis subdomain desa, custom domain, dan preset paket Basic, Medium, serta Premium.' },
  { version: 'v1.3', date: 'Nov 2026', title: 'Master Wilayah Kemendagri & Isolasi Tenant', desc: 'Integrasi database kode desa Kemendagri dan isolasi penuh data antar instansi desa.' },
  { version: 'v1.2', date: 'Nov 2026', title: 'WhatsApp Gateway & Bukti Aspirasi Cloud', desc: 'Notifikasi status layanan warga otomatis ke WhatsApp dan penyimpanan bukti foto aspirasi di cloud.' },
];
