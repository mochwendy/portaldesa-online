// Consolidated module registry - single source of truth for all modules in SIMDESTA
// Derived from: src/lib/adminModules.js, src/hooks/useActiveModules.js, src/components/Layout.jsx (ALL_MODULES)
// Updated to include bansos, aset_desa, pengguna_grup per package preset mapping

// Canonical tenant module keys — must match navItems/module keys in Layout.jsx,
// useActiveModules.js MODULE_ROUTE_MAP, and adminModules.js ADMIN_MODULES.
const BASE_MODULES = [
  'dashboard',
  'penduduk',
  'surat',
  'pembangunan',
  'realisasi',
  'apbdes',
  'umkm',
  'bansos',
  'aset_desa',
  'berita',
  'perangkat',
  'pengumuman',
  'aspirasi',
  'kontak_darurat',
  'profil',
  'integrasi',
  'menu_portal',
  'website',
  'pengguna_grup',
  'pengguna_akun',
  'manajemen_modul', // Super Admin only (Kendali Pusat)
];

import { Package, Layers, Crown } from 'lucide-react';

// Map to package presets - this ensures package presets align with actual module availability
export const MODULE_PRESETS = {
  starter: {
    name: 'Starter',
    label: 'Starter',
    icon: Package,
    badge: '7 Modul',
    badgeColor: 'bg-sky-100 text-sky-800',
    modules: [
      'dashboard',
      'penduduk',
      'berita',
      'pengumuman',
      'perangkat_desa',
      'profil',
      'website',
    ],
  },
  reguler: {
    name: 'Reguler',
    label: 'Reguler',
    icon: Layers,
    badge: '13 Modul',
    badgeColor: 'bg-blue-100 text-blue-800',
    modules: [
      'dashboard',
      'penduduk',
      'berita',
      'pengumuman',
      'perangkat_desa',
      'profil',
      'website',
      'layanan_surat',
      'bansos',
      'aspirasi',
      'apbdes',
      'menu_portal',
      'pengguna_akun',
      'pengguna_grup',
    ],
  },
  premium: {
    name: 'Premium',
    label: 'Premium',
    icon: Crown,
    badge: '18 Modul',
    badgeColor: 'bg-indigo-100 text-indigo-800',
    modules: [
      'dashboard',
      'penduduk',
      'berita',
      'pengumuman',
      'perangkat_desa',
      'profil',
      'website',
      'layanan_surat',
      'bansos',
      'aspirasi',
      'apbdes',
      'menu_portal',
      'pengguna_akun',
      'usulan_pembangunan',
      'realisasi_pembangunan',
      'aset_desa',
      'umkm',
      'pengguna_grup',
      'integrasi',
      'kontak_darurat',
    ],
  },
  custom: {
    name: 'Mode Custom',
    label: 'Mode Custom',
    icon: Layers,
    badgeColor: 'bg-slate-100 text-slate-800',
    modules: BASE_MODULES, // full access when custom mode is active
  },
};

// Source of truth - master module list (used by Layout.jsx and sidebar)
export const ALL_MODULES = BASE_MODULES;

// For route mapping (admin vs public paths)
export const ADMIN_MODULE_ROUTE_MAP = {
  dashboard: '/admin',
  penduduk: '/admin/penduduk',
  surat: '/admin/surat',
  pembangunan: '/admin/pembangunan',
  realisasi: '/admin/realisasi',
  apbdes: '/admin/apbdes',
  umkm: '/admin/umkm',
  berita: '/admin/berita',
  perangkat: '/admin/perangkat-desa',
  pengumuman: '/admin/pengumuman',
  aspirasi: '/admin/aspirasi',
  kontak_darurat: '/admin/kontak-darurat',
  profil: '/admin/profil-desa',
  integrasi: '/admin/integrasi',
  menu_portal: '/admin/menu-portal',
  website: '/admin/pengaturan-website',
  pengguna_grup: '/admin/pengguna/grup',
  pengguna_akun: '/admin/pengguna/akun',
  bansos: '/admin/bansos',
  aset_desa: '/admin/aset-desa',
  manajemen_modul: '/admin/manajemen-modul',
  manajemen_pengguna: '/admin/manajemen-pengguna',
};

// Public module route mappings
export const PUBLIC_MODULE_ROUTE_MAP = {
  apbdes: '/transparansi-apbdes',
  umkm: '/marketplace-umkm',
  penduduk: '/profil-desa',
  realisasi: '/realisasi-pembangunan',
  berita: '/berita',
  pengumuman: '/pengumuman',
  aspirasi: '/aspirasi',
  surat: '/layanan-surat',
  perangkat: '/perangkat-desa',
  profil: '/profil-desa',
  pembangunan: '/rencana-pembangunan',
};

export default {
  ALL_MODULES,
  MODULE_PRESETS,
  ADMIN_MODULE_ROUTE_MAP,
  PUBLIC_MODULE_ROUTE_MAP,
};