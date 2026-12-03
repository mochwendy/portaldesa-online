import { useEffect } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import useActiveModules from '@/hooks/useActiveModules';

const DefaultFallback = () => (
  <div className="fixed inset-0 flex items-center justify-center">
    <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
    <span className="sr-only">Memuat halaman...</span>
  </div>
);

export default function PublicProtectedRoute({ fallback = <DefaultFallback /> }) {
  const { isModuleActive, loading: modulesLoading } = useActiveModules();
  const location = useLocation();
  const navigate = useNavigate();

  // Module to route mapping for public pages
  const PUBLIC_MODULE_ROUTES = {
    '/': 'dashboard',
    '/beranda': 'dashboard',
    '/profil-desa': 'profil',
    '/perangkat-desa': 'perangkat',
    '/berita': 'berita',
    '/berita/': 'berita',
    '/rencana-pembangunan': 'pembangunan',
    '/transparansi-apbdes': 'apbdes',
    '/layanan-surat': 'surat',
    '/marketplace-umkm': 'umkm',
    '/aspirasi': 'aspirasi',
    '/pengumuman': 'pengumuman',
    '/kontak-darurat': 'kontak_darurat',
    '/realisasi-pembangunan': 'realisasi',
    '/verifikasi-surat': 'surat',
    '/unduh-surat': 'surat',
    '/daftar-umkm': 'umkm',
  };

  // Get module key for current path
  const getModuleKey = (pathname) => {
    // Exact match first
    if (PUBLIC_MODULE_ROUTES[pathname]) {
      return PUBLIC_MODULE_ROUTES[pathname];
    }
    // Prefix match for dynamic routes (e.g., /berita/:id)
    for (const [route, module] of Object.entries(PUBLIC_MODULE_ROUTES)) {
      if (route !== '/' && pathname.startsWith(route + '/')) {
        return module;
      }
    }
    return null;
  };

  const moduleKey = getModuleKey(location.pathname);
  const shouldRedirect = moduleKey && !isModuleActive(moduleKey);

  // Redirect if module is not active
  useEffect(() => {
    if (shouldRedirect) {
      navigate('/', { replace: true });
    }
  }, [shouldRedirect, navigate]);

  if (modulesLoading || shouldRedirect) {
    return fallback;
  }

  return <Outlet />;
}