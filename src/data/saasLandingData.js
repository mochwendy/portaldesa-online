export const SAAS_PACKAGES = [
  {
    id: 'basic',
    name: 'Paket Basic',
    badge: 'Desa Rintisan',
    price: 'Rp 350.000',
    period: '/ bulan (ditagih tahunan)',
    modulesCount: '7 Modul Inti',
    desc: 'Cocok untuk digitalisasi profil desa, informasi publik, dan pencatatan warga dasar.',
    features: [
      'Portal Publik & Profil Desa Modern',
      'Dashboard & Data Kependudukan',
      'Berita & Pengumuman Resmi Desa',
      'Direktori Perangkat Desa & Nomor Darurat',
      'Subdomain *.portaldesa.online + SSL',
    ],
    popular: false,
  },
  {
    id: 'medium',
    name: 'Paket Medium',
    badge: 'Paling Populer',
    price: 'Rp 650.000',
    period: '/ bulan (ditagih tahunan)',
    modulesCount: '12 Modul Terpadu',
    desc: 'Optimal untuk efisiensi tupoksi pelayanan surat, aspirasi warga, dan katalog UMKM.',
    features: [
      'Semua fitur Paket Basic (7 Modul)',
      'Layanan Surat Mandiri + QR Verifikasi',
      'Aspirasi Warga Berfoto + Tracking',
      'Etalase UMKM & BUMDes Desa',
      'Notifikasi Otomatis WhatsApp Gateway',
    ],
    popular: true,
  },
  {
    id: 'premium',
    name: 'Paket Premium',
    badge: 'Tata Kelola Penuh',
    price: 'Rp 950.000',
    period: '/ bulan (ditagih tahunan)',
    modulesCount: '18 Modul Lengkap',
    desc: 'Ekosistem penuh tata kelola desa, transparansi anggaran APBDes, hingga custom domain.',
    features: [
      'Semua fitur Paket Medium (12 Modul)',
      'Transparansi APBDes & Baliho Digital',
      'Usulan (Musdus) & Realisasi Pembangunan',
      'Manajemen RBAC 7 Grup Perangkat Desa',
      'Gratis Integrasi Custom Domain (.desa.id)',
    ],
    popular: false,
  },
  {
    id: 'onpremise',
    name: 'On-Premise (Desa & Kab)',
    badge: 'Server Mandiri',
    price: 'Hubungi Tim',
    period: 'Lisensi Tunggal Desa / Multi-Desa Kab',
    modulesCount: '18 Modul Lengkap',
    desc: 'Instalasi server mandiri untuk Pemerintah Desa maupun Pemerintah Kabupaten dengan kepemilikan infrastruktur penuh.',
    features: [
      'Opsi Server Lokal Desa atau Server Daerah Kab',
      'Seluruh 18 Modul + Standar Kemendagri 10 Digit',
      'Kendali Penuh Database & Domain Mandiri (.desa.id)',
      'Instalasi, Konfigurasi & Bimtek Perangkat',
      'Dukungan Teknis & Skema Kemitraan Wilayah',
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
  { version: 'v1.3', date: 'Nov 2026', title: 'Master Wilayah Kemendagri & Isolasi Tenant', desc: 'Integrasi database kode desa Kemendagri 10 digit dan isolasi penuh data antar instansi desa.' },
  { version: 'v1.2', date: 'Nov 2026', title: 'WhatsApp Gateway & Bukti Aspirasi Cloud', desc: 'Notifikasi status layanan warga otomatis ke WhatsApp dan penyimpanan bukti foto aspirasi di cloud.' },
];
