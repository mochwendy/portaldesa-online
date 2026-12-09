import { createSupabaseEntity } from '@/api/supabaseAdapter.js';
import { loadLocalData } from './localData';
import { isSupabaseConfigured } from '@/lib/supabaseClient.js';

let statsCache = null;
let statsCacheAt = 0;
const STATS_TTL = 60 * 1000;

const IS_LOCALHOST = typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

export async function fetchSuratStats({ force = false } = {}) {
  if (!force && statsCache && Date.now() - statsCacheAt < STATS_TTL) return statsCache;

  // Use Supabase if configured, even on localhost, to keep data in sync with admin
  if (isSupabaseConfigured()) {
    try {
      const suratEntity = createSupabaseEntity('SuratKeterangan');
      const result = await suratEntity.list('-created_date', 10000);
      const rows = (result?.items || result || [])
        .filter(r => r && (r.nama_pemohon || r.nik_pemohon || r.nomor_surat));
      
      const countByStatus = {};
      rows.forEach((r) => {
        const s = r.status || 'Tidak Diketahui';
        countByStatus[s] = (countByStatus[s] || 0) + 1;
      });
      
      const stats = {
        total: rows.length,
        status: countByStatus,
        diajukan: countByStatus['Diajukan'] || 0,
        diproses: (countByStatus['Diproses'] || 0) + (countByStatus['Disetujui'] || 0),
        selesai: countByStatus['Selesai'] || 0,
        ditolak: countByStatus['Ditolak'] || 0,
        // Channel-specific counts for consistency with admin
        portalDiajukan: rows.filter(r => (r.channel === 'Portal Warga' || r.channel === 'Portal') && r.status === 'Diajukan').length,
        portalTotal: rows.filter(r => r.channel === 'Portal Warga' || r.channel === 'Portal').length,
        loketTotal: rows.filter(r => (r.channel === 'Loket Desa' || r.channel === 'Loket Kelurahan')).length,
      };
      
      statsCache = stats;
      statsCacheAt = Date.now();
      return stats;
    } catch (e) {
      console.warn('Supabase fetchSuratStats failed, falling back to local data', e);
    }
  }

  // Fallback to local CSV
  const allRows = await loadLocalData('SuratKeterangan');
  const rows = allRows.filter(r => r && (r.nama_pemohon || r.nik_pemohon || r.nomor_surat));
  
  const countByStatus = {};
  rows.forEach((r) => {
    const s = r.status || 'Tidak Diketahui';
    countByStatus[s] = (countByStatus[s] || 0) + 1;
  });
  
  const stats = {
    total: rows.length,
    status: countByStatus,
    diajukan: countByStatus['Diajukan'] || 0,
    diproses: (countByStatus['Diproses'] || 0) + (countByStatus['Disetujui'] || 0),
    selesai: countByStatus['Selesai'] || 0,
    ditolak: countByStatus['Ditolak'] || 0,
    // Channel-specific counts for consistency with admin
    portalDiajukan: rows.filter(r => (r.channel === 'Portal Warga' || r.channel === 'Portal') && r.status === 'Diajukan').length,
    portalTotal: rows.filter(r => r.channel === 'Portal Warga' || r.channel === 'Portal').length,
    loketTotal: rows.filter(r => (r.channel === 'Loket Desa' || r.channel === 'Loket Kelurahan')).length,
  };
  
  statsCache = stats;
  statsCacheAt = Date.now();
  return stats;
}