import { createSupabaseEntity } from '@/api/supabaseAdapter.js';
import { loadLocalData } from './localData';
import { isSupabaseConfigured } from '@/lib/supabaseClient.js';
import { getCurrentAppId } from './tenantConfig';

// Indikator kependudukan dihitung di server lewat fungsi publik, sehingga portal tetap tampil
// untuk pengunjung yang belum login tanpa membuka data pribadi penduduk.
// Hasil di-cache sebentar agar dashboard, beranda, dan halaman penduduk tidak memanggil ulang terus-menerus.
const STATS_TTL = 60 * 1000;
let statsCache = null;
let statsCacheAt = 0;
let statsCacheAppId = null;
let summaryCache = null;

// Cek apakah sedang di localhost (tanpa Base44 backend)
const IS_LOCALHOST = typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

// Load pre-computed demografi summary (fast, <5KB)
async function loadDemografiSummary() {
  if (summaryCache) return summaryCache;
  try {
    const res = await fetch('/data/demografi_summary.json');
    if (res.ok) {
      summaryCache = await res.json();
      return summaryCache;
    }
  } catch (e) {
    console.warn('Failed to load demografi_summary.json', e);
  }
  return null;
}

export async function fetchPendudukStats({ force = false } = {}) {
  const activeAppId = String(getCurrentAppId() || "default").trim().toLowerCase();
  const TAGOGAPU_ALIASES = ['3217082005', 'default', 'tagogapu', 'tagogapu-kelola', 'portal-tagogapu', 'simdesta-premium'];
  const isLegacyTagogapu = TAGOGAPU_ALIASES.includes(activeAppId);
  if (!force && statsCache && statsCacheAppId === activeAppId && Date.now() - statsCacheAt < STATS_TTL) return statsCache;

  // Fast path: load pre-computed summary JSON (<5KB, instant on Cloudflare Workers)
  const summary = isLegacyTagogapu ? await loadDemografiSummary() : null;
  if (summary) {
    // Check if localStorage has newer Penduduk data
    let useSummary = true;
    try {
      const localPenduduk = localStorage.getItem('_Penduduk');
      if (localPenduduk) {
        const parsed = JSON.parse(localPenduduk);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Check if localStorage data is newer than summary
          const summaryDate = new Date(summary.generatedAt).getTime();
          const localDate = new Date(parsed[0].updated_date || 0).getTime();
          if (localDate > summaryDate) {
            useSummary = false; // localStorage has newer data
          }
        }
      }
    } catch (e) {
      // ignore localStorage parse errors
    }
    
    if (useSummary) {
      const stats = {
        total: summary.total,
        totalKK: summary.totalKK || 0,
        disabilitas: summary.disabilitas || 0,
        lakiLaki: summary.lakiLaki,
        perempuan: summary.perempuan,
        usiaProduktif: summary.usiaProduktif,
        gender: summary.gender || [],
        usia: summary.usia || [],
        pendidikan: summary.pendidikan || [],
        pekerjaan: summary.pekerjaan || [],
        perkawinan: summary.perkawinan || [],
        keluarga: summary.keluarga || [],
        agama: summary.agama || [],
        wilayah: summary.wilayah || [],
      };
      statsCache = stats;
      statsCacheAt = Date.now(); statsCacheAppId = activeAppId; statsCacheAppId = activeAppId;
      return stats;
    }
  }

  // Di localhost, langsung baca dari CSV lokal tanpa menghubungi API Base44
  if (IS_LOCALHOST && isLegacyTagogapu) {
    const rows = isLegacyTagogapu ? await loadLocalData('Penduduk') : [];
    const total = rows.length;
    const lakiLaki = rows.filter((r) => (r.jenis_kelamin || '').toLowerCase() === 'laki-laki').length;
    const perempuan = rows.filter((r) => (r.jenis_kelamin || '').toLowerCase() === 'perempuan').length;
    const mkRows = new Set(rows.map((r) => r.no_kk).filter((k) => k));
    const totalKK = mkRows.size;

    // Usia produktif (15-64) dari kolom kelompok_usia
    let usiaProduktif = 0;
    rows.forEach((r) => {
      const k = (r.kelompok_usia || '');
      const m = k.match(/(\d+)/);
      if (m && Number(m[1]) >= 15 && Number(m[1]) <= 64) usiaProduktif++;
    });

    const disabilitas = rows.filter((r) => (r.disabilitas || '') !== '').length;

    const stats = {
      total,
      totalKK: totalKK || 0,
      disabilitas,
      lakiLaki,
      perempuan,
      usiaProduktif,
      gender: countToPairs(rows, 'jenis_kelamin'),
      usia: countToPairs(rows, 'kelompok_usia'),
      pendidikan: countToPairs(rows, 'pendidikan'),
      pekerjaan: countToPairs(rows, 'pekerjaan').slice(0, 10),
      perkawinan: countToPairs(rows, 'status_perkawinan'),
      keluarga: countToPairs(rows, 'status_keluarga'),
      agama: countToPairs(rows, 'agama'),
      wilayah: countToPairs(rows, 'rw', (v) => `RW ${v}`),
    };

    statsCache = stats;
    statsCacheAt = Date.now(); statsCacheAppId = activeAppId; statsCacheAppId = activeAppId;
    return stats;
  }

  // Prefer Supabase if configured (produksi)
  if (isSupabaseConfigured()) {
    try {
      const pendudukEntity = createSupabaseEntity('Penduduk');
      const result = await pendudukEntity.list('-created_date', 10000);
      const rows = result?.items || result || [];
      
      const total = rows.length;
      const lakiLaki = rows.filter((r) => (r.jenis_kelamin || '').toLowerCase() === 'laki-laki').length;
      const perempuan = rows.filter((r) => (r.jenis_kelamin || '').toLowerCase() === 'perempuan').length;
      const mkRows = new Set(rows.map((r) => r.no_kk).filter((k) => k));
      const totalKK = mkRows.size;
      
      // Usia produktif (15-64) dari kolom kelompok_usia
      let usiaProduktif = 0;
      rows.forEach((r) => {
        const k = (r.kelompok_usia || '');
        const m = k.match(/(\d+)/);
        if (m && Number(m[1]) >= 15 && Number(m[1]) <= 64) usiaProduktif++;
      });
      
      const disabilitas = rows.filter((r) => (r.disabilitas || '') !== '').length;

      const stats = {
        total,
        totalKK: totalKK || 0,
        disabilitas,
        lakiLaki,
        perempuan,
        usiaProduktif,
        gender: countToPairs(rows, 'jenis_kelamin'),
        usia: countToPairs(rows, 'kelompok_usia'),
        pendidikan: countToPairs(rows, 'pendidikan'),
        pekerjaan: countToPairs(rows, 'pekerjaan').slice(0, 10),
        perkawinan: countToPairs(rows, 'status_perkawinan'),
        keluarga: countToPairs(rows, 'status_keluarga'),
        agama: countToPairs(rows, 'agama'),
        wilayah: normalizeWilayah(rows),
      };
      
      statsCache = stats;
      statsCacheAt = Date.now(); statsCacheAppId = activeAppId; statsCacheAppId = activeAppId;
      return stats;
    } catch (e) {
      console.warn('Supabase fetchPendudukStats failed, falling back to summary/local', e);
    }
  }

  // Fallback to summary JSON if available
  if (summary) {
    const stats = {
      total: summary.total,
      totalKK: summary.totalKK || 0,
      disabilitas: summary.disabilitas || 0,
      lakiLaki: summary.lakiLaki,
      perempuan: summary.perempuan,
      usiaProduktif: summary.usiaProduktif,
      gender: summary.gender || [],
      usia: summary.usia || [],
      pendidikan: summary.pendidikan || [],
      pekerjaan: summary.pekerjaan || [],
      perkawinan: summary.perkawinan || [],
      keluarga: summary.keluarga || [],
      agama: summary.agama || [],
      wilayah: summary.wilayah || [],
    };
    statsCache = stats;
    statsCacheAt = Date.now(); statsCacheAppId = activeAppId; statsCacheAppId = activeAppId;
    return stats;
  }

  // Final fallback ke CSV lokal (jika API dan summary JSON gagal)
  const rows = isLegacyTagogapu ? await loadLocalData('Penduduk') : [];
  const total = rows.length;
  const lakiLaki = rows.filter((r) => (r.jenis_kelamin || '').toLowerCase() === 'laki-laki').length;
  const perempuan = rows.filter((r) => (r.jenis_kelamin || '').toLowerCase() === 'perempuan').length;
  const mkRows = new Set(rows.map((r) => r.no_kk).filter((k) => k));
  const totalKK = mkRows.size;

  // Usia produktif (15-64) dari kolom kelompok_usia
  let usiaProduktif = 0;
  rows.forEach((r) => {
    const k = (r.kelompok_usia || '');
    const m = k.match(/(\d+)/);
    if (m && Number(m[1]) >= 15 && Number(m[1]) <= 64) usiaProduktif++;
  });

  const disabilitas = rows.filter((r) => (r.disabilitas || '') !== '').length;

  const stats = {
    total,
    totalKK: totalKK || 0,
    disabilitas,
    lakiLaki,
    perempuan,
    usiaProduktif,
    gender: countToPairs(rows, 'jenis_kelamin'),
    usia: countToPairs(rows, 'kelompok_usia'),
    pendidikan: countToPairs(rows, 'pendidikan'),
    pekerjaan: countToPairs(rows, 'pekerjaan').slice(0, 10),
    perkawinan: countToPairs(rows, 'status_perkawinan'),
    keluarga: countToPairs(rows, 'status_keluarga'),
    agama: countToPairs(rows, 'agama'),
    wilayah: countToPairs(rows, 'rw', (v) => `RW ${v}`),
  };

  statsCache = stats;
  statsCacheAt = Date.now(); statsCacheAppId = activeAppId; statsCacheAppId = activeAppId;
  return stats;
}

export function normalizeWilayah(rows) {
  return (rows || [])
    .filter((row) => row.rw)
    .map((row) => ({ name: `RW ${row.rw}`, value: row.count || 0 }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function countToPairs(rows, field, nameFn) {
  const counts = {};
  rows.forEach((r) => {
    const v = r[field] || '';
    if (v === '' || v === null || v === undefined) return;
    counts[v] = (counts[v] || 0) + 1;
  });
  return Object.entries(counts)
    .map(([name, value]) => ({ name: nameFn ? nameFn(name) : String(name).trim(), value: Number(value) || 0 }))
    .sort((a, b) => b.value - a.value);
}

export function toPairs(rows, field) {
  return (rows || [])
    .filter((row) => row[field] !== null && row[field] !== undefined && String(row[field]).trim() !== '')
    .map((row) => ({ name: String(row[field]).trim(), value: row.count || 0 }))
    .sort((a, b) => b.value - a.value);
}

export async function fetchAllPenduduk() {
  const stats = await fetchPendudukStats();
  return loadLocalData('Penduduk');
}

export async function fetchFilteredPenduduk(query = {}) {
  try {
    const pendudukEntity = createSupabaseEntity('Penduduk');
    const result = await pendudukEntity.filter(query, {
      sort: 'nama_lengkap',
      limit: 10000,
    });
    return result.items || [];
  } catch (e) {
    console.error('fetchFilteredPenduduk error:', e);
    return loadLocalData('Penduduk');
  }
}

export function fetchRwOptions() {
  return loadLocalData('Penduduk').then(rows => {
    return [...new Set(rows.map(r => r.rw).filter(Boolean))].sort();
  });
}