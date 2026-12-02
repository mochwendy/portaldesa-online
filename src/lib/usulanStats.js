import { createSupabaseEntity } from '@/api/supabaseAdapter.js';
import { loadLocalData } from './localData';
import { isSupabaseConfigured } from '@/lib/supabaseClient.js';

let statsCache = null;
let statsCacheAt = 0;
const STATS_TTL = 60 * 1000; // 1 minute

// Check if running on localhost
const IS_LOCALHOST = typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export async function fetchUsulanStats({ force = false } = {}) {
  if (!force && statsCache && Date.now() - statsCacheAt < STATS_TTL) return statsCache;

  // Prefer Supabase if configured, even on localhost, to keep data in sync with admin
  if (isSupabaseConfigured()) {
    try {
      const usulanEntity = createSupabaseEntity('UsulanPembangunan');
      const result = await usulanEntity.list('-created_date', 10000);
      const rows = result?.items || result || [];
      
      const totalAnggaran = rows.reduce((sum, r) => sum + Number(r.estimasi_anggaran || r.anggaran_estimasi || 0), 0);
      
      const countByStatus = {};
      const countByKategori = {};
      rows.forEach((r) => {
        const s = r.status || 'Tidak Diketahui';
        countByStatus[s] = (countByStatus[s] || 0) + 1;
        const k = r.kategori || 'Tidak Diketahui';
        countByKategori[k] = (countByKategori[k] || 0) + 1;
      });
      
      const stats = {
        total: rows.length,
        disetujui: (countByStatus['Disetujui'] || 0) + (countByStatus['Masuk RKP'] || 0),
        totalAnggaran,
        status: countByStatus,
        kategori: countByKategori,
        items: rows
      };
      
      statsCache = stats;
      statsCacheAt = Date.now();
      return stats;
    } catch (e) {
      console.warn('Supabase fetchUsulanStats failed, falling back to CSV', e);
    }
  }

  // Fallback to CSV lokal
  const rows = await loadLocalData('UsulanPembangunan');
  const totalAnggaran = rows.reduce((sum, r) => sum + Number(r.estimasi_anggaran || r.anggaran_estimasi || 0), 0);
  
  const countByStatus = {};
  const countByKategori = {};
  rows.forEach((r) => {
    const s = r.status || 'Tidak Diketahui';
    countByStatus[s] = (countByStatus[s] || 0) + 1;
    const k = r.kategori || 'Tidak Diketahui';
    countByKategori[k] = (countByKategori[k] || 0) + 1;
  });
  
  const stats = {
    total: rows.length,
    disetujui: (countByStatus['Disetujui'] || 0) + (countByStatus['Masuk RKP'] || 0),
    totalAnggaran,
    status: countByStatus,
    kategori: countByKategori,
    items: rows
  };
  
  statsCache = stats;
  statsCacheAt = Date.now();
  return stats;
}

const formatRupiah = (n) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n || 0);

export { formatRupiah };