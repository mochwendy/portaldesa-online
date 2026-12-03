export function getCurrentAppId() {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const paramId = (params.get('app_id') || params.get('desa') || '').trim().toLowerCase();
    if (paramId && paramId !== 'reset') {
      return paramId;
    }
  }


    // Prioritas 2: app_id milik user yang sedang login (jika bukan SU)
    try {
      const uStr = localStorage.getItem("simdesta_auth_user");
      if (uStr) {
        const u = JSON.parse(uStr);
        const uAppId = String(u?.app_id || "").trim().toLowerCase();
        if (uAppId && uAppId !== "default" && u?.grup_kode !== "SU") {
          return uAppId;
        }
      }
    } catch {}

  if (import.meta.env.VITE_APP_ID) {
    return String(import.meta.env.VITE_APP_ID).trim().toLowerCase();
  }

  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return 'default';
    }
    const defaultDomains = ['portaldesa.online', 'vercel.app', 'netlify.app', 'cloudflare.pages.dev', 'pages.dev', 'workers.dev'];
    if (defaultDomains.some((domain) => hostname.endsWith(domain))) {
      return 'default';
    }
    const parts = hostname.split('.');
    if (parts.length >= 2) {
      const subdomain = parts[0];
      const excludedPrefixes = ['www', 'app', 'admin', 'api', 'cdn', 'assets', 'static'];
      if (!excludedPrefixes.includes(subdomain)) {
        return subdomain.toLowerCase();
      }
    }
  }

  return 'default';
}

export function getAppIdDisplayName(appId) {
  const names = { default: 'Default (Semua Klien)', tagogapu: 'Desa Tagog Apu' };
  return names[appId] || appId;
}

export function isDefaultAppId(appId) {
  return appId === 'default';
}

export const DEFAULT_APP_ID = 'default';
