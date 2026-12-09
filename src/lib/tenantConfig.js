// Tenant Configuration & Routing Resolver for KELOLA DESA Multi-Tenant SaaS
// Supports: ?app_id=, subdomain.kelola-desa.id, custom domain (desa.id), workers.dev, localhost

// Environment configuration
const SAAS_BASE_DOMAIN = import.meta.env.VITE_SAAS_BASE_DOMAIN || 'kelola-desa.id';
const ALL_BASE_DOMAINS = Array.from(new Set([SAAS_BASE_DOMAIN, 'kelola-desa.id', 'kelola-desa.test', 'portaldesa.online']));
const SYSTEM_SUBDOMAINS = ['www', 'app', 'admin', 'api', 'cdn', 'assets', 'static', 'staging', 'portal'];
const WORKER_HOST_SUFFIX = '.workers.dev';

// Tagog Apu aliases (all historical app_ids that should share Tagog Apu data)
export const TAGOGAPU_ALIASES = ['3217082005', 'default', 'tagogapu', 'tagogapu-kelola', 'portal-tagogapu', 'simdesta-premium'];

// Canonical Tagog Apu app_id (Kemendagri 10-digit code)
export const CANONICAL_TAGOGAPU_ID = '3217082005';

/**
 * Resolve a raw app_id into its canonical form.
 * All historical Tagog Apu aliases (default, tagogapu, empty/null on non-official access)
 * map to the canonical '3217082005'. Other client IDs are returned unchanged.
 * @param {string} rawAppId
 * @returns {string} canonical app_id
 */
/**
 * Deteksi jenis pemerintahan berdasarkan kode Kemendagri 10 digit (digit ke-7 '1' = Kelurahan, '2' = Desa)
 * @param {string} appId
 * @param {string} namaInstansi
 * @returns {'Kelurahan' | 'Desa'}
 */
export function resolveJenisWilayah(appId = '', namaInstansi = '') {
  const cleanId = String(appId || '').replace(/\D/g, '');
  if (cleanId.length === 10 && cleanId.slice(6, 8) === '10') {
    return 'Kelurahan';
  }
  if (/^kelurahan\b/i.test(String(namaInstansi || '').trim())) {
    return 'Kelurahan';
  }
  return 'Desa';
}

export function getTerminologiWilayah(appId = '', namaInstansi = '') {
  const jenis = resolveJenisWilayah(appId, namaInstansi);
  const isKelurahan = jenis === 'Kelurahan';
  return {
    jenis,
    isKelurahan,
    instansi: isKelurahan ? 'Pemerintah Kelurahan' : 'Pemerintah Desa',
    pimpinan: isKelurahan ? 'Lurah' : 'Kepala Desa',
    sekretaris: isKelurahan ? 'Sekretaris Lurah' : 'Sekretaris Desa',
    wilayah: isKelurahan ? 'Lingkungan / RW' : 'Dusun / RW',
    anggaran: isKelurahan ? 'DPA Kelurahan' : 'APBDes',
  };
}

export function resolveCanonicalAppId(rawAppId) {
  const raw = String(rawAppId == null ? '' : rawAppId).trim().toLowerCase();
  if (!raw || TAGOGAPU_ALIASES.includes(raw)) {
    return CANONICAL_TAGOGAPU_ID;
  }
  return raw;
}

// Storage keys
const TENANT_OVERRIDE_KEY = 'simdesta_tenant_override';
const TENANT_SESSION_KEY = 'simdesta_tenant_session';

/**
 * Extract subdomain from hostname, ignoring system subdomains
 * @param {string} hostname - Full hostname (e.g., 'kertamulya.kelola-desa.id')
 * @returns {string|null} - Subdomain slug or null if not a valid client subdomain
 */
function extractClientSubdomain(hostname) {
  if (!hostname) return null;
  
  const parts = hostname.split('.');
  if (parts.length < 2) return null;
  
  const subdomain = parts[0].toLowerCase().trim();
  
  // Ignore system subdomains
  if (SYSTEM_SUBDOMAINS.includes(subdomain)) return null;
  
  // Validate subdomain format (lowercase, alphanumeric, hyphen)
  if (!/^[a-z0-9-]+$/.test(subdomain)) return null;
  
  return subdomain;
}

/**
 * Check if hostname is a Cloudflare Workers dev domain
 * @param {string} hostname 
 * @returns {boolean}
 */
function isWorkersDevDomain(hostname) {
  return hostname.endsWith(WORKER_HOST_SUFFIX);
}

/**
 * Check if hostname is localhost or local IP (including subdomains like 3217082001.localhost)
 * @param {string} hostname 
 * @returns {boolean}
 */
function isLocalhost(hostname) {
  return hostname === 'localhost' 
    || hostname.endsWith('.localhost') 
    || hostname === '127.0.0.1' 
    || hostname.startsWith('192.168.') 
    || hostname.startsWith('10.');
}

/**
 * Check if hostname matches the SaaS base domain
 * @param {string} hostname 
 * @returns {boolean}
 */
function isSaaSDomain(hostname) {
  return hostname === SAAS_BASE_DOMAIN || hostname.endsWith('.' + SAAS_BASE_DOMAIN);
}

/**
 * Check if hostname is a custom domain (.desa.id pattern)
 * @param {string} hostname 
 * @returns {boolean}
 */
function isCustomDomain(hostname) {
  return hostname.endsWith('.desa.id') || hostname.endsWith('.go.id');
}

/**
 * Get stored tenant override from localStorage/sessionStorage
 * @returns {string|null}
 */
function getStoredTenantOverride() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TENANT_OVERRIDE_KEY) || sessionStorage.getItem(TENANT_SESSION_KEY);
}

/**
 * Store tenant override for session persistence
 * @param {string} appId 
 */
function storeTenantOverride(appId) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(TENANT_OVERRIDE_KEY, appId);
  sessionStorage.setItem(TENANT_SESSION_KEY, appId);
}

/**
 * Clear stored tenant override
 */
function clearTenantOverride() {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(TENANT_OVERRIDE_KEY);
  sessionStorage.removeItem(TENANT_SESSION_KEY);
}

/**
 * Map subdomain to app_id by checking client list
 * In production, this would query the database. For now, we use known mappings.
 * @param {string} subdomain 
 * @returns {string|null}
 */
function mapSubdomainToAppId(subdomain) {
  // Known mappings (in production, fetch from WebsiteSetting table)
  const knownMappings = {
    'tagogapu': '3217082005',
    'tagogapu-kelola': '3217082005',
    'kertamulya': '3217082001',
    'cempakamekar': '3217082004',
    '3217082005': '3217082005', // Tagog Apu official Kemendagri code
  };
  
  // Direct match
  if (knownMappings[subdomain]) {
    return knownMappings[subdomain];
  }
  
  // If subdomain is a 10-digit code, use it directly
  if (/^\d{10}$/.test(subdomain)) {
    return subdomain;
  }
  
  return null;
}

/**
 * Main resolver function - determines tenant from hostname with priority:
 * 1. ?app_id= query param (stored to localStorage for session persistence)
 * 2. workers.dev domains (ignore subdomain, use app_id or default)
 * 3. localhost (SAAS_MARKETING mode unless ?app_id= or local subdomain)
 * 4. Subdomain on SaaS base domain (kertamulya.kelola-desa.id)
 * 5. Custom domain (kertamulya.desa.id)
 * 6. Root SaaS domain (portaldesa.online, app.kelola-desa.id) -> SAAS_MARKETING
 * 
 * @returns {Object} { appId, mode, source, hostname, subdomain, customDomain }
 *   - appId: resolved app_id (or null for SAAS_MARKETING)
 *   - mode: 'TENANT' | 'SAAS_MARKETING' | 'WORKER_DEFAULT' | 'LOCAL_SIMULATION'
 *   - source: 'query_param' | 'stored_override' | 'subdomain' | 'custom_domain' | 'worker_fallback' | 'default'
 *   - hostname: current hostname
 *   - subdomain: extracted subdomain (if applicable)
 *   - customDomain: full custom domain (if applicable)
 */
export function resolveTenantFromHost() {
  const result = {
    appId: null,
    mode: 'SAAS_MARKETING',
    source: 'default',
    hostname: null,
    subdomain: null,
    customDomain: null,
    isWorkerDev: false,
    isLocalhost: false,
    isSaaSDomain: false,
    isCustomDomain: false,
  };

  if (typeof window === 'undefined') {
    // Server-side rendering fallback
    return { ...result, mode: 'SAAS_MARKETING', source: 'ssr_fallback' };
  }

  const hostname = window.location.hostname;
  result.hostname = hostname;
  result.isWorkerDev = isWorkersDevDomain(hostname);
  result.isLocalhost = isLocalhost(hostname);
  result.isSaaSDomain = isSaaSDomain(hostname);
  result.isCustomDomain = isCustomDomain(hostname);

  // Diagnostic log for tenant resolution
  console.log('[TenantResolver]', { hostname: result.hostname, isLocalhost: result.isLocalhost, isSaaSDomain: result.isSaaSDomain, isCustomDomain: result.isCustomDomain, isWorkerDev: result.isWorkerDev });

  // PRIORITY 1: Query parameter ?app_id=
  const urlParams = new URLSearchParams(window.location.search);
  const paramAppId = urlParams.get('app_id');
  if (paramAppId && paramAppId !== 'reset') {
    const normalizedAppId = paramAppId.trim().toLowerCase();
    storeTenantOverride(normalizedAppId);
    const queryResult = {
      ...result,
      appId: normalizedAppId,
      mode: 'TENANT',
      source: 'query_param',
    };
    console.log('[TenantResolver]', { hostname: queryResult.hostname, resolvedAppId: queryResult.appId, mode: queryResult.mode, source: queryResult.source });
    return queryResult;
  }

  // Handle ?app_id=reset to clear override
  if (paramAppId === 'reset') {
    clearTenantOverride();
    // Continue to normal resolution
  }

  // PRIORITY 1.5: Root Official Domain (kelola-desa.id / kelola-desa.test) without explicit ?app_id= ALWAYS shows Official Portal
  const officialHosts = ['kelola-desa.id', 'staging.kelola-desa.id', 'kelola-desa-staging.wendy-virgana.workers.dev', 'staging.kelola-desa.id', 'kelola-desa-staging.wendy-virgana.workers.dev', 'www.kelola-desa.id', 'kelola-desa.test', 'www.kelola-desa.test', 'simdesta-premium.wendy-virgana.workers.dev', 'localhost', '127.0.0.1'];
  const isRootOfficialHost = officialHosts.some((h) => hostname === h);
  if (isRootOfficialHost && (!paramAppId || paramAppId === 'reset')) {
    clearTenantOverride();
    const officialResult = {
      ...result,
      appId: null,
      mode: 'SAAS_MARKETING',
      source: 'root_official_domain',
    };
    console.log('[TenantResolver]', { hostname: officialResult.hostname, mode: officialResult.mode, source: officialResult.source });
    return officialResult;
  }

  // PRIORITY 2: Stored override from localStorage/sessionStorage
  const storedOverride = getStoredTenantOverride();
  if (storedOverride) {
    const storedResult = {
      ...result,
      appId: storedOverride,
      mode: 'TENANT',
      source: 'stored_override',
    };
    console.log('[TenantResolver]', { hostname: storedResult.hostname, resolvedAppId: storedResult.appId, mode: storedResult.mode, source: storedResult.source });
    return storedResult;
  }

  // PRIORITY 2.5: 10-digit Kemendagri ID Subdomain (e.g., 3217082005.kelola-desa.id / 3217082005.kelola-desa.test)
  const kemendagriMatch = hostname.match(/^(\d{10})\.(simdesta\.id|simdesta\.test|portaldesa\.online|kelola-desa\.id|kelola-desa\.test|localhost)$/);
  if (kemendagriMatch) {
    const kemendagriId = kemendagriMatch[1];
    const subResult = {
      ...result,
      appId: kemendagriId,
      subdomain: kemendagriId,
      mode: 'TENANT',
      source: 'subdomain_kemendagri_id',
    };
    console.log('[TenantResolver]', { hostname: subResult.hostname, resolvedAppId: subResult.appId, mode: subResult.mode, source: subResult.source });
    return subResult;
  }

  // PRIORITY 2.6: Named Subdomain Aliases (e.g., tagogapu.kelola-desa.id -> 3217082005)
  const namedSubMatch = hostname.match(/^([a-z0-9-]+)\.(kelola-desa\.id|kelola-desa\.test|simdesta\.id|simdesta\.test)$/);
  if (namedSubMatch) {
    const slug = namedSubMatch[1];
    const SUBDOMAIN_ALIASES = {
      tagogapu: "3217082005",
      "tagogapu-kelola": "3217082005",
      kertamulya: "3217082001",
      cempakamekar: "3217082004",
    };
    const resolvedId = SUBDOMAIN_ALIASES[slug] || slug;
    if (!["www", "app", "admin", "api", "portal", "staging"].includes(slug)) {
      return {
        ...result,
        appId: resolvedId,
        subdomain: slug,
        mode: "TENANT",
        source: "named_subdomain_alias",
      };
    }
  }

  // PRIORITY 3: workers.dev domains (Cloudflare Workers staging/production)
  if (result.isWorkerDev) {
    const workerHost = hostname.replace(WORKER_HOST_SUFFIX, '');
    // Known worker mappings
    const workerMappings = {
      'portal-tagogapu': 'tagogapu',
    };
    
    // Official Landing Page KELOLA DESA workers (staging/production)
    if (workerHost === 'kelola-desa-official' || hostname.includes('simdesta-premium')) {
      clearTenantOverride();
      return { ...result, appId: null, mode: 'SAAS_MARKETING', source: 'worker_official_landing' };
    }
    const mappedAppId = workerMappings[workerHost] || workerHost;
    if (mappedAppId) {
      const workerResult = {
        ...result,
        appId: mappedAppId,
        mode: 'WORKER_DEFAULT',
        source: 'worker_fallback',
      };
      console.log('[TenantResolver]', { hostname: workerResult.hostname, resolvedAppId: workerResult.appId, mode: workerResult.mode, source: workerResult.source });
      return workerResult;
    }
    
    // For unknown workers, return SAAS_MARKETING
    const saasMarketingResult = {
      ...result,
      mode: 'SAAS_MARKETING',
      source: 'worker_saas_marketing',
    };
    console.log('[TenantResolver]', { hostname: saasMarketingResult.hostname, resolvedAppId: saasMarketingResult.appId, mode: saasMarketingResult.mode, source: saasMarketingResult.source });
    return saasMarketingResult;
  }

  // PRIORITY 4: Localhost development
  if (result.isLocalhost) {
    // Check for local subdomain (e.g., kertamulya.localhost)
    const localSubdomain = extractClientSubdomain(hostname);
    if (localSubdomain) {
      result.subdomain = localSubdomain;
      const mappedAppId = mapSubdomainToAppId(localSubdomain);
      if (mappedAppId) {
        const localResult = {
          ...result,
          appId: mappedAppId,
          mode: 'LOCAL_SIMULATION',
          source: 'subdomain',
        };
        console.log('[TenantResolver]', { hostname: localResult.hostname, resolvedAppId: localResult.appId, mode: localResult.mode, source: localResult.source });
        return localResult;
      }
    }
    
    // Plain localhost:5173 -> SAAS_MARKETING
    const localhostMarketing = {
      ...result,
      mode: 'SAAS_MARKETING',
      source: 'localhost_marketing',
    };
    console.log('[TenantResolver]', { hostname: localhostMarketing.hostname, resolvedAppId: localhostMarketing.appId, mode: localhostMarketing.mode, source: localhostMarketing.source });
    return localhostMarketing;
  }

  // PRIORITY 5: Custom domain (e.g., kertamulya.desa.id)
  if (result.isCustomDomain) {
    result.customDomain = hostname;
    // In production, this would query WebsiteSetting for matching custom_domain
    // For now, extract subdomain part and map
    const customSubdomain = hostname.replace('.desa.id', '');
    if (customSubdomain && !SYSTEM_SUBDOMAINS.includes(customSubdomain)) {
      const mappedAppId = mapSubdomainToAppId(customSubdomain);
      if (mappedAppId) {
        const customResult = {
          ...result,
          appId: mappedAppId,
          mode: 'TENANT',
          source: 'custom_domain',
        };
        console.log('[TenantResolver]', { hostname: customResult.hostname, resolvedAppId: customResult.appId, mode: customResult.mode, source: customResult.source });
        return customResult;
      }
    }
    // Unknown custom domain -> SAAS_MARKETING
    const unknownCustom = {
      ...result,
      mode: 'SAAS_MARKETING',
      source: 'unknown_custom_domain',
    };
    console.log('[TenantResolver]', { hostname: unknownCustom.hostname, resolvedAppId: unknownCustom.appId, mode: unknownCustom.mode, source: unknownCustom.source });
    return unknownCustom;
  }

  // PRIORITY 6: SaaS base domain (portaldesa.online)
  if (result.isSaaSDomain) {
    const saasSubdomain = extractClientSubdomain(hostname);
    if (saasSubdomain) {
      result.subdomain = saasSubdomain;
      const mappedAppId = mapSubdomainToAppId(saasSubdomain);
      if (mappedAppId) {
        const saasResult = {
          ...result,
          appId: mappedAppId,
          mode: 'TENANT',
          source: 'subdomain',
        };
        console.log('[TenantResolver]', { hostname: saasResult.hostname, resolvedAppId: saasResult.appId, mode: saasResult.mode, source: saasResult.source });
        return saasResult;
      }
      // Unknown subdomain on SaaS domain -> SAAS_MARKETING
      const unknownSaaS = {
        ...result,
        mode: 'SAAS_MARKETING',
        source: 'unknown_saas_subdomain',
      };
      console.log('[TenantResolver]', { hostname: unknownSaaS.hostname, resolvedAppId: unknownSaaS.appId, mode: unknownSaaS.mode, source: unknownSaaS.source });
      return unknownSaaS;
    }
    
    // Root domain (portaldesa.online) or system subdomain (app.kelola-desa.id)
    const rootDomain = {
      ...result,
      mode: 'SAAS_MARKETING',
      source: 'saas_root_domain',
    };
    console.log('[TenantResolver]', { hostname: rootDomain.hostname, resolvedAppId: rootDomain.appId, mode: rootDomain.mode, source: rootDomain.source });
    return rootDomain;
  }

  // Fallback: Unknown domain
  const finalResult = {
    ...result,
    mode: 'SAAS_MARKETING',
    source: 'unknown_domain',
  };
  
  console.log('[TenantResolver]', { hostname: finalResult.hostname, resolvedAppId: finalResult.appId, mode: finalResult.mode, source: finalResult.source });
  return finalResult;
}

/**
 * Get the current app_id for API calls (backward compatible with getCurrentAppId)
 * Uses resolveTenantFromHost internally
 */
export function getCurrentAppId() {
  // PRIORITY 0: Explicit URL ?app_id= query param ALWAYS wins (for multi-tenant simulation & switching)
  try {
    if (typeof window !== "undefined") {
      const urlParam = new URLSearchParams(window.location.search).get("app_id");
      if (urlParam && urlParam !== "reset") {
        const canonical = resolveCanonicalAppId(urlParam);
        localStorage.setItem("active_tenant_app_id", canonical);
        return canonical;
      }
    }
  } catch {}
  // Prioritize logged-in admin desa's app_id (non-Super-User) over host/default fallback
  try {
    const u = JSON.parse(localStorage.getItem('simdesta_auth_user') || 'null');
    if (u && !u.isSuperAdmin && u.app_id) {
      // Force-convert Tagog Apu aliases to the canonical Kemendagri code
      return resolveCanonicalAppId(u.app_id);
    }
    const activeTenant = localStorage.getItem('active_tenant_app_id') || sessionStorage.getItem('active_tenant_app_id');
    if (activeTenant) {
      // Force-convert Tagog Apu aliases (default/tagogapu) to canonical '3217082005'
      return resolveCanonicalAppId(activeTenant);
    }
  } catch {}
  const resolved = resolveTenantFromHost();
  // For SAAS_MARKETING mode, return '3217082005' so data filtering includes all Tagog Apu historical data
  if (resolved.mode === 'SAAS_MARKETING') {
    return '3217082005';
  }
  // LOCAL_SIMULATION and TENANT modes should return the resolved appId
  return resolveCanonicalAppId(resolved.appId);
}

/**
 * Check if current context is SaaS marketing page
 */
export function isSaasMarketingMode() {
  const resolved = resolveTenantFromHost();
  return resolved.mode === 'SAAS_MARKETING';
}

/**
 * Get display name for app_id
 */
export function getAppIdDisplayName(appId) {
  const names = { 
    tagogapu: 'Desa Tagog Apu',
    '3217082001': 'Desa Kertamulya',
    '3217082004': 'Desa Cempakamekar',
    '3217082005': 'Desa Tagog Apu',
  };
  return names[appId] || appId;
}

/**
 * Check if app_id is default (Tagog Apu)
 */
export function isDefaultAppId(appId) {
  return TAGOGAPU_ALIASES.includes(appId);
}

/**
 * Generate subdomain from desa name
 * @param {string} namaDesa 
 * @returns {string}
 */
export function generateSubdomain(namaDesa) {
  if (!namaDesa) return '';
  return namaDesa
    .toLowerCase()
    .replace(/^desa\s+/i, '') // Remove "Desa " prefix
    .replace(/\s+/g, '-')     // Spaces to hyphens
    .replace(/[^a-z0-9-]/g, '') // Remove special chars
    .substring(0, 60);        // Max length
}

/**
 * Get full SaaS URL for a client
 * @param {string} subdomain 
 * @returns {string}
 */
export function getSaasUrl(subdomain) {
  if (!subdomain) return `https://${SAAS_BASE_DOMAIN}`;
  return `https://${subdomain}.${SAAS_BASE_DOMAIN}`;
}

/**
 * Get full custom domain URL for a client
 * @param {string} customDomain 
 * @returns {string}
 */
export function getCustomDomainUrl(customDomain) {
  if (!customDomain) return '';
  return `https://${customDomain}`;
}

export const DEFAULT_APP_ID = '3217082005';
export const SAAS_MODE = 'SAAS_MARKETING';
export const TENANT_MODE = 'TENANT';