import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import useAccessPermissions from '@/hooks/useAccessPermissions';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';

const DefaultFallback = () => (
  <div className="fixed inset-0 flex items-center justify-center">
    <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
    <span className="sr-only">Memuat sesi...</span>
  </div>
);

export default function ProtectedRoute({ fallback = <DefaultFallback />, unauthenticatedElement }) {
  const { isAuthenticated, isLoadingAuth, authChecked, authError, checkUserAuth, user: authUser } = useAuth();
  const { canAccess, isSuperAdmin, user, loading: permLoading } = useAccessPermissions();
  const location = useLocation();

  useEffect(() => {
    if (!authChecked && !isLoadingAuth) {
      checkUserAuth();
    }
  }, [authChecked, isLoadingAuth, checkUserAuth]);

  if (isLoadingAuth || !authChecked) {
    return fallback;
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    }
    return unauthenticatedElement;
  }

  if (!isAuthenticated) {
    return unauthenticatedElement;
  }

  // Check route-level permission
  const moduleKey = getModuleFromPath(location.pathname);
  
  // Super Admin has access to everything
  if (isSuperAdmin) {
    return <Outlet />;
  }
  
  // For non-super-admin, check permission
  if (moduleKey && !canAccess(moduleKey, 'view')) {
    return (
      <div className="max-w-md mx-auto mt-16 bg-card border border-border rounded-2xl p-8 text-center shadow-sm">
        <div className="w-14 h-14 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
          <svg className="w-7 h-7 text-destructive" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <h2 className="font-heading font-bold text-lg text-foreground">Akses Ditolak</h2>
        <p className="text-sm text-muted-foreground mt-2">
          Grup <span className="font-semibold text-foreground">{user?.grup_nama || 'Tanpa Grup'}</span> tidak memiliki
          hak akses untuk membuka menu ini.
        </p>
      </div>
    );
  }

  return <Outlet />;
}

function getModuleFromPath(pathname) {
  const moduleMap = {
    '/admin': 'dashboard',
    '/admin/penduduk': 'penduduk',
    '/admin/surat': 'surat',
    '/admin/pembangunan': 'pembangunan',
    '/admin/realisasi': 'realisasi',
    '/admin/apbdes': 'apbdes',
    '/admin/umkm': 'umkm',
    '/admin/berita': 'berita',
    '/admin/aspirasi': 'aspirasi',
    '/admin/kontak-darurat': 'kontak_darurat',
    '/admin/profil-desa': 'profil',
    '/admin/pengaturan-website': 'website',
    '/admin/pengguna/grup': 'pengguna_grup',
    '/admin/pengguna/akun': 'pengguna_akun',
    '/admin/manajemen-modul': 'manajemen_modul',
  };
  
  // Handle exact matches and prefix matches
  for (const [path, module] of Object.entries(moduleMap)) {
    if (pathname === path || pathname.startsWith(path + '/')) {
      return module;
    }
  }
  
  return null;
}
