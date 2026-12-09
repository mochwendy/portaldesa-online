import { useEffect, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  fetchSettings,
  getSettingsCache,
  subscribeSettings,
  resolveNamaDesa,
  getLogoUrl,
} from '@/lib/websiteSettings';
import { resolveTenantFromHost, getCurrentAppId, getTerminologiWilayah } from '@/lib/tenantConfig';

function updateFavicon(logoUrl, isSuperUserMode = false) {
  const faviconLinks = document.querySelectorAll("link[rel*='icon']");
  const faviconHref = isSuperUserMode ? '/favicon-simdesta.png?v=simdesta' : (logoUrl && typeof logoUrl === 'string' && logoUrl.trim() !== '' && !logoUrl.includes('base44.app') ? logoUrl : '/favicon-simdesta.png');
  
  faviconLinks.forEach((link) => {
    link.href = faviconHref;
  });
}


function updateDocumentTitle(settings, isSuperUserMode = false) {
  const isAdminPath = typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
  const activeId = settings?.app_id || getCurrentAppId();
  const hasTenantContext = activeId && activeId !== 'default' && activeId !== 'official';

  if (isSuperUserMode && !hasTenantContext) {
    document.title = 'KELOLA DESA — Kendali Pusat Super User';
    return;
  }

  const namaDesa = resolveNamaDesa(settings?.nama_desa);
  const term = getTerminologiWilayah(activeId, settings?.nama_desa);
  const brandLabel = term.isKelurahan ? 'KELOLA KELURAHAN' : 'KELOLA DESA';

  if (isAdminPath && hasTenantContext) {
    document.title = `${brandLabel} — ${namaDesa}`;
    return;
  }

  const kecamatan = settings?.kecamatan || '';
  const kabupaten = settings?.kabupaten || '';
  const tagline = settings?.hero_deskripsi || '';
  const wilayahTitle = `${term.jenis} ${namaDesa}`;

  if (kecamatan && kabupaten) {
    document.title = `${wilayahTitle} - ${kecamatan}, ${kabupaten}`;
  } else if (tagline) {
    document.title = `${wilayahTitle} - ${tagline}`;
  } else {
    document.title = wilayahTitle;
  }
}

export default function useWebsiteSettings() {
  const [settings, setSettings] = useState(getSettingsCache() || DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(!getSettingsCache());

  useEffect(() => {
    let active = true;
    const unsubscribe = subscribeSettings((next) => {
      if (active) setSettings(next);
    });
    fetchSettings(true).then((next) => {
      if (!active) return;
      setSettings(next || DEFAULT_SETTINGS);
      setLoading(false);
      // Overwrite localStorage with DB active_modules (single source of truth)
      try {
        const am = next?.active_modules ?? next?.data?.active_modules;
        if (am) localStorage.setItem('simdesta_enabled_modules', JSON.stringify(am));
      } catch {}
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);


  useEffect(() => {
    if (!loading && settings) {
      // Detect Super User mode
      const tenantResolution = resolveTenantFromHost();
      const isSuperUserMode = tenantResolution.mode === 'SAAS_MARKETING';
      
      updateFavicon(getLogoUrl(settings), isSuperUserMode);
      updateDocumentTitle(settings, isSuperUserMode);
    }
  }, [settings, loading]);

  return { settings, loading };
}