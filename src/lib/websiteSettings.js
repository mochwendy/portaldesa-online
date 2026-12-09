import { createSupabaseEntity } from '@/api/supabaseAdapter';
import { loadLocalData } from './localData';
import { isSupabaseConfigured } from '@/lib/supabaseClient';
import { getCurrentAppId, TAGOGAPU_ALIASES, CANONICAL_TAGOGAPU_ID, resolveCanonicalAppId } from './tenantConfig';
import { supabase } from '@/lib/supabaseClient';

export const FONT_OPTIONS = ['Plus Jakarta Sans', 'Inter', 'Poppins', 'Merriweather'];

export const HERO_OPTIONS = [
  { value: 'tengah', label: 'Tengah dengan foto desa' },
  { value: 'kiri', label: 'Rata kiri dengan foto desa' },
  { value: 'polos', label: 'Polos tanpa foto' },
];

export function resolveNamaDesa(raw) {
  if (!raw || typeof raw !== 'string') return 'KELOLA DESA';
  let cleaned = raw.trim();

  // Remove "Pemerintah Desa " or "Desa " prefix (case-insensitive)
  cleaned = cleaned.replace(/^(Pemerintah\s+Desa\s+|Pemerintah\s+Kelurahan\s+|Desa\s+|Kelurahan\s+)/i, '').trim();

  // If result is empty, only "Desa", or "default", use fallback
  if (!cleaned || cleaned.toLowerCase() === 'desa' || cleaned.toLowerCase() === 'default') {
    return 'KELOLA DESA';
  }
  return cleaned;
}

export function getValidNamaDesa(settings) {
  const nama = settings?.nama_desa;
  return resolveNamaDesa(nama);
}

export function getValidImageUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  // Only allow valid image URLs: http/https, absolute path starting with /, or data:image/
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('/') || trimmed.startsWith('data:image/')) {
    return trimmed;
  }
  // Invalid URL (e.g., text content instead of URL)
  return null;
}

export function getLogoUrl(settings) {
  if (!settings || typeof settings !== 'object') return '';
  // Fallback order: logo_url -> logo_desa -> logo -> empty string
  return getValidImageUrl(settings.logo_url) || getValidImageUrl(settings.logo_desa) || getValidImageUrl(settings.logo) || '';
}

export const DEFAULT_FOOTER_LINKS = [
  { label: 'Cek Faskes BPJS', url: 'https://faskes.bpjs-kesehatan.go.id/' },
  { label: 'Cek Bansos Kemensos', url: 'https://cekbansos.kemensos.go.id/' },
  { label: 'Jaga Desa Kejaksaan', url: 'https://www.kejaksaan.go.id/jagadesa' },
  { label: 'Perlinsos / Desil', url: 'https://perlinsos.kemensos.go.id/' },
];

export const DEFAULT_SETTINGS = {
  logo_url: '',
  logo_desa: '',
  warna_primary: '',
  warna_accent: '',
  font_judul: 'Plus Jakarta Sans',
  font_isi: 'Plus Jakarta Sans',
  gaya_hero: 'tengah',
  hero_badge: '',
  hero_judul: '',
  hero_deskripsi: '',
  header_image_url: '',
  footer_narasi: '',
  footer_alamat: '',
  footer_telepon: '',
  footer_email: '',
  footer_links: '',
  footer_copyright: '',
  footer_copyright_url: '',
  app_id: 'default',
  nama_desa: 'KELOLA DESA',
  active_modules: [],
  paket: 'premium',
};

// Warna bawaan tema (dipakai sebagai nilai awal pada pemilih warna)
export const DEFAULT_PRIMARY_HEX = '#028374';
export const DEFAULT_ACCENT_HEX = '#df9920';

let cache = null;
let inflight = null;
let currentAppId = null;
const listeners = new Set();

const publish = (settings) => {
  cache = settings;
  listeners.forEach((fn) => fn(settings));
};

export const getSettingsCache = () => cache;

export function subscribeSettings(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function fetchSettings(force = false, appId = null) {
  const rawAppId = appId || getCurrentAppId();
  const targetAppId = resolveCanonicalAppId(rawAppId);

  // If appId changed, force refresh
  if (currentAppId !== targetAppId) {
    currentAppId = targetAppId;
    cache = null;
    force = true;
  }

  if (!force && cache) return cache;
  if (!force && inflight) return inflight;
  inflight = (async () => {
    try {
      if (isSupabaseConfigured()) {
        const entity = createSupabaseEntity('WebsiteSetting');
        const isTagog = TAGOGAPU_ALIASES.includes(targetAppId);
        let chosen = null;
        let chosenData = null;

        if (isTagog) {
          const { data: rows, error: listErr } = await supabase
            .from('WebsiteSetting')
            .select('*')
            .order('updated_at', { ascending: false })
            .limit(50);
          if (listErr) throw listErr;
          const arr = Array.isArray(rows) ? rows : [];
          const tagogRows = arr.filter(r => TAGOGAPU_ALIASES.includes((r.app_id || r.data?.app_id || '').trim().toLowerCase()) || !(r.app_id || r.data?.app_id));
          tagogRows.sort((a, b) => {
            const aId = (a.app_id || a.data?.app_id || '').trim().toLowerCase();
            const bId = (b.app_id || b.data?.app_id || '').trim().toLowerCase();
            const tDiff = new Date(b.updated_at || 0) - new Date(a.updated_at || 0);
            if (tDiff !== 0) return tDiff;
            if (aId === CANONICAL_TAGOGAPU_ID && bId !== CANONICAL_TAGOGAPU_ID) return -1;
            if (bId === CANONICAL_TAGOGAPU_ID && aId !== CANONICAL_TAGOGAPU_ID) return 1;
            return 0;
          });
          // Merge non-empty values across historical Tagog Apu rows so logo_url never disappears
          const mergedTagog = {};
          for (let i = tagogRows.length - 1; i >= 0; i--) {
            const rowObj = tagogRows[i]?.data && typeof tagogRows[i].data === 'object' ? tagogRows[i].data : tagogRows[i];
            if (!rowObj) continue;
            Object.entries(rowObj).forEach(([k, v]) => {
              if (v !== '' && v !== null && v !== undefined && !(Array.isArray(v) && v.length === 0)) {
                mergedTagog[k] = v;
              } else if (mergedTagog[k] === undefined) {
                mergedTagog[k] = v;
              }
            });
          }
          const canonicalRow = tagogRows.find(r => (r.app_id || r.data?.app_id || '').trim().toLowerCase() === CANONICAL_TAGOGAPU_ID) || tagogRows[0];
          chosen = canonicalRow ? { ...canonicalRow, data: { ...mergedTagog, app_id: CANONICAL_TAGOGAPU_ID } } : null;
        } else {
          // Non-Tagog client: filter by data->>app_id (JSONB column) explicitly
          const entity = createSupabaseEntity('WebsiteSetting');
          const { data: rows, error: filterErr } = await supabase
            .from('WebsiteSetting')
            .select('*')
            .eq('data->>app_id', targetAppId)
            .order('updated_at', { ascending: false })
            .limit(50);

          if (filterErr) throw filterErr;

          const arr = Array.isArray(rows) ? rows : [];
          chosen = arr[0];
        }

        if (chosen) {
          chosenData = chosen.data || chosen;
          console.log('[WS_DEBUG]', { targetAppId, chosenRow: chosen, app_id: chosen.app_id || chosenData?.app_id });
          publish({ ...DEFAULT_SETTINGS, ...chosenData, app_id: targetAppId });
        } else if (TAGOGAPU_ALIASES.includes(targetAppId)) {
          // Fallback to any Tagog Apu alias setting (e.g. 'tagogapu' or 'default')
          // Prioritize most recent updated_at, then 3217082005 app_id
          const fallbackList = await entity.list('-updated_at', 50);
          const tagogRows = (fallbackList || []).filter(r => TAGOGAPU_ALIASES.includes(r.app_id || r.data?.app_id));

          const sortedRows = tagogRows.sort((a, b) => {
            const aUpdated = new Date(a.updated_at || 0);
            const bUpdated = new Date(b.updated_at || 0);
            if (aUpdated !== bUpdated) return bUpdated - aUpdated; // Most recent first

            const aId = (a.app_id || a.data?.app_id || '').trim().toLowerCase();
            const bId = (b.app_id || b.data?.app_id || '').trim().toLowerCase();
            if (aId === '3217082005' && bId !== '3217082005') return -1;
            if (bId === '3217082005' && aId !== '3217082005') return 1;
            return 0;
          });

          const matchedTagog = sortedRows[0];
          if (matchedTagog) {
            const data = matchedTagog.data || matchedTagog;
            console.log('[WS_DEBUG fallback]', { targetAppId, matchedTagog });
            publish({ ...DEFAULT_SETTINGS, ...data, app_id: targetAppId });
          } else {
            publish({ ...DEFAULT_SETTINGS, app_id: targetAppId });
          }
        } else {
          // No setting found for this app_id, use defaults
          // Still publish with targetAppId so UI knows which tenant
          publish({ ...DEFAULT_SETTINGS, app_id: targetAppId });
        }
      } else {
        throw new Error('Supabase not configured');
      }
    } catch (e) {
      console.warn('API fetchSettings failed, falling back to local CSV', e);
      // Fallback ke CSV lokal
      try {
        const rows = await loadLocalData('WebsiteSetting');
        if (rows.length > 0) {
          // Try to find matching app_id in local data
          const matched = rows.find(r => (r.data?.app_id || r.app_id) === targetAppId) 
            || (TAGOGAPU_ALIASES.includes(targetAppId) ? rows.find(r => TAGOGAPU_ALIASES.includes(r.data?.app_id || r.app_id)) : rows[0]);
          publish({ ...DEFAULT_SETTINGS, ...matched, app_id: targetAppId });
        } else {
          publish({ ...DEFAULT_SETTINGS, app_id: targetAppId });
        }
      } catch (err) {
        console.warn('Local CSV fallback also failed', err);
        publish({ ...DEFAULT_SETTINGS, app_id: targetAppId });
      }
    }
    inflight = null;
    return cache;
  })();
  return inflight;
}

export function setSettingsCache(next) {
  publish({ ...DEFAULT_SETTINGS, ...next });
}

export function resetWebsiteSettingsCache() {
  cache = null;
  inflight = null;
  currentAppId = null;
  try {
    const keys = Object.keys(localStorage || {});
    keys.forEach((k) => {
      if (k === 'simdesta_enabled_modules' || k.startsWith('simdesta_website_settings_') || k === 'simdesta_website_settings') {
        localStorage.removeItem(k);
      }
    });
    sessionStorage.clear();
  } catch {}
}

export function getCurrentAppIdFromSettings() {
  return currentAppId || getCurrentAppId();
}

const HEX_RE = /^#?([0-9a-f]{6})$/i;

function toRgb(hex) {
  const match = HEX_RE.exec(String(hex || '').trim());
  if (!match) return null;
  const int = parseInt(match[1], 16);
  return { r: (int >> 16) & 255, g: (int >> 8) & 255, b: int & 255 };
}

export function isLightHex(hex) {
  const rgb = toRgb(hex);
  if (!rgb) return false;
  return (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255 > 0.6;
}

// Mengubah HEX menjadi kanal HSL ("h s% l%") sesuai format token di index.css
function hslChannels(hex) {
  const rgb = toRgb(hex);
  if (!rgb) return null;
  const r = rgb.r / 255;
  const g = rgb.g / 255;
  const b = rgb.b / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = ((g - b) / d + (g < b ? 6 : 0));
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
  }
  return `${Math.round(h)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

export function parseFooterLinks(raw) {
  if (!raw) return [];
  try {
    const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((l) => l && (l.label || l.url))
      .map((l) => ({ label: l.label || '', url: l.url || '' }));
  } catch (e) {
    return [];
  }
}

// Gaya CSS variabel yang diwariskan ke seluruh portal publik
export function themeStyle(settings = {}) {
  const style = {};
  const primary = hslChannels(settings.warna_primary);
  if (primary) {
    style['--primary'] = primary;
    style['--primary-foreground'] = isLightHex(settings.warna_primary) ? '160 30% 12%' : '40 30% 98%';
    style['--ring'] = primary;
  }
  const accent = hslChannels(settings.warna_accent);
  if (accent) {
    style['--accent'] = accent;
    style['--accent-foreground'] = isLightHex(settings.warna_accent) ? '160 30% 12%' : '40 30% 98%';
  }
  if (settings.font_judul) {
    style['--font-heading'] = `'${settings.font_judul}', ui-sans-serif, system-ui, sans-serif`;
    style['--font-display'] = style['--font-heading'];
  }
  if (settings.font_isi) {
    style['--font-body'] = `'${settings.font_isi}', ui-sans-serif, system-ui, sans-serif`;
  }
  return style;
}

// Upload logo to Supabase Storage
export async function uploadLogo(file) {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase not configured');
  }

  const targetAppId = getCurrentAppId();
  const fileExt = file.name.split('.').pop();
  const fileName = `logo/${targetAppId}/${Date.now()}-${file.name}`;

  // Try to upload to a dedicated bucket (e.g., 'umkm' or 'website-assets'), fallback to 'berita'
  const bucketCandidates = ['umkm', 'website-assets', 'berita'];
  let lastError = null;

  for (const bucket of bucketCandidates) {
    try {
      const { data, error } = await supabase.storage
        .from(bucket)
        .upload(fileName, file, { cacheControl: '3600', upsert: true });

      if (error) {
        lastError = error;
        continue;
      }

      // Get permanent public URL (not signed URL which expires)
      const { data: publicUrlData } = supabase.storage.from(bucket).getPublicUrl(data.path);
      if (publicUrlData?.publicUrl) {
        return publicUrlData.publicUrl;
      }
      // If getPublicUrl doesn't work, construct manually
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.replace(/\/rest\/v1\/?$/, '');
      if (supabaseUrl) {
        return `${supabaseUrl}/storage/v1/object/public/${bucket}/${data.path}`;
      }
      return `/storage/v1/object/public/${bucket}/${data.path}`;
    } catch (e) {
      lastError = e;
      continue;
    }
  }

  // All buckets failed - fallback to Data URI
  console.warn('All Supabase storage buckets failed for logo upload, falling back to Data URI', lastError);
  return await fileToDataUri(file);
}

// Convert file to Data URI with compression (max 300x300px)
async function fileToDataUri(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxSize = 300;
        let width = img.width;
        let height = img.height;

        if (width > maxSize || height > maxSize) {
          if (width > height) {
            height = Math.round((height * maxSize) / width);
            width = maxSize;
          } else {
            width = Math.round((width * maxSize) / height);
            height = maxSize;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);

        // Compress to WebP for smaller size, fallback to original format
        const mimeType = file.type === 'image/png' ? 'image/png' : 'image/webp';
        const quality = mimeType === 'image/webp' ? 0.8 : undefined;
        const dataUri = canvas.toDataURL(mimeType, quality);
        resolve(dataUri);
      };
      img.onerror = () => reject(new Error('Failed to load image for Data URI conversion'));
      img.src = e.target.result;
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

// Save settings to app_settings table with explicit SELECT then UPDATE/INSERT
export async function saveAppSettings(newSettings) {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase not configured');
  }

  const targetAppId = getCurrentAppId();

  // First, try to get existing settings for this app_id
  const { data: existingData, error: fetchError } = await supabase
    .from('app_settings')
    .select('id, value')
    .eq('key', 'public')
    .maybeSingle();

  if (fetchError && fetchError.code !== 'PGRST116') {
    throw fetchError;
  }

  // Merge existing value with new settings
  const existingValue = existingData?.value || {};
  const mergedValue = { ...existingValue, ...newSettings };

  // Add app_id to merged value
  mergedValue.app_id = targetAppId;

  let result;
  if (existingData) {
    // Update existing row
    result = await supabase
      .from('app_settings')
      .update({ 
        value: mergedValue, 
        updated_at: new Date().toISOString() 
      })
      .eq('key', 'public')
      .select()
      .single();
  } else {
    // Insert new row
    result = await supabase
      .from('app_settings')
      .insert({ 
        key: 'public', 
        value: mergedValue, 
        updated_at: new Date().toISOString() 
      })
      .select()
      .single();
  }

  if (result.error) throw result.error;
  return result.data;
}

// Function to sync with WebsiteSetting table (used by PengaturanWebsite)
export async function syncWithWebsiteSetting(newSettings) {
  if (!isSupabaseConfigured()) {
    throw new Error('Supabase not configured');
  }

  const targetAppId = resolveCanonicalAppId(newSettings?.app_id || getCurrentAppId());
  const { data: rows, error: fetchErr } = await supabase
    .from('WebsiteSetting')
    .select('*')
    .eq('data->>app_id', targetAppId)
    .order('updated_at', { ascending: false });

  if (fetchErr) throw fetchErr;

  const existing = rows?.[0];
  const existingData = existing?.data && typeof existing.data === 'object' ? existing.data : {};
  // Never overwrite active_modules from sync (only Super User ManajemenModulAdmin changes it)
  const { active_modules: _ignoredActiveModules, ...safeSettings } = newSettings || {};
  const mergedData = {
    ...existingData,
    ...safeSettings,
    app_id: targetAppId,
    active_modules: existingData.active_modules,
    updated_at: new Date().toISOString(),
  };

  if (existing?.id) {
    const { data: updated, error: updErr } = await supabase
      .from('WebsiteSetting')
      .update({ data: mergedData, updated_at: new Date().toISOString() })
      .eq('id', existing.id)
      .select()
      .single();
    if (updErr) throw updErr;
    return { id: updated.id, ...(updated.data || mergedData) };
  } else {
    const newId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `ws-${Date.now()}`;
    const { data: inserted, error: insErr } = await supabase
      .from('WebsiteSetting')
      .insert({ id: newId, data: mergedData })
      .select()
      .single();
    if (insErr) throw insErr;
    return { id: inserted.id, ...(inserted.data || mergedData) };
  }
}