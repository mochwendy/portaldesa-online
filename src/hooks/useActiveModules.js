import { useMemo } from 'react';
import useWebsiteSettings from './useWebsiteSettings';
import { useAuth } from '@/lib/AuthContext';
import { getCurrentAppId } from '@/lib/tenantConfig';

const DEFAULT_MODULES = [
  'dashboard',
  'penduduk',
  'surat',
  'pembangunan',
  'realisasi',
  'apbdes',
  'umkm',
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
  'bansos',
  'aset_desa',
];
export const MODULE_ROUTE_MAP = {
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
};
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

export default function useActiveModules() {
  const { settings, loading } = useWebsiteSettings();
  const { user } = useAuth();
  const appId = getCurrentAppId();
  const userGroup = user?.grup_kode || user?.group_code;
  // Debug log for module tracing after hard refresh
  console.log('[DebugModules]', { appId, activeModules: settings?.active_modules, userGroup });

  const activeModules = useMemo(() => {
    const raw = settings?.active_modules;
    if (!raw) return DEFAULT_MODULES;
    
    // Support both Array string and Object boolean formats
    if (Array.isArray(raw)) {
      return raw.length > 0 ? raw : DEFAULT_MODULES;
    } else if (typeof raw === 'object') {
      const active = Object.keys(raw).filter(key => raw[key] === true || raw[key] === 'true');
      return active.length > 0 ? active : DEFAULT_MODULES;
    }
    return DEFAULT_MODULES;
  }, [settings?.active_modules]);

  const isModuleActive = (moduleKey) => {
    if (!moduleKey) return true;
    if (moduleKey === 'dashboard') return true;
    return activeModules.includes(moduleKey);
  };

  const getActiveAdminRoutes = () => {
    return Object.entries(MODULE_ROUTE_MAP)
      .filter(([key]) => isModuleActive(key))
      .map(([, route]) => route);
  };

  const getActivePublicRoutes = () => {
    return Object.entries(PUBLIC_MODULE_ROUTE_MAP)
      .filter(([key]) => isModuleActive(key))
      .map(([, route]) => route);
  };

  return {
    activeModules,
    isModuleActive,
    loading,
    getActiveAdminRoutes,
    getActivePublicRoutes,
    MODULE_ROUTE_MAP,
    PUBLIC_MODULE_ROUTE_MAP,
  };
}