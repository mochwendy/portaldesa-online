import { useEffect, useRef } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/lib/AuthContext';
import useAccessPermissions from '@/hooks/useAccessPermissions';
import useActiveModules from '@/hooks/useActiveModules';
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
  const { isModuleActive, loading: modulesLoading } = useActiveModules();
  const location = useLocation();
  const navigate = useNavigate();
  
  const checkAuthRef = useRef(false);
  const redirectRef = useRef(false);

  // Only trigger checkUserAuth once when needed, prevent race conditions
  useEffect(() => {
    if (!authChecked && !isLoadingAuth && !checkAuthRef.current) {
      checkAuthRef.current = true;
      checkUserAuth();
    }
    // Reset checkAuthRef when authChecked becomes true
    if (authChecked) {
      checkAuthRef.current = false;
    }
  }, [authChecked, isLoadingAuth, checkUserAuth]);

  // Handle redirect only once to prevent loops
  useEffect(() => {
    if (!isLoadingAuth && authChecked && !isAuthenticated && !redirectRef.current) {
      redirectRef.current = true;
      // Small delay to allow state to settle
      setTimeout(() => {
        navigate('/login', { replace: true, state: { from: location.pathname } });
      }, 0);
    } else if (isAuthenticated) {
      redirectRef.current = false;
    }
  }, [isAuthenticated, isLoadingAuth, authChecked, navigate, location.pathname]);

  if (isLoadingAuth || !authChecked || modulesLoading) {
    return fallback;
  }

  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    }
    return unauthenticatedElement;
  }

  if (!isAuthenticated) {
    // Don't render unauthenticatedElement immediately if redirect is pending
    // The redirect effect above will handle navigation
    return unauthenticatedElement;
  }

  // Check route-level permission
  const moduleKey = getModuleFromPath(location.pathname);
  
  // Super Admin (SU) has access to ALL modules regardless of active_modules setting
  if (isSuperAdmin) {
    return <Outlet />;
  }
  
  // For non-super-admin, check BOTH permission AND active module
  if (moduleKey && (!canAccess(moduleKey, 'view') || !isModuleActive(moduleKey))) {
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
