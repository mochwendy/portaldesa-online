import React, { useState, useMemo, useEffect } from 'react';
import { Outlet, NavLink, useLocation, Link, useNavigate } from 'react-router-dom';
import { LayoutGrid,
  LayoutDashboard, Users, FileText, Wallet, Store,
  Building2, Menu, ShieldCheck,
  Newspaper, UserCog, Globe, ClipboardList, HardHat,
  ShieldAlert, Loader2, UserRound, MessagesSquare, LogOut, Phone, Sliders, Crown, Database, Inbox, FileCheck2, Handshake, LifeBuoy, Printer, Activity,
  HeartHandshake, Landmark
} from 'lucide-react';
import { useAuth, SUPER_ADMIN_CREDENTIALS, ROLE_LEVELS, GROUP_CODES, GROUP_LABELS } from '@/lib/AuthContext';
import useAccessPermissions from '@/hooks/useAccessPermissions';
import useActiveModules from '@/hooks/useActiveModules';
import AkunBelumTerdaftar from '@/components/admin/AkunBelumTerdaftar';
import PortalNotifications from '@/components/admin/PortalNotifications';
import SaasLeadNotifications from '@/components/admin/SaasLeadNotifications';
import useWebsiteSettings from '@/hooks/useWebsiteSettings';
import { getCurrentAppId, resolveTenantFromHost, getTerminologiWilayah } from '@/lib/tenantConfig';
import { getSettingsCache } from '@/lib/websiteSettings';
import { Image } from '@/components/ui/image';
import { getValidNamaDesa, getLogoUrl } from '@/lib/websiteSettings';

const LoadingScreen = () => (
  <div className="fixed inset-0 flex items-center justify-center bg-slate-50 z-50">
    <div className="flex flex-col items-center gap-4">
      <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      <p className="text-sm text-slate-500">Memuat sesi...</p>
    </div>
  </div>
);

// Module keys must match adminModules.js (source of truth for permissions)
const ALL_MODULES = {
  dashboard: 'Dashboard',
  penduduk: 'Data Penduduk',
  surat: 'Layanan Surat',
  pembangunan: 'Usulan Pembangunan',
  realisasi: 'Realisasi Pembangunan',
  apbdes: 'Transparansi APBDes',
  umkm: 'UMKM & BUMDes',
  berita: 'Berita Desa',
  perangkat: 'Perangkat Desa',
  pengumuman: 'Pengumuman',
  aspirasi: 'Aspirasi Warga',
  kontak_darurat: 'Nomor Darurat',
  profil: 'Profil Desa',
  integrasi: 'Integrasi Sistem',
  menu_portal: 'Pengaturan Menu Portal',
  website: 'Pengaturan Aplikasi',
  pengguna_grup: 'Grup Pengguna',
  pengguna_akun: 'Akun Pengguna',
  bansos: 'Manajemen Bantuan Sosial (Bansos)',
  aset_desa: 'Inventarisasi Aset & Tanah Kas Desa',
};

const navItems = [
  { section: 'Menu Utama' },
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true, module: 'dashboard' },

  { section: 'Pelayanan & Kependudukan' },
  { to: '/admin/penduduk', label: 'Data Penduduk', icon: Users, module: 'penduduk' },
  { to: '/admin/surat', label: 'Layanan Surat', icon: FileText, module: 'surat' },
  { to: '/admin/aspirasi', label: 'Aspirasi Warga', icon: MessagesSquare, module: 'aspirasi' },
  { to: '/admin/kontak-darurat', label: 'Nomor Darurat', icon: Phone, module: 'kontak_darurat' },

  { section: 'Keuangan, Pembangunan & Aset' },
  { to: '/admin/apbdes', label: 'Transparansi APBDes', icon: Wallet, module: 'apbdes' },
  { to: '/admin/pembangunan', label: 'Usulan Pembangunan', icon: ClipboardList, module: 'pembangunan' },
  { to: '/admin/realisasi', label: 'Realisasi Pembangunan', icon: HardHat, module: 'realisasi' },
  { to: '/admin/aset-desa', label: 'Aset & Tanah Kas Desa', icon: Landmark, module: 'aset_desa' },

  { section: 'Kesejahteraan / Kesra' },
  { to: '/admin/bansos', label: 'Bantuan Sosial', icon: HeartHandshake, module: 'bansos' },
  { to: '/admin/umkm', label: 'UMKM & BUMDes', icon: Store, module: 'umkm' },

  { section: 'Kelembagaan' },
  { to: '/admin/profil-desa', label: 'Profil Desa', icon: Building2, module: 'profil' },
  { to: '/admin/perangkat', label: 'Perangkat Desa', icon: Building2, module: 'perangkat' },
  { to: '/admin/berita', label: 'Berita Desa', icon: Newspaper, module: 'berita' },
  { to: '/admin/pengumuman', label: 'Pengumuman', icon: Newspaper, module: 'pengumuman' },

  { section: 'Pengaturan Sistem' },
  { to: '/admin/menu-portal', label: 'Pengaturan Menu Portal', icon: Menu, module: 'menu_portal' },
  { to: '/admin/pengaturan-website', label: 'Pengaturan Aplikasi', icon: Globe, module: 'website' },
  { to: '/admin/integrasi', label: 'Integrasi Sistem', icon: Globe, module: 'integrasi' },
  { to: '/admin/helpdesk-klien', label: 'Helpdesk & Bantuan', icon: LifeBuoy, module: 'dashboard' },
  { to: '/admin/manajemen-modul', label: 'Manajemen Klien', icon: Sliders, module: 'website', superAdminOnly: true },

  { section: 'Pengaturan Pengguna' },
  { to: '/admin/pengguna/grup', label: 'Grup & Hak Akses', icon: ShieldCheck, module: 'pengguna_grup' },
  { to: '/admin/pengguna/akun', label: 'Akun Pengguna', icon: UserCog, module: 'pengguna_akun' },
];

// Platform SaaS Control Center nav items (only shown in Super User Control Center mode)
const platformSaaSNavItems = [
  { section: 'UTAMA' },
  { to: '/admin', label: 'Dashboard Official', icon: Database, end: true, module: 'dashboard' },
  { to: '/wilayah/dashboard', label: 'Kendali Wilayah (Kab/Kec)', icon: Landmark, module: 'dashboard', superAdminOnly: true },
  { section: 'AKUISISI & KEMITRAAN' },
  { to: '/admin/permohonan-saas', label: 'Permohonan Demo & Mitra', icon: Inbox, module: 'website', superAdminOnly: true },
  { to: '/admin/mitra-wilayah', label: 'Manajemen Mitra Wilayah', icon: Handshake, module: 'website', superAdminOnly: true },
  { to: '/admin/proposal-generator', label: 'Penawaran Resmi (PDF)', icon: Printer, module: 'website', superAdminOnly: true },
  { section: 'OPERASIONAL KLIEN' },
  { to: '/admin/manajemen-modul', label: 'Manajemen Klien & Paket', icon: Sliders, module: 'website', superAdminOnly: true },
  { to: '/admin/akun-lintas-klien', label: 'Akun Admin Lintas Klien', icon: UserCog, module: 'website', superAdminOnly: true },
  { to: '/admin/pengguna/grup', label: 'Grup & Hak Akses', icon: ShieldCheck, module: 'website', superAdminOnly: true },
  { to: '/admin/pengguna', label: 'Seluruh Pengguna Desa', icon: Users, end: true, module: 'website', superAdminOnly: true },
  { to: '/admin/helpdesk-pusat', label: 'Tiket Helpdesk Klien', icon: LifeBuoy, module: 'website', superAdminOnly: true },
  { section: 'KEUANGAN & SISTEM' },
  { to: '/admin/tagihan-lisensi', label: 'Tagihan, Kontrak & Lisensi', icon: FileCheck2, module: 'website', superAdminOnly: true },
  { to: '/admin/log-aktivitas', label: 'Log Aktivitas Lintas Klien', icon: Activity, module: 'website', superAdminOnly: true },
  { to: '/admin/cms-saas', label: 'Pengaturan Halaman Depan', icon: Globe, module: 'website', superAdminOnly: true },
  { to: '/admin/pengguna-official', label: 'Pengguna & Mitra Official', icon: ShieldCheck, module: 'website', superAdminOnly: true },
];

export default function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsedSections, setCollapsedSections] = useState({});
  const toggleSection = (sec) => setCollapsedSections((prev) => ({ ...prev, [sec]: !prev[sec] }));
  
  const location = useLocation();
  const navigate = useNavigate();
  const { isLoadingAuth } = useAuth();
  const { canAccess, group, user, loading, terdaftar, alasan, logout, permissions } = useAccessPermissions();
  const { settings } = useWebsiteSettings();
  const { activeModules, isModuleActive, loading: modulesLoading } = useActiveModules();

  // Resolve user group code supporting multiple field names; demo_* users treated as ADM
  const userGroupCode = user?.grup_kode || user?.group_code || user?.role || (user?.username?.startsWith('demo_') ? 'ADM' : undefined);
  // Empty-array/empty-object checks on active modules & group permissions
  const activeModulesEmpty = !settings?.active_modules || (Array.isArray(settings?.active_modules) && settings?.active_modules.length === 0) || (typeof settings?.active_modules === 'object' && !Array.isArray(settings?.active_modules) && Object.keys(settings?.active_modules || {}).length === 0);
  const groupPerms = (userGroupCode === 'ADM') ? (permissions || {}) : {};
  const groupPermsEmpty = Object.keys(groupPerms).length === 0;
  // Fallback: for ADM group without stored permissions, grant all operational modules (premium)
  // REMOVED: NO ADM FALLBACK - ALL GROUPS MUST FOLLOW GROUP.PERMISSIONS STRICTLY
  const isAdmGroup = (userGroupCode === 'ADM');
  const hasStoredPerms = permissions && typeof permissions === 'object' && Object.keys(permissions).length > 0;
  const admFallback = false; // DISABLED - NO FALLBACK
  const localCanAccess = canAccess;
  // All other groups (ADM, KADES, SEKDES, STAF, WARGA, GUEST): MUST follow group.permissions strictly
  const effectiveGroup = (user?.group_code || user?.grup_kode || "").toUpperCase();
  const isSuperAdmin = effectiveGroup === GROUP_CODES.SU || (effectiveGroup === "" && user?.email === SUPER_ADMIN_CREDENTIALS.email);
  const roleLabel = isSuperAdmin ? 'Super Admin' : user?.role_label || 'Pengguna';

  // Detect Super User Platform Control Center mode
  // True when: on /admin/manajemen-modul route OR in SAAS_MARKETING mode (no tenant context)
  const tenantResolution = useMemo(() => resolveTenantFromHost(), [location.href]);
  const isSaasMarketingMode = tenantResolution.mode === 'SAAS_MARKETING';
  const isManajemenModulRoute = location.pathname === '/admin/manajemen-modul' || location.pathname === '/admin/permohonan-saas' || location.pathname === '/admin/cms-saas' || location.pathname === '/admin/tagihan-lisensi' || location.pathname === '/admin/mitra-wilayah' || location.pathname === '/admin/akun-lintas-klien' || location.pathname === '/admin/helpdesk-pusat' || location.pathname === '/admin/proposal-generator' || location.pathname === '/admin/log-aktivitas' || location.pathname === '/admin/pengguna' || location.pathname === '/admin/pengguna/grup' || location.pathname === '/admin/pengguna-official';
  const isSuperUserControlCenter = isSuperAdmin && (isManajemenModulRoute || isSaasMarketingMode);

  // Update favicon in Super User Control Center mode
  useEffect(() => {
    if (isSuperUserControlCenter) {
      const faviconLinks = document.querySelectorAll("link[rel*='icon']");
      faviconLinks.forEach((link) => {
        link.href = '/logo-kelola-desa.png?v=keloladesa';
      });
    }
  }, [isSuperUserControlCenter]);

  useEffect(() => {
    if (!isSuperUserControlCenter) {
      const namaDesa = getValidNamaDesa(settings) || 'Dashboard Admin';
      const brandLabel = getTerminologiWilayah(settings?.app_id || getCurrentAppId(), settings?.nama_desa).isKelurahan ? 'KELOLA KELURAHAN' : 'KELOLA DESA';
      document.title = `${brandLabel} — ${namaDesa}`;
      const logoUrl = getLogoUrl(settings) || '/logo-kelola-desa.png';
      document.querySelectorAll("link[rel*='icon']").forEach((link) => { link.href = logoUrl; });
    } else {
      document.title = 'KELOLA DESA — Kendali Pusat Super User';
    }
  }, [settings, isSuperUserControlCenter]);

  if (isLoadingAuth || modulesLoading) {
    return <LoadingScreen />;
  }

  // Determine which nav items to use based on mode
  const activeNavItems = isSuperUserControlCenter ? platformSaaSNavItems : navItems;

  // Filter navItems by BOTH active_modules (WebsiteSetting) AND group.permissions
  // Super Admin (SU) sees ALL modules regardless of active_modules setting
  // Other groups (ADM, KADES, SEKDES, STAF, WARGA, GUEST) see only modules that are BOTH active in WebsiteSetting AND allowed by group.permissions
  const OFFICIAL_ROLE_ROUTES = {
    OFFICIAL_SUPPORT: ['/admin', '/admin/manajemen-modul', '/admin/akun-lintas-klien', '/admin/pengguna/grup', '/admin/pengguna', '/admin/helpdesk-pusat', '/admin/log-aktivitas'],
    OFFICIAL_SALES: ['/admin', '/wilayah/dashboard', '/admin/permohonan-saas', '/admin/mitra-wilayah', '/admin/proposal-generator'],
    OFFICIAL_MITRA: ['/admin', '/wilayah/dashboard', '/admin/mitra-wilayah', '/admin/proposal-generator'],
  };
  const officialRole = (user?.official_role || 'SU').toUpperCase();
  const allowedOfficialPaths = isSuperUserControlCenter && officialRole !== 'SU' ? (OFFICIAL_ROLE_ROUTES[officialRole] || ['/admin']) : null;

  const isKelurahanTenant = getTerminologiWilayah(getCurrentAppId(), settings?.nama_desa).isKelurahan;
  const adaptKelurahanLabel = (label) => {
    if (!isKelurahanTenant || !label) return label;
    return String(label)
      .replace(/Transparansi APBDes/g, 'Transparansi DPA Kelurahan')
      .replace(/Aset & Tanah Kas Desa/g, 'Inventarisasi Aset Kelurahan')
      .replace(/Inventarisasi Aset & Tanah Kas Desa/g, 'Inventarisasi Aset Kelurahan')
      .replace(/UMKM & BUMDes/g, 'UMKM & Ekonomi Kelurahan')
      .replace(/Perangkat Desa/g, 'Perangkat Kelurahan')
      .replace(/Profil Desa/g, 'Profil Kelurahan')
      .replace(/Berita Desa/g, 'Berita Kelurahan')
      .replace(/Desa/g, 'Kelurahan');
  };

  const adaptedNavItems = activeNavItems.map((item) =>
    item.label ? { ...item, label: adaptKelurahanLabel(item.label) } : item
  );

  const rawFilteredNavItems = adaptedNavItems.filter((item) => {
    if (item.section) return true;
    if (allowedOfficialPaths && item.to && !allowedOfficialPaths.includes(item.to)) return false;
    if (item.section) return true;
    // Super admin only items (Kontrol Modul Aplikasi)
    if (item.superAdminOnly && !isSuperAdmin) return false;

    // For super admin: allow ALL modules (bypass active_modules check)
    if (isSuperAdmin) {
      if (item.children) {
        const hasAccessibleChildren = item.children.some((child) => 
          !child.superAdminOnly
        );
        return hasAccessibleChildren;
      }
      return true;
    }

    // For non-super-admin: check BOTH active_modules AND group.permissions (Default-Allow with Explicit-Deny for ADM)
    if (item.module) {
      if (item.module === 'dashboard') return true;
      if (!isModuleActive(item.module)) return false;

      // ADM group: Default-Allow if module is active unless explicitly denied
      const isAdmGroup = (userGroupCode === 'ADM' || userGroupCode === 'KADES');
      if (isAdmGroup) {
        const explicitPerm = permissions?.[item.module];
        if (explicitPerm && explicitPerm.view === false) return false;
        return true;
      }

      return localCanAccess(item.module, 'view');
    }

    // For children groups
    if (item.children) {
      const hasAccessibleChildren = item.children.some((child) => {
        if (child.superAdminOnly) return false;
        if (child.module === 'dashboard') return true;
        if (!isModuleActive(child.module)) return false;

        const isAdmGroup = (userGroupCode === 'ADM' || userGroupCode === 'KADES');
        if (isAdmGroup) {
          const explicitPerm = permissions?.[child.module];
          if (explicitPerm && explicitPerm.view === false) return false;
          return true;
        }

        return localCanAccess(child.module, 'view');
      });
      return hasAccessibleChildren;
    }

    return !isModuleActive(item.module) ? false : localCanAccess(item.module, 'view');
  });

  const filteredNavItems = rawFilteredNavItems.filter((item, idx, arr) => {
    if (!item.section) return true;
    const nextItem = arr[idx + 1];
    return Boolean(nextItem && !nextItem.section);
  });

  const allItems = filteredNavItems.filter((item) => !item.section).flatMap((item) => (item.children ? item.children : [item]));
  const currentModule = allItems.find((item) => item.to === location.pathname)?.module;
  // Block access if not super-admin and no permission OR module not active
  const officialRouteBlocked = Boolean(allowedOfficialPaths && location.pathname.startsWith('/admin') && !allowedOfficialPaths.includes(location.pathname));
  const blocked = !officialRouteBlocked && (!loading && currentModule && (!localCanAccess(currentModule, 'view') || !isModuleActive(currentModule)) && !isSuperAdmin && !admFallback);

  useEffect(() => {
    if (officialRouteBlocked) {
      navigate('/admin', { replace: true });
    }
  }, [officialRouteBlocked, navigate]);

  
const tenantBrandName = getTerminologiWilayah(getCurrentAppId(), settings?.nama_desa).isKelurahan ? 'KELOLA KELURAHAN' : 'KELOLA DESA';
  const rawPageLabel = allItems.find((item) => item.to === location.pathname)?.label;
  const pageLabel = rawPageLabel ? adaptKelurahanLabel(rawPageLabel) : tenantBrandName;
  const accountLabel = isSuperAdmin ? GROUP_LABELS.SU : (group?.nama || 'Tanpa Grup');

  // Area admin hanya untuk akun yang didaftarkan admin desa dan berstatus aktif.
  if (!loading && terdaftar === false) {
    return <AkunBelumTerdaftar alasan={alasan} email={user?.email} />;
  }

  // Check if current route has no permission or module not active (for non-super-admin)
  const isDisabledModule = !isSuperAdmin && !admFallback && currentModule && currentModule !== 'dashboard' && (!localCanAccess(currentModule, 'view') || !isModuleActive(currentModule));

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-72 bg-white border-r border-slate-200/80 flex flex-col transition-transform duration-300 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="p-6 border-b border-slate-200/80">
          <div className="flex items-center gap-3">
            {isSuperUserControlCenter ? (
              // Super User Control Center Branding - KELOLA DESA Logo
              <>
                <div className="w-11 h-11 rounded-xl bg-slate-50 flex items-center justify-center shadow-lg overflow-hidden border border-slate-200/50">
                  <Image src="/logo-kelola-desa.png" alt="KELOLA DESA Logo" className="w-8 h-8 object-contain" />
                </div>
                <div>
                  <h1 className="font-extrabold text-lg leading-tight tracking-tight text-slate-900">KELOLA DESA</h1>
                  <p className="text-xs text-slate-500">Kendali Pusat Super User</p>
                </div>
              </>
            ) : (
              // Tenant Desa Branding - Client Logo
              <>
                <div className="w-11 h-11 rounded-xl bg-slate-50 flex items-center justify-center shadow-lg overflow-hidden border border-slate-200/50">
                  {getLogoUrl(settings) ? (
                    <Image src={getLogoUrl(settings)} alt="Logo Desa" className="w-full h-full" fittingType="fit" onError={(e) => { e.target.src = '/logo-kelola-desa.png'; }} />
                  ) : (
                    <Image src="/logo-kelola-desa.png" alt="Logo Desa" className="w-full h-full" fittingType="fit" />
                  )}
                </div>
                <div>
                  <h1 className="font-extrabold text-lg leading-tight tracking-tight text-slate-900">{getValidNamaDesa(settings)}</h1>
                  <p className="text-xs text-blue-600">Tata Kelola {getTerminologiWilayah(getCurrentAppId(), getSettingsCache()?.nama_desa).jenis} Digital Terintegrasi</p>
                </div>
              </>
            )}
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3.5 py-4 space-y-1">
          {loading && (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="w-5 h-5 animate-spin text-slate-500/40" />
            </div>
          )}
          {!loading && (() => {
            let currentSec = 'Menu Utama';
            return filteredNavItems.map((item) => {
              if (item.section) {
                currentSec = item.section;
                const isCollapsed = Boolean(collapsedSections[item.section]);
                return (
                  <button
                    key={`section-${item.section}`}
                    type="button"
                    onClick={() => toggleSection(item.section)}
                    className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 mt-3.5 first:mt-0 mb-1 rounded-lg bg-slate-100/90 hover:bg-slate-200/70 border border-slate-200/70 transition-colors text-left"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span className="w-1 h-3.5 rounded-full bg-blue-600 shrink-0" />
                      <span className="text-[9.5px] font-black uppercase tracking-wide text-slate-700">
                        {item.section}
                      </span>
                    </span>
                    <span className="text-[10px] font-bold text-slate-400 shrink-0">
                      {isCollapsed ? '+' : '−'}
                    </span>
                  </button>
                );
              }
              if (collapsedSections[currentSec]) return null;
            if (item.children) {
              // Filter children by active_modules AND permissions
              // For Super Admin (SU): show ALL children without active_modules check
              // For other groups: check BOTH active_modules AND permissions
              const children = item.children.filter((child) => {
                if (child.superAdminOnly && !isSuperAdmin) return false;
                if (child.module === 'dashboard') return true;
                if (isSuperAdmin) return true; // Super Admin bypasses all checks
                if (child.module && !admFallback && !isModuleActive(child.module)) return false;
                return localCanAccess(child.module, 'view');
              });
              if (children.length === 0) return null;
              return (
                <div key={item.label} className="pt-2 space-y-1">
                  <div className="flex items-center gap-3 px-4 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <item.icon className="w-4 h-4 flex-shrink-0" />
                    {item.label}
                  </div>
                  {children.map((child) => {
                    const childIsActive = location.pathname === child.to || (child.to !== '/admin' && location.pathname.startsWith(child.to));
                    return (
                      <NavLink
                        key={child.to}
                        to={child.to}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive: navIsActive }) =>
                          `flex items-center gap-3 pl-9 pr-4 py-2.5 rounded-xl text-sm font-medium transition-all ${
                            navIsActive
                              ? 'bg-blue-50 text-blue-700 font-semibold border border-blue-100/80'
                              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                          }`}
                      >
                        <child.icon className={`w-4 h-4 flex-shrink-0 ${childIsActive ? 'text-blue-600' : 'text-slate-400'}`} />
                        {child.label}
                      </NavLink>
                    );
                  })}
                </div>
              );
            }

            // For super admin, show ALL items without any filtering (already filtered in filteredNavItems)
            const itemIsActive = item.end
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setMobileOpen(false)}
                className={({ isActive: navIsActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                    navIsActive
                      ? 'bg-blue-50 text-blue-700 font-semibold border border-blue-100/80'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <item.icon className={`w-5 h-5 flex-shrink-0 ${itemIsActive ? 'text-blue-600' : 'text-slate-600'}`} />
                  {item.label}
                </NavLink>
              );
            });
          })()}
        </nav>

        <div className="p-4 border-t border-slate-200/80 space-y-3 flex flex-col">
          <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-slate-50 border border-slate-200/80 mb-3">
            <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0">
              <UserRound className="w-4 h-4 text-slate-600" />
            </div>
            <div className="min-w-0 text-xs">
              <p className="font-semibold text-slate-900 truncate">
                {user?.full_name || (isSuperAdmin ? 'Pemilik Aplikasi' : 'Pengguna')}
              </p>
              <p className="text-slate-500/70 truncate">
                {isSuperAdmin
                  ? (user?.official_role && user.official_role !== 'SU'
                      ? `${user?.jabatan || user?.role_label || 'Tim Official'}`
                      : 'Pemilik Aplikasi — Super Admin')
                  : `${(getTerminologiWilayah(getCurrentAppId(), getSettingsCache()?.nama_desa).isKelurahan ? String(accountLabel || '').replace(/Desa/g, 'Kelurahan') : accountLabel)} · ${(getTerminologiWilayah(getCurrentAppId(), getSettingsCache()?.nama_desa).isKelurahan ? String(roleLabel || '').replace(/Kepala Desa/g, 'Lurah').replace(/Desa/g, 'Kelurahan') : roleLabel)}`}
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-2 w-full">
            {!isSuperUserControlCenter ? (
              <Link target="_blank" rel="noopener noreferrer"
                to={(() => {
                  const host = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
                  const isDedicatedTenantHost =
                    host.endsWith('.desa.id') || host.endsWith('.localhost') ||
                    (host.endsWith('.kelola-desa.id') && !['kelola-desa.id', 'www.kelola-desa.id', 'app.kelola-desa.id', 'staging.kelola-desa.id', 'portal.kelola-desa.id'].includes(host));
                  if (isDedicatedTenantHost) return '/';
                  const id = getCurrentAppId();
                  return id && id !== 'default' ? `/?app_id=${id}` : '/';
                })()}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors w-full justify-center"
              >
                <Globe className="w-4 h-4 flex-shrink-0" />
                Lihat Portal
              </Link>
            ) : (
              <a
                href="/?app_id=reset"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  localStorage.removeItem("simdesta_tenant_override");
                  sessionStorage.removeItem("simdesta_tenant_override");
                }}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 text-sm font-semibold transition-colors w-full justify-center"
              >
                <Globe className="w-4 h-4 flex-shrink-0" />
                Halaman Depan Official
              </a>
            )}
            <button
              onClick={() => {
                logout(false);
                navigate('/login', { replace: true });
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-slate-200 text-sm font-semibold transition-colors w-full justify-center"
            >
              <LogOut className="w-4 h-4" />
              Keluar / Logout
            </button>
          </div>
        </div>
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <main className="flex-1 min-w-0 flex flex-col bg-slate-50 min-h-screen text-slate-900">
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-slate-200/80 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => setMobileOpen(true)} className="lg:hidden text-slate-800">
              <Menu className="w-6 h-6" />
            </button>
            {isSuperUserControlCenter ? (
              <>
                <span className="font-bold text-slate-800 text-sm lg:hidden">KELOLA DESA</span>
                <span className="hidden lg:block text-sm font-semibold text-slate-900 truncate">KELOLA DESA — Kendali Pusat Super User</span>
              </>
            ) : (
              <>
                <span className="font-bold text-slate-800 text-sm lg:hidden">{tenantBrandName}</span>
                <span className="hidden lg:block text-sm font-semibold text-slate-900 truncate">{pageLabel}</span>
              </>
            )}
          </div>
          {isSuperUserControlCenter ? <SaasLeadNotifications /> : <PortalNotifications />}
        </header>

        <div className="flex-1 p-4 lg:p-8 max-w-7xl mx-auto w-full">
          {isDisabledModule ? (
            <div className="max-w-md mx-auto mt-16 bg-white border border-slate-200/80 rounded-2xl p-8 text-center shadow-sm">
              <div className="w-14 h-14 rounded-full bg-rose-50/50 flex items-center justify-center mx-auto mb-4">
                <ShieldAlert className="w-7 h-7 text-rose-600" />
              </div>
              <h2 className="font-heading font-bold text-lg text-slate-900">Modul Ini Dinonaktifkan</h2>
              <p className="text-sm text-slate-500 mt-2">
                Modul <span className="font-semibold text-slate-900">{ALL_MODULES[currentModule] || currentModule}</span> telah dinonaktifkan oleh Pemilik Aplikasi (Super Admin).
                <br />
                Silakan hubungi Super Admin jika Anda memerlukan akses ke modul ini.
              </p>
              <Link
                to="/admin"
                className="inline-flex items-center gap-2 mt-5 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors"
              >
                <LayoutDashboard className="w-4 h-4" /> Kembali ke Dashboard
              </Link>
            </div>
          ) : blocked ? (
            <div className="max-w-md mx-auto mt-16 bg-white border border-slate-200/80 rounded-2xl p-8 text-center shadow-sm">
              <div className="w-14 h-14 rounded-full bg-rose-50/50 flex items-center justify-center mx-auto mb-4">
                <ShieldAlert className="w-7 h-7 text-rose-600" />
              </div>
              <h2 className="font-heading font-bold text-lg text-slate-900">Akses Ditolak</h2>
              <p className="text-sm text-slate-500 mt-2">
                Grup <span className="font-semibold text-slate-900">{accountLabel}</span> tidak memiliki
                hak akses untuk membuka menu ini.
              </p>
              <Link
                to="/admin"
                className="inline-flex items-center gap-2 mt-5 px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors"
              >
                <LayoutDashboard className="w-4 h-4" /> Kembali ke Dashboard
              </Link>
            </div>
          ) : (
            <Outlet />
          )}
        </div>
      </main>
    </div>
  );
}
