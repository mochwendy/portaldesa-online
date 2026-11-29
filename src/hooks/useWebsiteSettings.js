import { useEffect, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  fetchSettings,
  getSettingsCache,
  subscribeSettings,
} from '@/lib/websiteSettings';

function updateFavicon(logoUrl) {
  const isValidLogo = logoUrl && 
    typeof logoUrl === 'string' && 
    logoUrl.trim() !== '' && 
    !logoUrl.includes('base44.app');
  
  const faviconUrl = isValidLogo ? logoUrl : '/favicon-simdesta.png';
  
  const iconLink = document.querySelector("link[rel~='icon']");
  if (iconLink) {
    iconLink.href = faviconUrl;
  }
  
  const appleTouchIcon = document.querySelector("link[rel='apple-touch-icon']");
  if (appleTouchIcon) {
    appleTouchIcon.href = faviconUrl;
  }
}

function getValidNamaDesa(settings) {
  const nama = settings?.nama_desa;
  if (!nama || nama.trim() === '' || nama.toLowerCase() === 'default') {
    return 'SIMDESTA';
  }
  return nama;
}

function updateDocumentTitle(settings) {
  const namaDesa = getValidNamaDesa(settings);
  const kecamatan = settings?.kecamatan || '';
  const kabupaten = settings?.kabupaten || '';
  const tagline = settings?.hero_deskripsi || '';
  
  if (kecamatan && kabupaten) {
    document.title = `${namaDesa} - ${kecamatan}, ${kabupaten}`;
  } else if (tagline) {
    document.title = `${namaDesa} - ${tagline}`;
  } else {
    document.title = namaDesa;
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
    fetchSettings().then((next) => {
      if (!active) return;
      setSettings(next || DEFAULT_SETTINGS);
      setLoading(false);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!loading && settings) {
      updateFavicon(settings.logo_url);
      updateDocumentTitle(settings);
    }
  }, [settings, loading]);

  return { settings, loading };
}