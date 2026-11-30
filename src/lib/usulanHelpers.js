import { createSupabaseEntity } from '@/api/supabaseAdapter.js';

/**
 * Normalize UsulanPembangunan data - merge item.data into root (same as Back Office)
 * This function is shared between admin and public pages to ensure 100% identical data structure
 */
export function normalizeUsulanData(rawList) {
  return (rawList || []).filter(Boolean).map(item => ({ ...item, ...(item.data || {}) }));
}

/**
 * Fetch usulan pembangunan data with consistent sorting and normalization
 * Used by both Admin and Public pages
 * @param {number} limit - Maximum number of records to fetch (default: 500)
 * @returns {Promise<Array>} Normalized usulan data array
 */
export async function fetchUsulanPembangunan(limit = 500) {
  const entity = createSupabaseEntity('UsulanPembangunan');
  const { items } = await entity.list('-created_date', limit);
  return normalizeUsulanData(items);
}

/**
 * Fetch usulan statistics with consistent sorting and normalization
 * Used by Public page for dashboard stats
 * @param {boolean} force - Force refresh cache
 * @returns {Promise<Object>} Stats object with total, disetujui, totalAnggaran, status, kategori, items
 */
export async function fetchUsulanStats({ force = false } = {}) {
  // Use existing usulanStats.js logic but with shared normalization
  const usulan = await fetchUsulanPembangunan(10000); // Fetch all for stats
  
  const countByStatus = {};
  const countByKategori = {};
  usulan.forEach((r) => {
    const s = r.status || 'Tidak Diketahui';
    countByStatus[s] = (countByStatus[s] || 0) + 1;
    const k = r.kategori || 'Tidak Diketahui';
    countByKategori[k] = (countByKategori[k] || 0) + 1;
  });
  
  return {
    total: usulan.length,
    disetujui: (countByStatus['Disetujui'] || 0) + (countByStatus['Masuk RKP'] || 0),
    totalAnggaran: usulan.reduce((sum, r) => sum + Number(r.anggaran_estimasi || 0), 0),
    status: countByStatus,
    kategori: countByKategori,
    items: usulan
  };
}

/**
 * Map usulan items for public display (used in Beranda.jsx)
 * Applies the same field mapping and fallbacks as public page
 */
export function mapUsulanItemsForPublic(items, limit = 4) {
  return items.slice(0, limit).map(item => {
    // Combine rw and dusun for lokasi (like Back Office)
    const lokasiParts = [];
    if (item.rw) lokasiParts.push(`RW ${item.rw}`);
    if (item.dusun) lokasiParts.push(item.dusun);
    const lokasi = lokasiParts.length > 0 ? lokasiParts.join(' / ') : (item.lokasi || 'Belum tercatat');
    
    return {
      ...item,
      // Use judul_usulan (form field) with fallback to nama_kegiatan
      nama_kegiatan: item.judul_usulan || item.nama_kegiatan || 'Tanpa Judul',
      // Use estimasi_anggaran (form field) with fallback to anggaran_estimasi
      anggaran_estimasi: item.estimasi_anggaran || item.anggaran_estimasi || 0,
      // Use normalized status field
      status: item.status || 'Diajukan',
      // Use combined lokasi
      lokasi
    };
  });
}