import React, { useState, useEffect, useMemo } from 'react';
import {
  Building2, ShieldCheck, Download, Search, ExternalLink,
  CheckCircle2, BarChart3, Users, FileCheck2, MapPin, LogOut, Sparkles,
  Wallet, MessageSquare, Store, HeartHandshake, Landmark, ClipboardList, TrendingUp, UserCheck, Briefcase,
  AlertTriangle, Printer, Eye, X, Layers, Phone, UserCog, Siren
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { transformRow, createSupabaseEntity } from '@/api/supabaseAdapter';
import { masterDesaKemendagri } from '@/data/masterDesaKemendagri';
import { useAuth } from '@/lib/AuthContext';

const SAMPLE_WILAYAH_FALLBACK = [
  {
    app_id: '3217082005',
    nama_desa: 'Desa Tagog Apu',
    kecamatan: 'Padalarang',
    kabupaten: 'Kabupaten Bandung Barat',
    domain_resmi: 'tagogapu.desa.id',
    status_aktif: true,
    penduduk_total: 8420,
    penduduk_laki: 4280,
    penduduk_perempuan: 4140,
    jumlah_kk: 2410,
    wajib_ktp: 6120,
    usia_anak: 2100,
    usia_produktif: 5420,
    usia_lansia: 900,
    suket_terbit: 318,
    suket_selesai: 304,
    suket_proses: 14,
    apbdes_anggaran: 2450000000,
    apbdes_realisasi: 2058000000,
    apbdes_persen: 84,
    pembangunan_total: 12,
    pembangunan_progres: 68,
    aspirasi_total: 48,
    aspirasi_menunggu: 2,
    aspirasi_proses: 4,
    aspirasi_selesai: 42,
    umkm_total: 64,
    bansos_total: 142, aset_total: 48, aset_nilai: 1850000000, aset_baik: 44, usulan_total: 24, usulan_disetujui: 16, usulan_proses: 8,
    skor_kematangan: 92,
  },
];

function toTitleCase(str) {
  return String(str || '').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()).trim();
}

function formatRupiahRingkas(nilai) {
  const num = Number(nilai) || 0;
  if (num >= 1_000_000_000) return `Rp ${(num / 1_000_000_000).toFixed(2).replace('.', ',')} M`;
  if (num >= 1_000_000) return `Rp ${(num / 1_000_000).toFixed(1).replace('.', ',')} Jt`;
  return `Rp ${num.toLocaleString('id-ID')}`;
}

export default function WilayahDashboard() {
  const { user, logout } = useAuth();
  const rawKode = (user?.group_code || user?.grup_kode || '').toUpperCase();
  const isSuperUser = rawKode === 'SU';
  const isKabUser = rawKode === 'KAB';
  const isKecUser = rawKode === 'KEC';

  const [viewLevel, setViewLevel] = useState(rawKode === 'KEC' ? 'KEC' : 'KAB');
  const [tableTab, setTableTab] = useState('desa');
  const [detailDesa, setDetailDesa] = useState(null);
  const [desaList, setDesaList] = useState(SAMPLE_WILAYAH_FALLBACK);
  const [suratJenisMap, setSuratJenisMap] = useState({});
  const [pekerjaanMap, setPekerjaanMap] = useState({});
  const [detailListMap, setDetailListMap] = useState({});
  const [bansosJenisMap, setBansosJenisMap] = useState({});
  const [kontakDaruratList, setKontakDaruratList] = useState([]);
  const [selectedKabupaten, setSelectedKabupaten] = useState('ALL');
  const [selectedKecamatan, setSelectedKecamatan] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    async function fetchAllRows(tableName, maxRows = 25000) {
      const all = [];
      const pageSize = 1000;
      for (let from = 0; from < maxRows; from += pageSize) {
        const { data, error } = await supabase.from(tableName).select('id, data').range(from, from + pageSize - 1);
        if (error || !Array.isArray(data) || data.length === 0) break;
        all.push(...data);
        if (data.length < pageSize) break;
      }
      return all;
    }

    async function loadTerritoryData() {
      setLoading(true);
      try {
        const [
          wsRes, profilRes, pendudukRows, suratRes, apbdesRes,
          aspirasiRes, umkmRes, asetRes, usulanRes, pembangunanRes, bansosRes, perangkatRes, daruratRes,
        ] = await Promise.allSettled([
          supabase.from('WebsiteSetting').select('*').limit(500),
          supabase.from('ProfilDesa').select('*').limit(500),
          fetchAllRows('Penduduk', 25000),
          supabase.from('SuratKeterangan').select('*').limit(2000),
          supabase.from('APBDes').select('*').limit(1000),
          fetchAllRows('Aspirasi', 10000),
          supabase.from('UMKM').select('*').limit(1000),
          supabase.from('AsetDesa').select('*').limit(2000),
          supabase.from('UsulanPembangunan').select('*').limit(2000),
          supabase.from('RealisasiPembangunan').select('*').limit(1000),
          supabase.from('BansosPenerima').select('*').limit(2000),
          supabase.from('PerangkatDesa').select('*').limit(1000),
          supabase.from('KontakDarurat').select('*').limit(1000),
        ]);

        const getRows = (res) => (res.status === 'fulfilled' && Array.isArray(res.value?.data) ? res.value.data : []);
        const tenantMap = new Map();
        const kkSetMap = new Map();
        const rwSetMap = new Map();
        const rtSetMap = new Map();
        const jenisPerTenant = {};
        const jobPerTenant = {};
        const bansosPerTenant = {};
        const detailsPerTenant = {};

        const TAGOGAPU_ALIASES = new Set(['', '3217082005', 'default', 'tagogapu', 'portal-tagogapu', 'simdesta-premium']);
        const CEMPAKA_ALIASES = new Set(['3217082004', 'cempakamekar', 'cempaka-mekar']);

        const resolveAppId = (rawAppId) => {
          const rawLower = String(rawAppId ?? '').trim().toLowerCase();
          if (rawLower === 'official' || rawLower.startsWith('saas_')) return null;
          const appId = TAGOGAPU_ALIASES.has(rawLower) ? '3217082005' : CEMPAKA_ALIASES.has(rawLower) ? '3217082004' : String(rawAppId).trim();
          return appId.length >= 10 ? appId : null;
        };

        const ensureTenant = (rawAppId) => {
          const appId = resolveAppId(rawAppId);
          if (!appId) return null;
          if (!tenantMap.has(appId)) {
            const ref = (masterDesaKemendagri || []).find((m) => String(m.kode_desa) === appId);
            tenantMap.set(appId, {
              app_id: appId,
              nama_desa: ref ? `Desa ${ref.nama_desa}` : `Desa ${appId}`,
              kecamatan: ref ? toTitleCase(ref.kecamatan) : 'Padalarang',
              kabupaten: ref ? `Kabupaten ${toTitleCase(ref.kabupaten_kota)}` : 'Kabupaten Bandung Barat',
              domain_resmi: ref ? `${ref.nama_desa.toLowerCase().replace(/[^a-z0-9]/g, '')}.desa.id` : `${appId}.desa.id`,
              status_aktif: appId === '3217082005',
              has_profil: false, has_kontak: false,
              penduduk_total: 0, penduduk_laki: 0, penduduk_perempuan: 0, jumlah_kk: 0, wajib_ktp: 0,
              usia_anak: 0, usia_produktif: 0, usia_lansia: 0,
              suket_terbit: 0, suket_selesai: 0, suket_proses: 0,
              apbdes_anggaran: 0, apbdes_realisasi: 0,
              pembangunan_total: 0, pembangunan_progres_sum: 0,
              aspirasi_total: 0, aspirasi_menunggu: 0, aspirasi_proses: 0, aspirasi_selesai: 0,
              umkm_total: 0, bansos_total: 0, perangkat_total: 0, rw_total: 0, rt_total: 0, aset_total: 0, aset_nilai: 0, aset_baik: 0, usulan_total: 0, usulan_disetujui: 0, usulan_proses: 0,
            });
            kkSetMap.set(appId, new Set());
            rwSetMap.set(appId, new Set());
            rtSetMap.set(appId, new Set());
            bansosPerTenant[appId] = {};
            jenisPerTenant[appId] = {};
            jobPerTenant[appId] = {};
            detailsPerTenant[appId] = { proyek: [], aspirasi: [], apbdes: [] };
          }
          return tenantMap.get(appId);
        };

        ['3217082005', '3217082004', '3217082001'].forEach((kode) => ensureTenant(kode));

        getRows(wsRes).forEach((row) => {
          const flat = transformRow(row) || {};
          const t = ensureTenant(row.app_id || flat.app_id);
          if (!t) return;
          if (flat.nama_desa) t.nama_desa = flat.nama_desa;
          if (flat.kecamatan) t.kecamatan = toTitleCase(String(flat.kecamatan).replace(/^(kecamatan|kec\.?)\s*/i, ''));
          if (flat.kabupaten) t.kabupaten = `Kabupaten ${toTitleCase(String(flat.kabupaten).replace(/^(kabupaten|kab\.?)\s*/i, ''))}`;
          if (flat.custom_domain) t.domain_resmi = flat.custom_domain;
          if (flat.telepon || flat.email || flat.whatsapp) t.has_kontak = true;
          if (typeof flat.is_active === 'boolean') t.status_aktif = flat.is_active;
          else if (typeof flat.status_aktif === 'boolean') t.status_aktif = flat.status_aktif;
          else if (flat.status === 'aktif' || flat.status === 'active') t.status_aktif = true;
          else if (flat.status === 'nonaktif' || flat.status === 'demo') t.status_aktif = false;
        });

        getRows(profilRes).forEach((row) => {
          const flat = transformRow(row) || {};
          const t = ensureTenant(row.app_id || flat.app_id);
          if (!t) return;
          t.has_profil = true;
          if (flat.nama_desa && !t.nama_desa.includes(flat.nama_desa)) t.nama_desa = flat.nama_desa;
          if (flat.kecamatan) t.kecamatan = toTitleCase(String(flat.kecamatan).replace(/^(kecamatan|kec\.?)\s*/i, ''));
          if (flat.kabupaten) t.kabupaten = `Kabupaten ${toTitleCase(String(flat.kabupaten).replace(/^(kabupaten|kab\.?)\s*/i, ''))}`;
        });
        const nowYear = new Date().getFullYear();
        (pendudukRows.status === 'fulfilled' && Array.isArray(pendudukRows.value) ? pendudukRows.value : []).forEach((row) => {
          const flat = transformRow(row) || {};
          const t = ensureTenant(row.app_id || flat.app_id);
          if (!t) return;
          const aggTotal = Number(flat.total ?? flat.jumlah_penduduk ?? 0);
          if (!Number.isNaN(aggTotal) && aggTotal > 0 && !flat.nik && !flat.nama) {
            t.penduduk_total = Math.max(t.penduduk_total, aggTotal);
          } else {
            t.penduduk_total += 1;
            const jk = String(flat.jenis_kelamin || flat.gender || '').toUpperCase();
            if (jk.startsWith('L')) t.penduduk_laki += 1;
            else if (jk.startsWith('P')) t.penduduk_perempuan += 1;
            const noKk = String(flat.no_kk || flat.nomor_kk || '').trim();
            if (noKk && noKk.length >= 6) kkSetMap.get(t.app_id)?.add(noKk);
            const rwVal = String(flat.rw || '').trim().replace(/^0+/, '');
            const rtVal = String(flat.rt || '').trim().replace(/^0+/, '');
            if (rwVal && rwVal !== '-') rwSetMap.get(t.app_id)?.add(rwVal);
            if (rtVal && rtVal !== '-') rtSetMap.get(t.app_id)?.add(`${rwVal}-${rtVal}`);
            const tglLahir = String(flat.tanggal_lahir || flat.tgl_lahir || '');
            const tahunLahir = Number(tglLahir.slice(0, 4));
            if (tahunLahir > 1900) {
              const umur = nowYear - tahunLahir;
              if (umur >= 17) t.wajib_ktp += 1;
              if (umur < 15) t.usia_anak += 1;
              else if (umur < 60) t.usia_produktif += 1;
              else t.usia_lansia += 1;
            }
            const kerja = toTitleCase(flat.pekerjaan || flat.mata_pencaharian || '');
            if (kerja && kerja !== '-' && kerja !== 'Belum/Tidak Bekerja' && kerja !== 'Mengurus Rumah Tangga') {
              jobPerTenant[t.app_id][kerja] = (jobPerTenant[t.app_id][kerja] || 0) + 1;
            }
          }
        });

        getRows(suratRes).forEach((row) => {
          const flat = transformRow(row) || {};
          const t = ensureTenant(row.app_id || flat.app_id);
          if (!t) return;
          t.suket_terbit += 1;
          const st = String(flat.status || '').toLowerCase();
          if (st.includes('selesai') || st.includes('terbit') || st.includes('setuju') || st.includes('approved')) t.suket_selesai += 1;
          else t.suket_proses += 1;
          const jenis = String(flat.jenis_surat || flat.kategori || flat.nama_surat || 'Surat Keterangan Umum').trim();
          jenisPerTenant[t.app_id][jenis] = (jenisPerTenant[t.app_id][jenis] || 0) + 1;
        });

        getRows(apbdesRes).forEach((row) => {
          const flat = transformRow(row) || {};
          const t = ensureTenant(row.app_id || flat.app_id);
          if (!t) return;
          const angg = Number(flat.anggaran) || 0;
          const real = Number(flat.realisasi) || 0;
          t.apbdes_anggaran += angg;
          t.apbdes_realisasi += real;
          detailsPerTenant[t.app_id].apbdes.push({
            uraian: flat.uraian || flat.bidang || flat.kategori || 'Pos Anggaran Desa',
            jenis: flat.jenis || 'Belanja',
            anggaran: angg,
            realisasi: real,
          });
        });

        (aspirasiRes.status === 'fulfilled' && Array.isArray(aspirasiRes.value) ? aspirasiRes.value : []).forEach((row) => {
          const flat = transformRow(row) || {};
          const rawId = String(row.app_id ?? flat.app_id ?? '').trim().toLowerCase();
          const t = ensureTenant(rawId);
          if (!t) return;
          const st = String(flat.status || '').trim().toLowerCase();
          // Samakan persis dengan Dashboard Desa (Baru, Diproses, Selesai)
          if (st === 'baru') t.aspirasi_menunggu += 1;
          else if (st === 'diproses') t.aspirasi_proses += 1;
          else if (st === 'selesai') t.aspirasi_selesai += 1;
          else return;
          t.aspirasi_total += 1;
          detailsPerTenant[t.app_id].aspirasi.push({
            judul: flat.judul || flat.kategori || 'Aspirasi Warga',
            pengirim: flat.nama_pengirim || flat.nama || 'Warga Desa',
            status: flat.status || 'Baru',
          });
        });



        getRows(asetRes).forEach((row) => {
          const flat = transformRow(row) || {};
          const rawId = String(row.app_id ?? flat.app_id ?? '').trim().toLowerCase();
          const t = ensureTenant(rawId);
          if (!t) return;
          const jml = Math.max(1, Number(flat.jumlah || 1) || 1);
          t.aset_total += jml;
          t.aset_nilai += Number(flat.nilai_perolehan ?? flat.nilai ?? flat.harga ?? 0) || 0;
          const kond = String(flat.kondisi || 'Baik').toLowerCase();
          if (kond.includes('baik')) t.aset_baik += jml;
        });

        getRows(usulanRes).forEach((row) => {
          const flat = transformRow(row) || {};
          const rawId = String(row.app_id ?? flat.app_id ?? '').trim().toLowerCase();
          const t = ensureTenant(rawId);
          if (!t) return;
          t.usulan_total += 1;
          const st = String(flat.status || '').toLowerCase();
          if (st.includes('setuju') || st.includes('rkp') || st.includes('prioritas') || st.includes('selesai')) {
            t.usulan_disetujui += 1;
          } else {
            t.usulan_proses += 1;
          }
        });

        const daruratItems = [];
        getRows(bansosRes).forEach((row) => {
          const flat = transformRow(row) || {};
          const rawId = String(row.app_id ?? flat.app_id ?? '').trim().toLowerCase();
          const t = ensureTenant(rawId);
          if (!t) return;
          const prog = toTitleCase(flat.jenis_bantuan || flat.jenis_bansos || flat.program || flat.kategori || 'Bantuan Sosial');
          bansosPerTenant[t.app_id][prog] = (bansosPerTenant[t.app_id][prog] || 0) + 1;
        });

        getRows(perangkatRes).forEach((row) => {
          const flat = transformRow(row) || {};
          const rawId = String(row.app_id ?? flat.app_id ?? '').trim().toLowerCase();
          const t = ensureTenant(rawId);
          if (t && (flat.nama || flat.jabatan)) t.perangkat_total += 1;
        });

        getRows(daruratRes).forEach((row) => {
          const flat = transformRow(row) || {};
          const rawId = String(row.app_id ?? flat.app_id ?? '').trim().toLowerCase();
          const t = ensureTenant(rawId);
          if (!t) return;
          const telp = String(flat.no_telepon || flat.telepon || '').trim();
          if (!telp) return;
          daruratItems.push({
            id: row.id || `${t.app_id}-${daruratItems.length}`,
            app_id: t.app_id,
            nama_desa: t.nama_desa,
            kecamatan: t.kecamatan,
            kabupaten: t.kabupaten,
            layanan: flat.nama_layanan || flat.judul || flat.kategori || 'Layanan Darurat',
            petugas: flat.nama_petugas || flat.jabatan || 'Posko Siaga Desa',
            kategori: flat.kategori || 'Layanan Desa',
            telepon: telp,
          });
        });

        getRows(pembangunanRes).forEach((row) => {
          const flat = transformRow(row) || {};
          const t = ensureTenant(row.app_id || flat.app_id);
          if (!t) return;
          t.pembangunan_total += 1;
          const rawProg = flat.progres_fisik ?? flat.persentase_fisik ?? flat.progres ?? flat.persentase ?? flat.progress;
          const prog = Number(String(rawProg ?? '').replace('%', '').trim());
          const angg = Number(flat.anggaran ?? flat.pagu ?? flat.nilai_anggaran ?? 0);
          const real = Number(flat.realisasi ?? flat.nilai_realisasi ?? flat.terserap ?? 0);
          let calcProg = 0;
          if (!Number.isNaN(prog) && prog > 0) calcProg = Math.min(100, prog);
          else if (angg > 0 && real > 0) calcProg = Math.min(100, Math.round((real / angg) * 100));
          else if (String(flat.status || '').toLowerCase().includes('selesai')) calcProg = 100;
          t.pembangunan_progres_sum += calcProg;
          detailsPerTenant[t.app_id].proyek.push({
            nama: flat.nama_kegiatan || flat.judul || 'Kegiatan Pembangunan Desa',
            lokasi: flat.lokasi || '-',
            anggaran: angg,
            progres: calcProg,
          });
        });

        const countStatusDesa = async (appId, st) => {
          let q = supabase.from('Aspirasi').select('id', { count: 'exact', head: true });
          if (st === 'Diproses') {
            q = q.in('data->>status', ['Diproses', 'Dijawab', 'diproses', 'dijawab']);
          } else {
            q = q.ilike('data->>status', st);
          }
          if (appId === '3217082005') {
            q = q.or('data->>app_id.in.(3217082005,default,tagogapu,portal-tagogapu,simdesta-premium),data->>app_id.is.null');
          } else {
            q = q.filter('data->>app_id', 'eq', appId);
          }
          const { count } = await q;
          return count || 0;
        };
        const countTableDesa = async (tableName, appId, statusFilter = null) => {
          let q = supabase.from(tableName).select('id', { count: 'exact', head: true });
          if (statusFilter) {
            q = q.ilike('data->>status', statusFilter);
          }
          if (appId === '3217082005') {
            q = q.or('data->>app_id.in.(3217082005,default,tagogapu,portal-tagogapu,simdesta-premium),data->>app_id.is.null');
          } else {
            q = q.filter('data->>app_id', 'eq', appId);
          }
          const { count } = await q;
          return count || 0;
        };
        await Promise.all(Array.from(tenantMap.values()).map(async (t) => {
          const [b, pr, s, umkmCnt, beritaCnt] = await Promise.all([
            countStatusDesa(t.app_id, 'Baru'),
            countStatusDesa(t.app_id, 'Diproses'),
            countStatusDesa(t.app_id, 'Selesai'),
            countTableDesa('UMKM', t.app_id, 'Aktif'),
            countTableDesa('BansosPenerima', t.app_id, null),
          ]);
          t.aspirasi_menunggu = b; t.aspirasi_proses = pr; t.aspirasi_selesai = s;
          t.aspirasi_total = b + pr + s;
          t.umkm_total = umkmCnt;
          t.bansos_total = beritaCnt;
        }));
        const realList = Array.from(tenantMap.values()).map((t) => {
          const kkCount = kkSetMap.get(t.app_id)?.size || 0;
          const apbdesPersen = t.apbdes_anggaran > 0 ? Math.min(100, Math.round((t.apbdes_realisasi / t.apbdes_anggaran) * 100)) : 0;
          const pembangunanProgres = t.pembangunan_total > 0 ? Math.round(t.pembangunan_progres_sum / t.pembangunan_total) : 0;
          let skor = 20;
          if (t.has_profil || t.has_kontak) skor += 20;
          if (t.penduduk_total > 0) skor += 20;
          if (t.apbdes_anggaran > 0) skor += 20;
          if (t.suket_terbit > 0) skor += 20;
          const rwCount = rwSetMap.get(t.app_id)?.size || 0;
          const rtCount = rtSetMap.get(t.app_id)?.size || 0;
          return { ...t, jumlah_kk: kkCount, rw_total: rwCount, rt_total: rtCount, apbdes_persen: apbdesPersen, pembangunan_progres: pembangunanProgres, skor_kematangan: skor };
        });

        if (active && realList.length > 0) {
          setDesaList(realList);
          setSuratJenisMap(jenisPerTenant);
          setPekerjaanMap(jobPerTenant);
          setBansosJenisMap(bansosPerTenant);
          setKontakDaruratList(daruratItems);
          setDetailListMap(detailsPerTenant);
        }
      } catch (err) {
        console.warn('Gagal memuat agregasi produksi wilayah:', err);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadTerritoryData();
    return () => { active = false; };
  }, []);
  const kabupatenOptions = useMemo(() => Array.from(new Set(desaList.map((d) => d.kabupaten).filter(Boolean))), [desaList]);
  const kecamatanOptions = useMemo(() => {
    const base = selectedKabupaten === 'ALL' ? desaList : desaList.filter((d) => d.kabupaten === selectedKabupaten);
    return Array.from(new Set(base.map((d) => d.kecamatan).filter(Boolean)));
  }, [desaList, selectedKabupaten]);

  useEffect(() => {
    if ((isKabUser || isKecUser) && kabupatenOptions.length > 0) setSelectedKabupaten(user?.kabupaten || kabupatenOptions[0]);
    if ((viewLevel === 'KEC' || isKecUser) && kecamatanOptions.length > 0) setSelectedKecamatan(user?.kecamatan || kecamatanOptions[0]);
    if (viewLevel === 'KAB' && !isKecUser) setSelectedKecamatan('ALL');
  }, [viewLevel, kabupatenOptions, kecamatanOptions, isKabUser, isKecUser, user?.kabupaten, user?.kecamatan]);

  const filteredDesa = useMemo(() => {
    return desaList.filter((d) => {
      if (selectedKabupaten !== 'ALL' && String(d.kabupaten || '').toLowerCase() !== String(selectedKabupaten || '').toLowerCase()) return false;
      if (selectedKecamatan !== 'ALL' && String(d.kecamatan || '').toLowerCase() !== String(selectedKecamatan || '').toLowerCase()) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return d.nama_desa.toLowerCase().includes(q) || d.kecamatan.toLowerCase().includes(q) || d.domain_resmi.toLowerCase().includes(q);
      }
      return true;
    });
  }, [desaList, selectedKabupaten, selectedKecamatan, searchQuery]);

  const kecamatanSummaryList = useMemo(() => {
    const map = new Map();
    filteredDesa.forEach((d) => {
      const key = `${d.kabupaten}__${d.kecamatan}`;
      if (!map.has(key)) {
        map.set(key, {
          kecamatan: d.kecamatan,
          kabupaten: d.kabupaten,
          jumlahDesa: 0,
          desaAktif: 0,
          pendudukTotal: 0,
          suketTotal: 0,
          anggaranTotal: 0,
          realisasiTotal: 0,
          skorSum: 0,
        });
      }
      const item = map.get(key);
      item.jumlahDesa += 1;
      if (d.status_aktif) item.desaAktif += 1;
      item.pendudukTotal += d.penduduk_total || 0;
      item.suketTotal += d.suket_terbit || 0;
      item.anggaranTotal += d.apbdes_anggaran || 0;
      item.realisasiTotal += d.apbdes_realisasi || 0;
      item.skorSum += d.skor_kematangan || 0;
    });
    return Array.from(map.values()).map((k) => ({
      ...k,
      apbdesPersen: k.anggaranTotal > 0 ? Math.min(100, Math.round((k.realisasiTotal / k.anggaranTotal) * 100)) : 0,
      avgSkor: k.jumlahDesa > 0 ? Math.round(k.skorSum / k.jumlahDesa) : 0,
    }));
  }, [filteredDesa]);

  const earlyWarnings = useMemo(() => {
    const alerts = [];
    filteredDesa.forEach((d) => {
      if ((d.aspirasi_menunggu || 0) >= 5) {
        alerts.push({
          id: `${d.app_id}-asp`,
          desa: d.nama_desa,
          kecamatan: d.kecamatan,
          level: 'high',
          label: `${d.aspirasi_menunggu} Aspirasi Menunggu Tindak Lanjut`,
          saran: 'Dorong operator desa segera merespons aduan warga.',
        });
      }
      if (d.status_aktif && (d.apbdes_anggaran || 0) > 0 && (d.apbdes_persen || 0) < 50) {
        alerts.push({
          id: `${d.app_id}-apb`,
          desa: d.nama_desa,
          kecamatan: d.kecamatan,
          level: 'medium',
          label: `Serapan APBDes Rendah (${d.apbdes_persen}%)`,
          saran: 'Perlu evaluasi percepatan realisasi anggaran desa.',
        });
      }
      if (!d.status_aktif || (d.penduduk_total || 0) === 0) {
        alerts.push({
          id: `${d.app_id}-data`,
          desa: d.nama_desa,
          kecamatan: d.kecamatan,
          level: 'info',
          label: !d.status_aktif ? 'Status Masih Demo / Belum Go-Live' : 'Data Kependudukan Belum Terisi',
          saran: 'Jadwalkan pendampingan aktivasi & migrasi data induk.',
        });
      }
    });
    return alerts;
  }, [filteredDesa]);

  const summary = useMemo(() => {
    const total = filteredDesa.length || 1;
    const desaAktif = filteredDesa.filter((d) => d.status_aktif).length;
    const totalPenduduk = filteredDesa.reduce((a, i) => a + (i.penduduk_total || 0), 0);
    const totalLaki = filteredDesa.reduce((a, i) => a + (i.penduduk_laki || 0), 0);
    const totalPerempuan = filteredDesa.reduce((a, i) => a + (i.penduduk_perempuan || 0), 0);
    const totalKK = filteredDesa.reduce((a, i) => a + (i.jumlah_kk || 0), 0);
    const totalWajibKtp = filteredDesa.reduce((a, i) => a + (i.wajib_ktp || 0), 0);
    const usiaAnak = filteredDesa.reduce((a, i) => a + (i.usia_anak || 0), 0);
    const usiaProduktif = filteredDesa.reduce((a, i) => a + (i.usia_produktif || 0), 0);
    const usiaLansia = filteredDesa.reduce((a, i) => a + (i.usia_lansia || 0), 0);
    const totalSuket = filteredDesa.reduce((a, i) => a + (i.suket_terbit || 0), 0);
    const totalSuketSelesai = filteredDesa.reduce((a, i) => a + (i.suket_selesai || 0), 0);
    const totalSuketProses = filteredDesa.reduce((a, i) => a + (i.suket_proses || 0), 0);
    const totalAnggaran = filteredDesa.reduce((a, i) => a + (i.apbdes_anggaran || 0), 0);
    const totalRealisasi = filteredDesa.reduce((a, i) => a + (i.apbdes_realisasi || 0), 0);
    const serapanNominalPersen = totalAnggaran > 0 ? Math.min(100, Math.round((totalRealisasi / totalAnggaran) * 100)) : 0;
    const totalAspirasi = filteredDesa.reduce((a, i) => a + (i.aspirasi_total || 0), 0);
    const totalAspirasiMenunggu = filteredDesa.reduce((a, i) => a + (i.aspirasi_menunggu || 0), 0);
    const totalAspirasiProses = filteredDesa.reduce((a, i) => a + (i.aspirasi_proses || 0), 0);
    const totalAspirasiSelesai = filteredDesa.reduce((a, i) => a + (i.aspirasi_selesai || 0), 0);
    const totalUmkm = filteredDesa.reduce((a, i) => a + (i.umkm_total || 0), 0);
    const totalBansos = filteredDesa.reduce((a, i) => a + (i.bansos_total || 0), 0);
    const totalPerangkat = filteredDesa.reduce((a, i) => a + (i.perangkat_total || 0), 0);
    const totalRW = filteredDesa.reduce((a, i) => a + (i.rw_total || 0), 0);
    const totalRT = filteredDesa.reduce((a, i) => a + (i.rt_total || 0), 0);
    const totalAset = filteredDesa.reduce((a, i) => a + (i.aset_total || 0), 0);
    const totalAsetNilai = filteredDesa.reduce((a, i) => a + (i.aset_nilai || 0), 0);
    const totalAsetBaik = filteredDesa.reduce((a, i) => a + (i.aset_baik || 0), 0);
    const totalUsulan = filteredDesa.reduce((a, i) => a + (i.usulan_total || 0), 0);
    const totalUsulanDisetujui = filteredDesa.reduce((a, i) => a + (i.usulan_disetujui || 0), 0);
    const totalUsulanProses = filteredDesa.reduce((a, i) => a + (i.usulan_proses || 0), 0);
    const totalPembangunan = filteredDesa.reduce((a, i) => a + (i.pembangunan_total || 0), 0);
    const desaBerproyek = filteredDesa.filter((d) => d.pembangunan_total > 0);
    const avgPembangunanProgres = desaBerproyek.length > 0 ? Math.round(desaBerproyek.reduce((a, i) => a + (i.pembangunan_progres || 0), 0) / desaBerproyek.length) : 0;
    const jenisAgg = {};
    const jobAgg = {};
    const bansosAgg = {};
    filteredDesa.forEach((d) => {
      Object.entries(suratJenisMap[d.app_id] || {}).forEach(([k, v]) => { jenisAgg[k] = (jenisAgg[k] || 0) + v; });
      Object.entries(pekerjaanMap[d.app_id] || {}).forEach(([k, v]) => { jobAgg[k] = (jobAgg[k] || 0) + v; });
      Object.entries(bansosJenisMap[d.app_id] || {}).forEach(([k, v]) => { bansosAgg[k] = (bansosAgg[k] || 0) + v; });
    });
    return {
      jumlahDesa: filteredDesa.length, desaAktif, desaDemo: filteredDesa.length - desaAktif,
      avgMaturity: Math.round(filteredDesa.reduce((a, i) => a + (i.skor_kematangan || 0), 0) / total),
      totalSuket, totalSuketSelesai, totalSuketProses,
      totalPenduduk, totalLaki, totalPerempuan, totalKK, totalWajibKtp, usiaAnak, usiaProduktif, usiaLansia,
      totalAnggaran, totalRealisasi,
      avgApbdes: totalAnggaran > 0 ? serapanNominalPersen : Math.round(filteredDesa.reduce((a, i) => a + (i.apbdes_persen || 0), 0) / total),
      totalAspirasi, totalAspirasiMenunggu, totalAspirasiProses, totalAspirasiSelesai,
      totalUmkm, totalBansos, totalPerangkat, totalRW, totalRT, totalAset, totalAsetNilai, totalAsetBaik, totalUsulan, totalUsulanDisetujui, totalUsulanProses, totalPembangunan, avgPembangunanProgres,
      topJenisSurat: Object.entries(jenisAgg).sort((a, b) => b[1] - a[1]).slice(0, 5),
      topPekerjaan: Object.entries(jobAgg).sort((a, b) => b[1] - a[1]).slice(0, 5),
      topBansos: Object.entries(bansosAgg).sort((a, b) => b[1] - a[1]).slice(0, 5),
    };
  }, [filteredDesa, suratJenisMap, pekerjaanMap, bansosJenisMap]);
  const handleExportCsv = () => {
    const headers = ['Kode_Desa', 'Nama_Desa', 'Kecamatan', 'Kabupaten', 'Domain_Resmi', 'Penduduk_Total', 'Laki_Laki', 'Perempuan', 'Jumlah_KK', 'SUKET_Terbit', 'Pagu_APBDes', 'Realisasi_APBDes', 'APBDes_Persen', 'Proyek_Fisik', 'Progres_Fisik_Persen', 'UMKM_Terdata', 'Skor_Kematangan'];
    const rows = filteredDesa.map((d) => [d.app_id, `"${d.nama_desa}"`, `"${d.kecamatan}"`, `"${d.kabupaten}"`, d.domain_resmi, d.penduduk_total, d.penduduk_laki || 0, d.penduduk_perempuan || 0, d.jumlah_kk || 0, d.suket_terbit, d.apbdes_anggaran || 0, d.apbdes_realisasi || 0, d.apbdes_persen, d.pembangunan_total || 0, d.pembangunan_progres || 0, d.umkm_total || 0, d.skor_kematangan]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Rekap_Wilayah_${viewLevel}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const genderTotal = (summary.totalLaki + summary.totalPerempuan) || 1;
  const lakiPersen = summary.totalLaki > 0 ? Math.round((summary.totalLaki / genderTotal) * 100) : 50;
  const perempuanPersen = summary.totalPerempuan > 0 ? 100 - lakiPersen : 50;
  const maxPopulasiDesa = Math.max(...filteredDesa.map((d) => d.penduduk_total || 0), 1);
  const activeDetailObj = detailDesa ? (detailListMap[detailDesa.app_id] || { proyek: [], aspirasi: [], apbdes: [] }) : null;
  const filteredDarurat = useMemo(() => {
    const allowedIds = new Set(filteredDesa.map((d) => d.app_id));
    return kontakDaruratList.filter((item) => allowedIds.has(item.app_id));
  }, [kontakDaruratList, filteredDesa]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 print:bg-white">
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 10mm 12mm; }
          html, body, #root {
            background: #ffffff !important;
            height: auto !important;
            min-height: 0 !important;
            overflow: visible !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body * { visibility: hidden !important; }
          #wilayah-print-area, #wilayah-print-area * { visibility: visible !important; }
          #wilayah-print-area {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          .no-print { display: none !important; }
          .print-only { display: block !important; }
        }
      `}</style>
      <header className="sticky top-0 z-40 bg-slate-950 text-white border-b border-slate-800 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/logo-kelola-desa.png" alt="Logo Kelola Desa ID" className="w-9 h-9 rounded-full object-cover" />
            <div>
              <div className="text-sm font-extrabold tracking-tight flex items-center gap-2">
                <span>KENDALI EKSEKUTIF WILAYAH</span>
                <span className="px-2 py-0.5 rounded bg-blue-700 text-[10px] font-bold uppercase">{viewLevel === 'KAB' ? 'Level Kabupaten' : 'Level Kecamatan'}</span>
              </div>
              <div className="text-[11px] text-slate-400">{viewLevel === 'KAB' ? 'Dinas PMD • Diskominfo • Pimpinan Daerah' : `Pemerintah Kecamatan ${selectedKecamatan !== 'ALL' ? selectedKecamatan : ''}`}</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {isSuperUser && (
              <div className="hidden sm:flex items-center p-1 rounded-xl bg-slate-900 border border-slate-800 text-xs font-bold">
                <button type="button" onClick={() => setViewLevel('KAB')} className={`px-3 py-1.5 rounded-lg ${viewLevel === 'KAB' ? 'bg-blue-700 text-white' : 'text-slate-400 hover:text-white'}`}>Mode Kabupaten</button>
                <button type="button" onClick={() => setViewLevel('KEC')} className={`px-3 py-1.5 rounded-lg ${viewLevel === 'KEC' ? 'bg-blue-700 text-white' : 'text-slate-400 hover:text-white'}`}>Mode Kecamatan</button>
              </div>
            )}
            {isSuperUser && <a href="/admin" className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200">Panel Pusat</a>}
            <button type="button" onClick={logout} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-200 text-xs font-semibold"><LogOut className="w-3.5 h-3.5" /> Keluar</button>
          </div>
        </div>
      </header>

      <main id="wilayah-print-area" className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6 print:py-2">
        <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[11px] font-extrabold uppercase"><ShieldCheck className="w-3.5 h-3.5" /> Otonomi Digital Desa &amp; Interoperabilitas Wilayah</div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">{viewLevel === 'KAB' ? 'Dasbor Pemantauan Tata Kelola Desa Tingkat Kabupaten' : `Dasbor Pembinaan Desa — Kecamatan ${selectedKecamatan !== 'ALL' ? selectedKecamatan : ''}`}</h1>
            <p className="text-xs text-slate-600">Laporan Eksekutif Terintegrasi • Dicetak pada {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 no-print">
            <select value={selectedKabupaten} onChange={(e) => setSelectedKabupaten(e.target.value)} disabled={isKabUser || isKecUser} className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-75">
              {isSuperUser && <option value="ALL">Semua Kabupaten</option>}
              {kabupatenOptions.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
            <select value={selectedKecamatan} onChange={(e) => setSelectedKecamatan(e.target.value)} disabled={isKecUser} className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-75">
              {!isKecUser && <option value="ALL">Semua Kecamatan</option>}
              {kecamatanOptions.map((kec) => <option key={kec} value={kec}>Kec. {kec}</option>)}
            </select>
            <button type="button" onClick={handleExportCsv} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold shadow-sm"><Download className="w-3.5 h-3.5" /> Ekspor CSV</button>
            <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold shadow-sm"><Printer className="w-3.5 h-3.5" /> Cetak Laporan PDF</button>
          </div>
        </div>

        {earlyWarnings.length > 0 && (
          <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-900 font-extrabold text-sm">
                <AlertTriangle className="w-4 h-4 text-amber-600" /> Peringatan Dini &amp; Prioritas Pembinaan Wilayah ({earlyWarnings.length} Catatan)
              </div>
              <span className="text-[11px] font-bold text-amber-700">Rekomendasi Tindak Lanjut Camat / Dinas PMD / Diskominfo</span>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {earlyWarnings.slice(0, 6).map((w) => (
                <div key={w.id} className="bg-white p-3.5 rounded-xl border border-amber-200/80 shadow-xs space-y-1">
                  <div className="flex items-center justify-between text-xs"><span className="font-extrabold text-slate-900">{w.desa}</span><span className="text-[10px] font-bold text-slate-400">Kec. {w.kecamatan}</span></div>
                  <div className={`text-[11px] font-bold ${w.level === 'high' ? 'text-rose-600' : w.level === 'medium' ? 'text-amber-700' : 'text-blue-700'}`}>{w.label}</div>
                  <div className="text-[11px] text-slate-500">{w.saran}</div>
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm"><div className="flex items-center justify-between text-xs font-bold text-slate-500"><span>Desa Terintegrasi</span><Building2 className="w-4 h-4 text-blue-700" /></div><div className="mt-2 text-2xl font-extrabold text-slate-900">{summary.jumlahDesa} Desa</div><div className="mt-1 text-[11px] text-blue-700 font-semibold">{summary.desaAktif} Aktif (Live) • {summary.desaDemo} Demo</div></div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm"><div className="flex items-center justify-between text-xs font-bold text-slate-500"><span>Indeks Kematangan Digital</span><Sparkles className="w-4 h-4 text-amber-500" /></div><div className="mt-2 text-2xl font-extrabold text-slate-900">{summary.avgMaturity}%</div><div className="mt-1 text-[11px] text-slate-500">Rata-rata kelengkapan tata kelola</div></div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm"><div className="flex items-center justify-between text-xs font-bold text-slate-500"><span>Layanan SUKET Terbit</span><FileCheck2 className="w-4 h-4 text-blue-700" /></div><div className="mt-2 text-2xl font-extrabold text-slate-900">{summary.totalSuket.toLocaleString('id-ID')}</div><div className="mt-1 text-[11px] text-slate-500">{summary.totalSuketSelesai.toLocaleString('id-ID')} selesai • {summary.totalSuketProses.toLocaleString('id-ID')} proses</div></div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm"><div className="flex items-center justify-between text-xs font-bold text-slate-500"><span>Serapan APBDes &amp; Populasi</span><BarChart3 className="w-4 h-4 text-blue-700" /></div><div className="mt-2 text-2xl font-extrabold text-slate-900">{summary.avgApbdes}%</div><div className="mt-1 text-[11px] text-slate-500">{summary.totalPenduduk.toLocaleString('id-ID')} jiwa tercatat</div></div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-base font-extrabold text-slate-900">Rekapitulasi Kinerja &amp; Kematangan Digital</h2>
              <div className="inline-flex p-1 rounded-xl bg-slate-100 text-xs font-bold no-print">
                <button type="button" onClick={() => setTableTab('desa')} className={`px-3 py-1 rounded-lg ${tableTab === 'desa' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'}`}>Tampilan Per Desa ({filteredDesa.length})</button>
                <button type="button" onClick={() => setTableTab('kecamatan')} className={`px-3 py-1 rounded-lg flex items-center gap-1 ${tableTab === 'kecamatan' ? 'bg-white text-blue-700 shadow-xs' : 'text-slate-600'}`}><Layers className="w-3.5 h-3.5" /> Rekap Per Kecamatan ({kecamatanSummaryList.length})</button>
              </div>
            </div>
            <div className="relative w-full sm:w-64 no-print"><Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" /><input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Cari desa atau kecamatan..." className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl" /></div>
          </div>
          {tableTab === 'kecamatan' ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200/80"><tr><th className="px-5 py-3.5">Kecamatan &amp; Kabupaten</th><th className="px-4 py-3.5">Cakupan Desa</th><th className="px-4 py-3.5">Total Populasi</th><th className="px-4 py-3.5">SUKET Terbit</th><th className="px-4 py-3.5">Serapan APBDes</th><th className="px-5 py-3.5 text-right">Rata-rata Kematangan</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {kecamatanSummaryList.map((k) => (
                    <tr key={`${k.kabupaten}-${k.kecamatan}`} className="hover:bg-slate-50/80">
                      <td className="px-5 py-3.5"><div className="font-extrabold text-slate-900">Kecamatan {k.kecamatan}</div><div className="text-[11px] text-slate-500">{k.kabupaten}</div></td>
                      <td className="px-4 py-3.5 font-semibold text-slate-700">{k.jumlahDesa} Desa ({k.desaAktif} Live)</td>
                      <td className="px-4 py-3.5 font-semibold text-slate-700">{k.pendudukTotal.toLocaleString('id-ID')} jiwa</td>
                      <td className="px-4 py-3.5 font-semibold text-slate-700">{k.suketTotal.toLocaleString('id-ID')} dok</td>
                      <td className="px-4 py-3.5 font-semibold text-emerald-700">{k.apbdesPersen}% ({formatRupiahRingkas(k.realisasiTotal)})</td>
                      <td className="px-5 py-3.5 text-right"><span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 font-extrabold text-[11px]">{k.avgSkor}%</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200/80"><tr><th className="px-5 py-3.5">Desa &amp; Wilayah</th><th className="px-4 py-3.5">Domain Resmi</th><th className="px-4 py-3.5">Penduduk</th><th className="px-4 py-3.5">Layanan SUKET</th><th className="px-4 py-3.5">APBDes</th><th className="px-4 py-3.5">Skor Kematangan</th><th className="px-5 py-3.5 text-right no-print">Aksi</th></tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (<tr><td colSpan={7} className="px-5 py-8 text-center text-slate-500">Memuat data agregasi wilayah...</td></tr>) : filteredDesa.length === 0 ? (<tr><td colSpan={7} className="px-5 py-8 text-center text-slate-500">Tidak ada desa yang sesuai dengan filter wilayah.</td></tr>) : (
                    filteredDesa.map((desa) => (
                      <tr key={desa.app_id} className="hover:bg-slate-50/80">
                        <td className="px-5 py-3.5"><div className="font-extrabold text-slate-900 flex items-center gap-2"><span>{desa.nama_desa}</span><span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${desa.status_aktif ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600 border border-slate-200'}`}>{desa.status_aktif ? 'Aktif (Live)' : 'Non-Aktif (Demo)'}</span></div><div className="text-[11px] text-slate-500 flex items-center gap-1"><MapPin className="w-3 h-3 text-blue-600" /> Kec. {desa.kecamatan} • {desa.kabupaten}</div></td>
                        <td className="px-4 py-3.5 font-mono text-[11px] text-blue-700 font-semibold">{desa.domain_resmi}</td>
                        <td className="px-4 py-3.5 font-semibold text-slate-700">{desa.penduduk_total.toLocaleString('id-ID')}</td>
                        <td className="px-4 py-3.5 font-semibold text-slate-700">{desa.suket_terbit} dok</td>
                        <td className="px-4 py-3.5 font-semibold text-slate-700">{desa.apbdes_persen}%</td>
                        <td className="px-4 py-3.5"><div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 font-extrabold text-[11px]"><CheckCircle2 className="w-3.5 h-3.5 text-blue-600" /> {desa.skor_kematangan}%</div></td>
                        <td className="px-5 py-3.5 text-right no-print">
                          <div className="inline-flex items-center gap-1.5">
                            <button type="button" onClick={() => setDetailDesa(desa)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-[11px] transition-colors"><Eye className="w-3 h-3" /> Detail</button>
                            <a href={`/?app_id=${desa.app_id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-700 hover:text-white text-slate-700 font-bold text-[11px] transition-colors">Tinjau <ExternalLink className="w-3 h-3" /></a>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div><h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2"><Users className="w-4 h-4 text-blue-700" /> Konsolidasi Demografi &amp; Kependudukan</h2><p className="text-xs text-slate-500 mt-0.5">Agregasi basis data kependudukan aktual lintas desa pada wilayah terpilih.</p></div>
              <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-extrabold">{summary.totalPenduduk.toLocaleString('id-ID')} Jiwa</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70"><div className="text-[11px] font-bold text-slate-500">Kepala Keluarga</div><div className="mt-1 text-lg font-extrabold text-slate-900">{summary.totalKK.toLocaleString('id-ID')}</div><div className="text-[10px] text-slate-400">KK unik terdata</div></div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70"><div className="text-[11px] font-bold text-slate-500">Wajib KTP (17+)</div><div className="mt-1 text-lg font-extrabold text-slate-900">{summary.totalWajibKtp.toLocaleString('id-ID')}</div><div className="text-[10px] text-slate-400">Penduduk dewasa</div></div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70"><div className="text-[11px] font-bold text-slate-500">Rasio Gender</div><div className="mt-1 text-sm font-extrabold text-slate-900">{lakiPersen}% L / {perempuanPersen}% P</div><div className="text-[10px] text-slate-400">Komposisi gender</div></div>
            </div>
            <div className="grid grid-cols-3 gap-2.5 pt-1">
              <div className="p-2.5 rounded-xl bg-sky-50/70 border border-sky-200/70 text-center"><div className="text-[10px] font-bold text-sky-700 uppercase">Usia Anak (&lt;15)</div><div className="text-sm font-extrabold text-slate-900 mt-0.5">{summary.usiaAnak.toLocaleString('id-ID')}</div></div>
              <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70 text-center"><div className="text-[10px] font-bold text-emerald-700 uppercase">Produktif (15-59)</div><div className="text-sm font-extrabold text-slate-900 mt-0.5">{summary.usiaProduktif.toLocaleString('id-ID')}</div></div>
              <div className="p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/70 text-center"><div className="text-[10px] font-bold text-amber-700 uppercase">Lansia (60+)</div><div className="text-sm font-extrabold text-slate-900 mt-0.5">{summary.usiaLansia.toLocaleString('id-ID')}</div></div>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-bold"><span className="text-blue-700">Laki-laki: {summary.totalLaki.toLocaleString('id-ID')} ({lakiPersen}%)</span><span className="text-rose-600">Perempuan: {summary.totalPerempuan.toLocaleString('id-ID')} ({perempuanPersen}%)</span></div>
              <div className="w-full h-2.5 rounded-full bg-rose-100 overflow-hidden flex"><div className="bg-blue-600 h-full" style={{ width: `${lakiPersen}%` }} /><div className="bg-rose-500 h-full" style={{ width: `${perempuanPersen}%` }} /></div>
            </div>
            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Sebaran Populasi Terdata Per Desa</div>
              {filteredDesa.map((d) => {
                const pct = Math.round(((d.penduduk_total || 0) / maxPopulasiDesa) * 100);
                return (
                  <div key={d.app_id} className="space-y-1">
                    <div className="flex justify-between text-xs"><span className="font-bold text-slate-700">{d.nama_desa}</span><span className="font-semibold text-slate-600">{(d.penduduk_total || 0).toLocaleString('id-ID')} jiwa</span></div>
                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden"><div className="bg-blue-700 h-full rounded-full" style={{ width: `${Math.max(pct, d.penduduk_total > 0 ? 4 : 0)}%` }} /></div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div><h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2"><Wallet className="w-4 h-4 text-emerald-600" /> Transparansi APBDes &amp; Realisasi Pembangunan</h2><p className="text-xs text-slate-500 mt-0.5">Rekapitulasi pagu anggaran, realisasi belanja, dan progres fisik desa.</p></div>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-extrabold">Serapan {summary.avgApbdes}%</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70"><div className="text-[11px] font-bold text-slate-500">Total Pagu APBDes</div><div className="mt-1 text-base font-extrabold text-slate-900">{formatRupiahRingkas(summary.totalAnggaran)}</div><div className="text-[10px] text-slate-400">Akumulasi anggaran</div></div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70"><div className="text-[11px] font-bold text-slate-500">Total Realisasi</div><div className="mt-1 text-base font-extrabold text-emerald-700">{formatRupiahRingkas(summary.totalRealisasi)}</div><div className="text-[10px] text-slate-400">Terserap &amp; publik</div></div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70"><div className="text-[11px] font-bold text-slate-500">Proyek Fisik</div><div className="mt-1 text-base font-extrabold text-slate-900">{summary.totalPembangunan} Paket ({summary.avgPembangunanProgres}%)</div><div className="text-[10px] text-slate-400">Rata-rata progres fisik</div></div>
            </div>
            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">Capaian Realisasi APBDes Per Desa</div>
              {filteredDesa.map((d) => (
                <div key={d.app_id} className="p-3 rounded-xl bg-slate-50/80 border border-slate-200/60 space-y-1.5">
                  <div className="flex items-center justify-between text-xs"><span className="font-extrabold text-slate-800">{d.nama_desa}</span><span className="font-bold text-emerald-700">{formatRupiahRingkas(d.apbdes_realisasi)} / {formatRupiahRingkas(d.apbdes_anggaran)} ({d.apbdes_persen}%)</span></div>
                  <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden"><div className="bg-emerald-600 h-full rounded-full" style={{ width: `${d.apbdes_persen}%` }} /></div>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-4">
            <div><h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2"><Briefcase className="w-4 h-4 text-indigo-600" /> Mata Pencaharian Utama</h2><p className="text-xs text-slate-500 mt-0.5">5 profesi dominan warga lintas desa.</p></div>
            {summary.topPekerjaan.length === 0 ? (<div className="p-5 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">Data profesi warga belum tersedia.</div>) : (
              <div className="space-y-2.5">
                {summary.topPekerjaan.map(([job, count], idx) => (
                  <div key={job} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50 border border-slate-200/60">
                    <span className="font-bold text-slate-800 truncate pr-2">{idx + 1}. {job}</span>
                    <span className="font-extrabold text-indigo-700 shrink-0">{count.toLocaleString('id-ID')} jiwa</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div><h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2"><UserCheck className="w-4 h-4 text-blue-700" /> Layanan Surat (SUKET)</h2><p className="text-xs text-slate-500 mt-0.5">Jenis surat terbanyak diterbitkan.</p></div>
              <span className="px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-extrabold">{summary.totalSuket} Dok</span>
            </div>
            {summary.topJenisSurat.length === 0 ? (<div className="p-5 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">Belum ada rincian kategori surat.</div>) : (
              <div className="space-y-2.5">
                {summary.topJenisSurat.map(([jenis, count], idx) => {
                  const pct = Math.round((count / (summary.totalSuket || 1)) * 100);
                  return (
                    <div key={jenis} className="space-y-1">
                      <div className="flex items-center justify-between text-xs"><span className="font-bold text-slate-800 truncate pr-2">{idx + 1}. {jenis}</span><span className="font-semibold text-slate-600 shrink-0">{count} ({pct}%)</span></div>
                      <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden"><div className="bg-blue-600 h-full rounded-full" style={{ width: `${pct}%` }} /></div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-4">
            <div><h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-amber-600" /> Aspirasi &amp; Ekonomi Desa</h2><p className="text-xs text-slate-500 mt-0.5">Aduan warga, UMKM &amp; publikasi.</p></div>
            <div className="space-y-3">
              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80 space-y-2">
                <div className="flex items-center justify-between"><div className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5"><MessageSquare className="w-4 h-4 text-amber-700" /> Aspirasi Warga ({summary.totalAspirasi})</div></div>
                <div className="grid grid-cols-3 gap-1.5 text-center text-[11px]">
                  <div className="bg-white/80 rounded-lg py-1.5 border border-amber-200/60"><div className="font-extrabold text-slate-800">{summary.totalAspirasiMenunggu}</div><div className="text-[9px] text-slate-500">Baru</div></div>
                  <div className="bg-white/80 rounded-lg py-1.5 border border-amber-200/60"><div className="font-extrabold text-blue-700">{summary.totalAspirasiProses}</div><div className="text-[9px] text-slate-500">Diproses</div></div>
                  <div className="bg-white/80 rounded-lg py-1.5 border border-amber-200/60"><div className="font-extrabold text-emerald-700">{summary.totalAspirasiSelesai}</div><div className="text-[9px] text-slate-500">Selesai</div></div>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200/70 flex items-center justify-between">
                <div className="flex items-center gap-2.5"><Store className="w-4 h-4 text-blue-700" /><span className="text-xs font-extrabold text-slate-900">Katalog UMKM Desa</span></div>
                <span className="text-sm font-extrabold text-blue-800">{summary.totalUmkm} Unit</span>
              </div>
              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2"><HeartHandshake className="w-4 h-4 text-emerald-700" /><span className="text-xs font-extrabold text-slate-900">Penerima Bantuan Sosial</span></div>
                  <span className="text-sm font-extrabold text-emerald-800">{summary.totalBansos.toLocaleString('id-ID')} KPM</span>
                </div>
                {summary.topBansos.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {summary.topBansos.map(([prog, cnt]) => (
                      <span key={prog} className="px-2 py-0.5 rounded-md bg-white border border-emerald-200/70 text-[10px] font-bold text-emerald-800">
                        {prog}: {cnt} KPM
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2"><Landmark className="w-4 h-4 text-indigo-700" /> Inventarisasi Aset &amp; Tanah Kas Desa</h2>
                <p className="text-xs text-slate-500 mt-0.5">Rekapitulasi kekayaan milik desa, kondisi fisik, dan estimasi nilai perolehan.</p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-[11px] font-extrabold">{summary.totalAset.toLocaleString('id-ID')} Unit</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70"><div className="text-[11px] font-bold text-slate-500">Total Aset Tercatat</div><div className="mt-1 text-lg font-extrabold text-slate-900">{summary.totalAset.toLocaleString('id-ID')}</div><div className="text-[10px] text-slate-400">Item inventaris desa</div></div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70"><div className="text-[11px] font-bold text-slate-500">Kondisi Baik</div><div className="mt-1 text-lg font-extrabold text-emerald-700">{summary.totalAset > 0 ? Math.round((summary.totalAsetBaik / summary.totalAset) * 100) : 100}%</div><div className="text-[10px] text-slate-400">{summary.totalAsetBaik.toLocaleString('id-ID')} unit siap guna</div></div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70"><div className="text-[11px] font-bold text-slate-500">Nilai Perolehan</div><div className="mt-1 text-base font-extrabold text-indigo-700">{formatRupiahRingkas(summary.totalAsetNilai)}</div><div className="text-[10px] text-slate-400">Akumulasi aset desa</div></div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2"><ClipboardList className="w-4 h-4 text-blue-700" /> Perencanaan &amp; Usulan Pembangunan (Musdus)</h2>
                <p className="text-xs text-slate-500 mt-0.5">Rekapitulasi aspirasi program pembangunan desa menuju RKPDes &amp; Musrenbang.</p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-[11px] font-extrabold">{summary.totalUsulan.toLocaleString('id-ID')} Usulan</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70"><div className="text-[11px] font-bold text-slate-500">Total Usulan</div><div className="mt-1 text-lg font-extrabold text-slate-900">{summary.totalUsulan.toLocaleString('id-ID')}</div><div className="text-[10px] text-slate-400">Hasil Musdus / warga</div></div>
              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/70"><div className="text-[11px] font-bold text-emerald-700">Masuk RKPDes</div><div className="mt-1 text-lg font-extrabold text-emerald-800">{summary.totalUsulanDisetujui.toLocaleString('id-ID')}</div><div className="text-[10px] text-emerald-600">Disetujui / prioritas</div></div>
              <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/70"><div className="text-[11px] font-bold text-amber-700">Dalam Verifikasi</div><div className="mt-1 text-lg font-extrabold text-amber-800">{summary.totalUsulanProses.toLocaleString('id-ID')}</div><div className="text-[10px] text-amber-600">Proses kajian TPK</div></div>
            </div>
          </div>
        </div>

        <div className="grid lg:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2"><UserCog className="w-4 h-4 text-slate-800" /> Kelembagaan &amp; Aparatur Pemerintahan Desa</h2>
                <p className="text-xs text-slate-500 mt-0.5">Rekapitulasi perangkat desa aktif serta struktur satuan lingkungan RW &amp; RT.</p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-[11px] font-extrabold">{summary.totalPerangkat} Aparatur</span>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70"><div className="text-[11px] font-bold text-slate-500">Perangkat Desa</div><div className="mt-1 text-lg font-extrabold text-slate-900">{summary.totalPerangkat.toLocaleString('id-ID')}</div><div className="text-[10px] text-slate-400">Aparatur terdata</div></div>
              <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/70"><div className="text-[11px] font-bold text-blue-700">Rukun Warga (RW)</div><div className="mt-1 text-lg font-extrabold text-blue-900">{summary.totalRW.toLocaleString('id-ID')}</div><div className="text-[10px] text-blue-600">Wilayah RW aktif</div></div>
              <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-200/70"><div className="text-[11px] font-bold text-indigo-700">Rukun Tetangga (RT)</div><div className="mt-1 text-lg font-extrabold text-indigo-900">{summary.totalRT.toLocaleString('id-ID')}</div><div className="text-[10px] text-indigo-600">Wilayah RT aktif</div></div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2"><Siren className="w-4 h-4 text-rose-600" /> Direktori Siaga &amp; Layanan Darurat Wilayah</h2>
                <p className="text-xs text-slate-500 mt-0.5">Kontak cepat ambulans desa, keamanan, kebencanaan, dan posko siaga lintas desa.</p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 text-[11px] font-extrabold">{filteredDarurat.length} Posko</span>
            </div>
            {filteredDarurat.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-200 text-center text-xs text-slate-500">Belum ada nomor layanan darurat yang didaftarkan desa pada wilayah ini.</div>
            ) : (
              <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                {filteredDarurat.slice(0, 8).map((item) => {
                  const cleanTel = item.telepon.replace(/[^0-9+]/g, '');
                  return (
                    <div key={item.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="font-extrabold text-slate-900 truncate">{item.layanan} <span className="text-[10px] font-semibold text-slate-500">({item.nama_desa})</span></div>
                        <div className="text-[11px] text-slate-500 truncate">{item.petugas} • {item.kategori}</div>
                      </div>
                      <a href={`tel:${cleanTel}`} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] shrink-0">
                        <Phone className="w-3 h-3" /> {item.telepon}
                      </a>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="hidden print-only pt-8">
          <div className="flex justify-end">
            <div className="w-72 text-center text-xs space-y-16">
              <div>
                <div>{selectedKabupaten !== 'ALL' ? selectedKabupaten : 'Kabupaten Bandung Barat'}, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
                <div className="font-bold mt-1">{viewLevel === 'KAB' ? 'Kepala Dinas PMD / Pimpinan Daerah,' : `Camat ${selectedKecamatan !== 'ALL' ? selectedKecamatan : 'Wilayah'},`}</div>
              </div>
              <div>
                <div className="font-bold underline">( ...................................................... )</div>
                <div className="text-[11px] text-slate-500">NIP. ..............................................</div>
              </div>
            </div>
          </div>
        </div>
      </main>
      {detailDesa && activeDetailObj && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 no-print">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full max-h-[85vh] overflow-hidden flex flex-col">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <div className="text-xs font-bold text-blue-700 uppercase">Evaluasi Rincian Desa • Kode {detailDesa.app_id}</div>
                <h3 className="text-lg font-extrabold text-slate-900">{detailDesa.nama_desa} (Kec. {detailDesa.kecamatan})</h3>
              </div>
              <button type="button" onClick={() => setDetailDesa(null)} className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-900"><X className="w-4 h-4" /></button>
            </div>
            <div className="p-5 overflow-y-auto space-y-5 text-xs">
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-200/70"><div className="text-slate-500 font-bold">Populasi / KK</div><div className="text-sm font-extrabold text-slate-900 mt-0.5">{detailDesa.penduduk_total.toLocaleString('id-ID')} jiwa / {detailDesa.jumlah_kk.toLocaleString('id-ID')} KK</div></div>
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200/70"><div className="text-slate-500 font-bold">Realisasi APBDes</div><div className="text-sm font-extrabold text-emerald-700 mt-0.5">{detailDesa.apbdes_persen}% ({formatRupiahRingkas(detailDesa.apbdes_realisasi)})</div></div>
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/70"><div className="text-slate-500 font-bold">Proyek Fisik</div><div className="text-sm font-extrabold text-amber-800 mt-0.5">{detailDesa.pembangunan_total} Paket ({detailDesa.pembangunan_progres}%)</div></div>
              </div>
              <div className="space-y-2">
                <div className="font-extrabold text-slate-900 uppercase tracking-wider text-[11px]">Daftar Realisasi Pembangunan ({activeDetailObj.proyek.length})</div>
                {activeDetailObj.proyek.length === 0 ? (<div className="p-3 rounded-xl bg-slate-50 text-slate-500">Belum ada data proyek pembangunan tercatat.</div>) : (
                  activeDetailObj.proyek.slice(0, 5).map((p, i) => (
                    <div key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2">
                      <div><div className="font-bold text-slate-800">{p.nama}</div><div className="text-[11px] text-slate-500">Lokasi: {p.lokasi} • Anggaran: {formatRupiahRingkas(p.anggaran)}</div></div>
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-extrabold shrink-0">{p.progres}%</span>
                    </div>
                  ))
                )}
              </div>
              <div className="space-y-2">
                <div className="font-extrabold text-slate-900 uppercase tracking-wider text-[11px]">Aspirasi Warga Terbaru ({activeDetailObj.aspirasi.length})</div>
                {activeDetailObj.aspirasi.length === 0 ? (<div className="p-3 rounded-xl bg-slate-50 text-slate-500">Belum ada aspirasi warga tercatat.</div>) : (
                  activeDetailObj.aspirasi.slice(0, 5).map((a, i) => (
                    <div key={i} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-between gap-2">
                      <div><div className="font-bold text-slate-800">{a.judul}</div><div className="text-[11px] text-slate-500">Pengirim: {a.pengirim}</div></div>
                      <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 font-bold text-[10px] shrink-0">{a.status}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button type="button" onClick={() => setDetailDesa(null)} className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700">Tutup</button>
              <a href={`/?app_id=${detailDesa.app_id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-bold">Buka Portal Desa <ExternalLink className="w-3.5 h-3.5" /></a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
