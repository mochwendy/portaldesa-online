import React, { useState, useEffect, useMemo } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { createSupabaseEntity } from '@/api/supabaseAdapter.js';
import { Image } from '@/components/ui/image';
import useWebsiteSettings from '@/hooks/useWebsiteSettings';
import { getValidNamaDesa, getLogoUrl } from '@/lib/websiteSettings';
import { getCurrentAppId, getTerminologiWilayah } from '@/lib/tenantConfig';
import { useAuth } from '@/lib/AuthContext';
import useActiveModules from '@/hooks/useActiveModules';

const FALLBACK_ITEMS = [
  { to: '/', label: 'Beranda', end: true },
  { to: '/profil-desa', label: 'Profil Desa' },
  { to: '/perangkat-desa', label: 'Perangkat Desa' },
  { to: '/berita', label: 'Berita' },
  { to: '/rencana-pembangunan', label: 'Rencana Pembangunan' },
  { to: '/transparansi-apbdes', label: 'Transparansi' },
  { to: '/layanan-surat', label: 'Layanan Surat' },
  { to: '/marketplace-umkm', label: 'Marketplace' },
  { to: '/aspirasi', label: 'Aspirasi Warga' },
];

// Module to route mapping for public pages
const PUBLIC_MODULE_ROUTES = {
  '/': 'dashboard', // Beranda always shown
  '/profil-desa': 'profil',
  '/perangkat-desa': 'perangkat',
  '/berita': 'berita',
  '/rencana-pembangunan': 'pembangunan',
  '/transparansi-apbdes': 'apbdes',
  '/layanan-surat': 'surat',
  '/marketplace-umkm': 'umkm',
  '/aspirasi': 'aspirasi',
  '/pengumuman': 'pengumuman',
  '/kontak-darurat': 'kontak_darurat',
  '/realisasi-pembangunan': 'realisasi',
};

export default function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [navItems, setNavItems] = useState(FALLBACK_ITEMS);
  const { settings } = useWebsiteSettings();
  const { isModuleActive, loading: modulesLoading } = useActiveModules();
  const { isAuthenticated, isLoadingAuth } = useAuth();

  useEffect(() => {
    const menuEntity = createSupabaseEntity('MenuPortal');
    menuEntity.filter(
      { published: true, kategori: 'menu_utama' },
      { sort: 'urutan', limit: 100 }
    )
      .then((result) => {
        const rawItems = Array.isArray(result) ? result : (result?.items || []);
        if (rawItems.length > 0) {
          const sorted = [...rawItems].sort(
            (a, b) => Number(a?.urutan ?? 999) - Number(b?.urutan ?? 999)
          );
          const fetchedItems = sorted.map((m) => ({
            to: m.path,
            label: m.label,
            urutan: Number(m?.urutan ?? 999),
            end: m.path === '/',
            is_external: !!m.is_external,
          }));
          setNavItems(fetchedItems);
        }
      })
      .catch(() => {});
  }, [settings?.app_id]);

  const withTenantQuery = (path) => {
    if (!path || /^https?:\/\//i.test(path)) return path;
    const host = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
    const isDedicatedHost =
      host.endsWith('.desa.id') ||
      host.endsWith('.go.id') ||
      (host.endsWith('.kelola-desa.id') && !['kelola-desa.id', 'www.kelola-desa.id', 'app.kelola-desa.id', 'staging.kelola-desa.id', 'portal.kelola-desa.id'].includes(host));
    if (isDedicatedHost) return path;
    const urlAppId = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('app_id') : null;
    const storedAppId = typeof window !== 'undefined' ? (localStorage.getItem('simdesta_tenant_override') || localStorage.getItem('active_tenant_app_id')) : null;
    const appId = (urlAppId && urlAppId !== 'reset' ? urlAppId : null) || settings?.app_id || storedAppId || getCurrentAppId();
    if (!appId || appId === 'default') return path;
    const sep = path.includes('?') ? '&' : '?';
    return `${path}${sep}app_id=${encodeURIComponent(appId)}`;
  };

  // Filter navItems by active_modules and adapt Desa -> Kelurahan labels when applicable
  const filteredNavItems = useMemo(() => {
    const isKel = getTerminologiWilayah(getCurrentAppId(), settings?.nama_desa).isKelurahan;
    if (modulesLoading) return [];
    return navItems.map((item) => (isKel ? { ...item, label: String(item.label || '').replace(/Desa/g, 'Kelurahan') } : item)).filter((item) => {
      // External links always shown
      if (item.is_external) return true;
      // Beranda always shown
      if (item.to === '/') return true;
      // Check if module is active
      const moduleKey = PUBLIC_MODULE_ROUTES[item.to];
      if (moduleKey && !isModuleActive(moduleKey)) {
        return false;
      }
      return true;
    });
  }, [navItems, isModuleActive, modulesLoading, settings?.nama_desa]);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 text-slate-800 shadow-sm">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <Link to={withTenantQuery("/")} className="flex items-center gap-2.5 flex-shrink-0 mr-4">
            <div className="w-10 h-10 rounded-xl bg-teal-50 border border-teal-200 flex items-center justify-center overflow-hidden">
              {getLogoUrl(settings) ? (
                <Image src={getLogoUrl(settings)} alt="Logo Desa" className="w-full h-full" fittingType="fit" onError={(e) => { e.target.src = '/logo-kelola-desa.png'; }} />
              ) : (
                <Image src="/logo-kelola-desa.png" alt="Logo Desa" className="w-full h-full" fittingType="fit" />
              )}
            </div>
            <div>
              <h1 className="font-extrabold text-base leading-tight text-slate-900">
                {getValidNamaDesa(settings)}
              </h1>
              <p className="text-[10px] text-slate-500 leading-tight">
                {settings.kecamatan ? `${settings.kecamatan}, ${settings.kabupaten}` : settings.kabupaten || settings.provinsi || 'Indonesia'}
              </p>
            </div>
          </Link>

          <nav className="hidden lg:flex items-center gap-3 overflow-x-auto py-2 ml-4">
            {modulesLoading ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-teal-600 border-t-transparent rounded-full animate-spin" />
                <span className="text-sm text-slate-500">Memuat menu...</span>
              </div>
            ) : (
              filteredNavItems.map((item) =>
                item.is_external ? (
                  <a
                    key={item.to}
                    href={item.to}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1.5 rounded-full text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors whitespace-nowrap"
                  >
                    {item.label}
                  </a>
                ) : (
                  <NavLink
                    key={item.to}
                    to={withTenantQuery(item.to)}
                    end={item.end}
                    className={({ isActive }) =>
                      `px-2.5 py-1.5 rounded-full text-sm font-medium transition-all whitespace-nowrap ${
                        isActive
                          ? 'bg-teal-600 text-white shadow-sm shadow-teal-600/30'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                  >
                    {item.label}
                  </NavLink>
                )
              )
            )}
          </nav>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="lg:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Menu */}
      {mobileOpen && (
        <div className="lg:hidden absolute top-16 inset-x-0 bg-white border-b border-slate-200 shadow-xl px-4 py-4 flex flex-col gap-2 max-h-[80vh] overflow-y-auto">
          {modulesLoading ? (
            <div className="flex items-center gap-2 px-4 py-2">
              <div className="w-4 h-4 border-2 border-teal-600 border-t-transparent rounded-full animate-spin" />
              <span className="text-sm text-slate-500">Memuat menu...</span>
            </div>
          ) : (
            filteredNavItems.map((item) =>
              item.is_external ? (
                <a
                  key={item.to}
                  href={item.to}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-sm font-medium text-slate-700 hover:bg-teal-50 hover:text-teal-700 transition-colors"
                >
                  {item.label}
                </a>
              ) : (
                <NavLink
                  key={item.to}
                  to={withTenantQuery(item.to)}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-teal-600 text-white shadow-sm'
                        : 'text-slate-700 hover:bg-teal-50 hover:text-teal-700'
                    }`}
                >
                  {item.label}
                </NavLink>
              )
            )
          )}
        </div>
      )}
    </header>
  );
}
