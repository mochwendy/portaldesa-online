import BansosAdmin from '@/pages/admin/BansosAdmin';
import AsetDesaAdmin from '@/pages/admin/AsetDesaAdmin';
import ErrorBoundary from '@/lib/ErrorBoundary';
import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider, useQueryClient } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { SupabaseRealtimeSync } from '@/hooks/useSupabaseRealtime'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { SUPER_ADMIN_CREDENTIALS, AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';
import ProtectedRoute from '@/components/ProtectedRoute';
import PublicProtectedRoute from '@/components/PublicProtectedRoute';
import Layout from '@/components/Layout';
import PublicLayout from '@/components/public/PublicLayout';
import Login from '@/pages/Login';
import VerifyDocPage from '@/pages/VerifyDocPage';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import Mfa from '@/pages/Mfa';

// Mengarahkan tamu ke halaman masuk sambil menyimpan tujuan awal (mis. /admin/surat).
const ToLogin = () => (
  <Navigate
    to={`/login?returnTo=${encodeURIComponent(window.location.pathname + window.location.search)}`}
    replace
  />
);

// Subdomain detection for back office access
const detectSubdomainAndRedirect = ({ isAuthenticated, user }) => {
  if (typeof window === 'undefined') return null;
  
  const hostname = window.location.hostname.toLowerCase();
  const isAdminSubdomain = hostname.startsWith('admin.') || hostname.startsWith('backoffice.');
  
  if (isAdminSubdomain) {
    // If on admin subdomain, redirect to admin area
    if (!isAuthenticated) {
      return <Navigate to="/login?returnTo=/admin" replace />;
    }
    
    // Check if user has admin permissions
    const allowedRoles = ['SU', 'ADM', 'KADES', 'SEKDES', 'STAF'];
    if (user && allowedRoles.includes(user.role)) {
      return <Navigate to="/admin/dashboard" replace />;
    } else {
      // User doesn't have admin permissions, redirect to public site
      return <Navigate to="/" replace />;
    }
  }
  
  return null;
};

// Public website pages
import Beranda from '@/pages/public/Beranda';
import LandingRootRouter from '@/components/saas/LandingRootRouter';
import { resolveTenantFromHost } from '@/lib/tenantConfig';
import BeritaPublik from '@/pages/public/BeritaPublik';
import BeritaDetail from '@/pages/public/BeritaDetail';
import ProfilDesaPublik from '@/pages/public/ProfilDesaPublik';
import PerangkatDesaPublik from '@/pages/public/PerangkatDesaPublik';
import TransparansiAPBDesPublik from '@/pages/public/TransparansiAPBDesPublik';
import LayananSuratPublik from '@/pages/public/LayananSuratPublik';
import MarketplaceUMKM from '@/pages/public/MarketPlaceUMKM';
import RencanaPembangunanPublik from '@/pages/public/RencanaPembangunanPublik';
import RealisasiPembangunanPublik from '@/pages/public/RealisasiPembangunanPublik';
import DaftarUMKM from '@/pages/public/DaftarUMKM';
import AspirasiWarga from '@/pages/public/AspirasiWarga';
import PengumumanPublik from '@/pages/public/PengumumanPublik';
import VerifikasiSurat from '@/pages/public/VerifikasiSurat';
import UnduhSurat from '@/pages/public/UnduhSurat';

// Admin/CMS pages
import Dashboard from '@/pages/Dashboard';
import Penduduk from '@/pages/Penduduk';
import LayananSurat from '@/pages/LayananSurat';
import TransparansiAPBDes from '@/pages/TransparansiAPBDes';
import UMKM from '@/pages/UMKM';
import Pengumuman from '@/pages/Pengumuman';
import ProfilDesa from '@/pages/ProfilDesa';
import IntegrasiSistem from '@/pages/IntegrasiSistem';
import BeritaAdmin from '@/pages/admin/BeritaAdmin';
import PerangkatDesaAdmin from '@/pages/admin/PerangkatDesaAdmin';
import UsulanPembangunanAdmin from '@/pages/admin/UsulanPembangunanAdmin';
import UserGroups from '@/pages/admin/UserGroups';
import UserAccounts from '@/pages/admin/UserAccounts';
import MenuPortalAdmin from '@/pages/admin/MenuPortalAdmin';
import PengaturanWebsite from '@/pages/admin/PengaturanWebsite';
import RealisasiPembangunanAdmin from '@/pages/admin/RealisasiPembangunanAdmin';
import AspirasiAdmin from '@/pages/admin/AspirasiAdmin';
import KontakDaruratAdmin from '@/pages/admin/KontakDaruratAdmin';
import ManajemenModulAdmin from '@/pages/admin/ManajemenModulAdmin';
import PermohonanSaasAdmin from '@/pages/admin/PermohonanSaasAdmin';
import SaasCmsAdmin from '@/pages/admin/SaasCmsAdmin';
import TagihanLisensiAdmin from '@/pages/admin/TagihanLisensiAdmin';
import MitraWilayahAdmin from '@/pages/admin/MitraWilayahAdmin';
import AkunLintasKlienAdmin from '@/pages/admin/AkunLintasKlienAdmin';
import PenggunaOfficialAdmin from '@/pages/admin/PenggunaOfficialAdmin';
import HelpdeskKlienAdmin from '@/pages/admin/HelpdeskKlienAdmin';
import HelpdeskPusatAdmin from '@/pages/admin/HelpdeskPusatAdmin';
import SaasOfficialDashboard from '@/pages/admin/SaasOfficialDashboard';
import WilayahDashboard from '@/pages/wilayah/WilayahDashboard';
import ProposalGeneratorAdmin from '@/pages/admin/ProposalGeneratorAdmin';
import LogAktivitasPusatAdmin from '@/pages/admin/LogAktivitasPusatAdmin';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, isAuthenticated, user } = useAuth();

  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 50%, #2563eb 100%)' }}>
        <div className="flex flex-col items-center gap-4 text-center">
          <img src="/logo-kelola-desa.png" alt="KELOLA DESA" className="w-28 h-28 rounded-full object-contain animate-spin bg-white/10 p-2" style={{ animationDuration: '2s', animationTimingFunction: 'linear', filter: 'drop-shadow(0 4px 12px rgba(0,0,0,0.3))' }} />
          <p className="text-white font-medium text-base" style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif", opacity: 0.9 }}>KELOLA DESA — Memuat Portal Desa...</p>
        </div>
      </div>
    );
  }

  if (authError?.type === 'user_not_registered') {
    return <UserNotRegisteredError />;
  }

  // Catatan: Untuk website publik berfungsi tanpa login, atur visibilitas app
  // ke "Public" di Dashboard → App Settings → General → App Visibility.
  // ProtectedRoute akan menangani redirect ke login untuk halaman admin.

  return (
    <ErrorBoundary>
      {/* Subdomain detection for back office access */}
      {detectSubdomainAndRedirect({ isAuthenticated, user })}
      
      <Routes>
        {/* Auth routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/verify-doc" element={<VerifyDocPage />} />
        <Route path="/admin/login" element={<Navigate to="/login" replace />} />
        <Route path="/auth/callback" element={<Navigate to="/login" replace />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/mfa" element={<Mfa />} />

      {/* SaaS Marketing Root Route */}
      {resolveTenantFromHost().mode === 'SAAS_MARKETING' && (
        <Route path="/" element={<LandingRootRouter />} />
      )}

      {/* Public website routes */}
      <Route element={<PublicLayout />}>
        <Route element={<PublicProtectedRoute />}>
          {resolveTenantFromHost().mode !== 'SAAS_MARKETING' && (
            <Route path="/" element={<Beranda />} />
          )}
          <Route path="/berita" element={<BeritaPublik />} />
          <Route path="/berita/:id" element={<BeritaDetail />} />
          <Route path="/pengumuman" element={<PengumumanPublik />} />
          <Route path="/profil-desa" element={<ProfilDesaPublik />} />
          <Route path="/perangkat-desa" element={<PerangkatDesaPublik />} />
          <Route path="/transparansi-apbdes" element={<TransparansiAPBDesPublik />} />
          <Route path="/layanan-surat" element={<LayananSuratPublik />} />
          <Route path="/marketplace-umkm" element={<MarketplaceUMKM />} />
          <Route path="/daftar-umkm" element={<DaftarUMKM />} />
          <Route path="/aspirasi" element={<AspirasiWarga />} />
          <Route path="/verifikasi-surat" element={<VerifikasiSurat />} />
          <Route path="/verifikasi-surat/:kode" element={<VerifikasiSurat />} />
          <Route path="/unduh-surat" element={<UnduhSurat />} />
          <Route path="/rencana-pembangunan" element={<RencanaPembangunanPublik />} />
          <Route path="/realisasi-pembangunan" element={<RealisasiPembangunanPublik />} />
        </Route>
      </Route>

      {/* Jalur Eksekutif Wilayah (Kabupaten & Kecamatan) */}
      <Route element={<ProtectedRoute unauthenticatedElement={<ToLogin />} />}>
        <Route path="/wilayah/dashboard" element={<WilayahDashboard />} />
      </Route>

      {/* Admin/CMS routes */}
      <Route element={<ProtectedRoute unauthenticatedElement={<ToLogin />} />}>
        <Route element={<Layout />}>
          <Route path="/admin" element={(resolveTenantFromHost().mode === 'SAAS_MARKETING' && ((user?.group_code || user?.grup_kode || "").toUpperCase() === 'SU' || (!(user?.group_code || user?.grup_kode) && user?.email === SUPER_ADMIN_CREDENTIALS.email))) ? <SaasOfficialDashboard /> : <Dashboard />} />
          <Route path="/admin/dashboard" element={(resolveTenantFromHost().mode === 'SAAS_MARKETING' && ((user?.group_code || user?.grup_kode || "").toUpperCase() === 'SU' || (!(user?.group_code || user?.grup_kode) && user?.email === SUPER_ADMIN_CREDENTIALS.email))) ? <SaasOfficialDashboard /> : <Dashboard />} />
          <Route path="/admin/penduduk" element={<Penduduk />} />
          <Route path="/admin/surat" element={<LayananSurat />} />
          <Route path="/admin/apbdes" element={<TransparansiAPBDes />} />
          <Route path="/admin/pembangunan" element={<UsulanPembangunanAdmin />} />
          <Route path="/admin/umkm" element={<UMKM />} />
          <Route path="/admin/pengumuman" element={<Pengumuman />} />
          <Route path="/admin/profil-desa" element={<ProfilDesa />} />
          <Route path="/admin/berita" element={<BeritaAdmin />} />
          <Route path="/admin/perangkat" element={<PerangkatDesaAdmin />} />
          <Route path="/admin/perangkat-desa" element={<PerangkatDesaAdmin />} />
          <Route path="/admin/integrasi" element={<IntegrasiSistem />} />
          <Route path="/admin/pengguna" element={<UserAccounts />} />
          <Route path="/admin/pengguna/akun" element={<UserAccounts />} />
          <Route path="/admin/users" element={<UserAccounts />} />
          <Route path="/admin/pengguna/grup" element={<UserGroups />} />
          <Route path="/admin/menu-portal" element={<MenuPortalAdmin />} />
          <Route path="/admin/pengaturan-website" element={<PengaturanWebsite />} />
          <Route path="/admin/realisasi" element={<RealisasiPembangunanAdmin />} />
          <Route path="/admin/aspirasi" element={<AspirasiAdmin />} />
          <Route path="/admin/kontak-darurat" element={<KontakDaruratAdmin />} />
          <Route path="/admin/bansos" element={<BansosAdmin />} />
          <Route path="/admin/aset-desa" element={<AsetDesaAdmin />} />
          <Route path="/admin/manajemen-modul" element={<ManajemenModulAdmin />} />
          <Route path="/admin/permohonan-saas" element={<PermohonanSaasAdmin />} />
          <Route path="/admin/cms-saas" element={<SaasCmsAdmin />} />
          <Route path="/admin/tagihan-lisensi" element={<TagihanLisensiAdmin />} />
          <Route path="/admin/proposal-generator" element={<ProposalGeneratorAdmin />} />
          <Route path="/admin/log-aktivitas" element={<LogAktivitasPusatAdmin />} />
          <Route path="/admin/mitra-wilayah" element={<MitraWilayahAdmin />} />
          <Route path="/admin/akun-lintas-klien" element={<AkunLintasKlienAdmin />} />
          <Route path="/admin/pengguna-official" element={<PenggunaOfficialAdmin />} />
          <Route path="/admin/helpdesk-klien" element={<HelpdeskKlienAdmin />} />
          <Route path="/admin/helpdesk-pusat" element={<HelpdeskPusatAdmin />} />
        </Route>
      </Route>

      <Route path="*" element={<PageNotFound />} />
    </Routes>
    </ErrorBoundary>
  );
};

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <SupabaseRealtimeSync />
          <AuthenticatedApp />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App