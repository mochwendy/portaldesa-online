/**
 * Helper Identifikasi app_id Aktif (Multi-Tenant SIMDESTA)
 * Menentukan app_id aktif dengan urutan prioritas:
 * 1) import.meta.env.VITE_APP_ID (jika diatur pada deployment/server klien)
 * 2) Subdomain aktif dari window.location.hostname jika bukan localhost dan bukan domain worker default
 *    (misal tagogapu.portaldesa.online -> 'tagogapu')
 * 3) Fallback ke 'default'
 */

export function getCurrentAppId() {
  // Prioritas 1: Environment variable VITE_APP_ID
  if (import.meta.env.VITE_APP_ID) {
    return import.meta.env.VITE_APP_ID;
  }

  // Prioritas 2: Subdomain dari hostname (hanya di browser)
  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    
    // Skip localhost
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return 'default';
    }
    
    // Skip domain worker default (portaldesa.online, vercel.app, etc.)
    const defaultDomains = [
      'portaldesa.online',
      'vercel.app',
      'netlify.app',
      'cloudflare.pages.dev',
      'pages.dev',
    ];
    
    const isDefaultDomain = defaultDomains.some(domain => hostname.endsWith(domain));
    if (isDefaultDomain) {
      return 'default';
    }
    
    // Extract subdomain (e.g., tagogapu.portaldesa.online -> tagogapu)
    // But we already excluded portaldesa.online above, so this handles custom domains
    const parts = hostname.split('.');
    if (parts.length >= 2) {
      // For custom domains like desa-tagogapu.simdesta.id or tagogapu.example.com
      // Return the first part as app_id
      const subdomain = parts[0];
      // Filter out common prefixes
      const excludedPrefixes = ['www', 'app', 'admin', 'api', 'cdn', 'assets', 'static'];
      if (!excludedPrefixes.includes(subdomain)) {
        return subdomain.toLowerCase();
      }
    }
  }

  // Prioritas 3: Fallback
  return 'default';
}

export function getAppIdDisplayName(appId) {
  const names = {
    'default': 'Default (Semua Klien)',
    'tagogapu': 'Desa Tagog Apu',
  };
  return names[appId] || appId;
}

export function isDefaultAppId(appId) {
  return appId === 'default';
}

export const DEFAULT_APP_ID = 'default';