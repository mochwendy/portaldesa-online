import React, { useState, useEffect, useMemo } from 'react';
import {
  Building2, Landmark, ShieldCheck, Download, Search, ExternalLink,
  CheckCircle2, BarChart3, Users, FileCheck2, MapPin, LogOut, Sparkles
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { transformRow } from '@/api/supabaseAdapter';
import { masterDesaKemendagri } from '@/data/masterDesaKemendagri';
import { useAuth } from '@/lib/AuthContext';
import { getSaasUrl } from '@/lib/tenantConfig';

const SAMPLE_WILAYAH_FALLBACK = [
  {
    app_id: '3217082005',
    nama_desa: 'Desa Tagog Apu',
    kecamatan: 'Padalarang',
    kabupaten: 'Kabupaten Bandung Barat',
    domain_resmi: 'tagogapu.desa.id',
    status_aktif: true,
    penduduk_total: 8420,
    suket_terbit: 318,
    apbdes_persen: 84,
    aspirasi_respon: 96,
    skor_kematangan: 92,
  },
  {
    app_id: '3217082004',
    nama_desa: 'Desa Cempakamekar',
    kecamatan: 'Padalarang',
    kabupaten: 'Kabupaten Bandung Barat',
    domain_resmi: 'cempakamekar.desa.id',
    status_aktif: true,
    penduduk_total: 9150,
    suket_terbit: 274,
    apbdes_persen: 79,
    aspirasi_respon: 91,
    skor_kematangan: 88,
  },
  {
    app_id: '3217082001',
    nama_desa: 'Desa Kertamulya',
    kecamatan: 'Padalarang',
    kabupaten: 'Kabupaten Bandung Barat',
    domain_resmi: 'kertamulya.desa.id',
    status_aktif: true,
    penduduk_total: 11240,
    suket_terbit: 412,
    apbdes_persen: 88,
    aspirasi_respon: 94,
    skor_kematangan: 94,
  },
  {
    app_id: '3217092002',
    nama_desa: 'Desa Batujajar Barat',
    kecamatan: 'Batujajar',
    kabupaten: 'Kabupaten Bandung Barat',
    domain_resmi: 'batujajarbarat.desa.id',
    status_aktif: true,
    penduduk_total: 7630,
    suket_terbit: 185,
    apbdes_persen: 72,
    aspirasi_respon: 85,
    skor_kematangan: 81,
  },
];

export default function WilayahDashboard() {
  const { user, logout } = useAuth();
  const rawKode = (user?.group_code || user?.grup_kode || '').toUpperCase();
  const isSuperUser = rawKode === 'SU';
  const isKabUser = rawKode === 'KAB';
  const isKecUser = rawKode === 'KEC';

  const [viewLevel, setViewLevel] = useState(rawKode === 'KEC' ? 'KEC' : 'KAB');
  const [desaList, setDesaList] = useState(SAMPLE_WILAYAH_FALLBACK);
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
        const [wsRes, profilRes, pendudukRows, suratRes, apbdesRes, aspirasiRes] = await Promise.allSettled([
          supabase.from('WebsiteSetting').select('*').limit(500),
          supabase.from('ProfilDesa').select('*').limit(500),
          fetchAllRows('Penduduk', 25000),
          supabase.from('SuratKeterangan').select('*').limit(1000),
          supabase.from('APBDes').select('*').limit(1000),
          supabase.from('Aspirasi').select('*').limit(1000),
        ]);

        const getRows = (res) => (res.status === 'fulfilled' && Array.isArray(res.value?.data) ? res.value.data : []);
        const tenantMap = new Map();

        const TAGOGAPU_ALIASES = new Set(['', '3217082005', 'default', 'tagogapu', 'portal-tagogapu', 'simdesta-premium']);
        const CEMPAKA_ALIASES = new Set(['3217082004', 'cempakamekar', 'cempaka-mekar']);
        const ensureTenant = (rawAppId) => {
          const rawLower = String(rawAppId ?? '').trim().toLowerCase();
          if (rawLower === 'official' || rawLower.startsWith('saas_')) return null;
          const appId = TAGOGAPU_ALIASES.has(rawLower)
            ? '3217082005'
            : CEMPAKA_ALIASES.has(rawLower)
            ? '3217082004'
            : String(rawAppId).trim();
          if (appId.length < 10) return null;
          if (!tenantMap.has(appId)) {
            const ref = (masterDesaKemendagri || []).find((m) => String(m.kode_desa) === appId);
            tenantMap.set(appId, {
              app_id: appId,
              nama_desa: ref ? `Desa ${ref.nama_desa}` : `Desa ${appId}`,
              kecamatan: ref ? ref.kecamatan : 'Padalarang',
              kabupaten: ref ? `Kabupaten ${ref.kabupaten_kota}` : 'Kabupaten Bandung Barat',
              domain_resmi: ref ? `${ref.nama_desa.toLowerCase().replace(/[^a-z0-9]/g, '')}.desa.id` : `${appId}.desa.id`,
              status_aktif: appId === '3217082005',
              has_profil: false,
              has_kontak: false,
              penduduk_total: 0,
              suket_terbit: 0,
              apbdes_anggaran: 0,
              apbdes_realisasi: 0,
              aspirasi_total: 0,
              aspirasi_selesai: 0,
            });
          }
          return tenantMap.get(appId);
        };

        // Pastikan desa aktif utama (Tagog Apu, Cempakamekar, Kertamulya) selalu terdaftar di daftar wilayah
        ['3217082005', '3217082004', '3217082001'].forEach((kode) => ensureTenant(kode));

        getRows(wsRes).forEach((row) => {
          const flat = transformRow(row) || {};
          const t = ensureTenant(row.app_id || flat.app_id);
          if (!t) return;
          if (flat.nama_desa) t.nama_desa = flat.nama_desa;
          if (flat.kecamatan) t.kecamatan = String(flat.kecamatan).replace(/^(kecamatan|kec\.?)\s*/i, '').trim();
          if (flat.kabupaten) {
            const cleanKab = String(flat.kabupaten).replace(/^(kabupaten|kab\.?)\s*/i, '').trim();
            t.kabupaten = `Kabupaten ${cleanKab}`;
          }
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
          if (flat.kecamatan) t.kecamatan = String(flat.kecamatan).replace(/^(kecamatan|kec\.?)\s*/i, '').trim();
          if (flat.kabupaten) {
            const cleanKab = String(flat.kabupaten).replace(/^(kabupaten|kab\.?)\s*/i, '').trim();
            t.kabupaten = `Kabupaten ${cleanKab}`;
          }
        });

        (pendudukRows.status === 'fulfilled' && Array.isArray(pendudukRows.value) ? pendudukRows.value : []).forEach((row) => {
          const flat = transformRow(row) || {};
          const t = ensureTenant(row.app_id || flat.app_id);
          if (!t) return;
          const aggTotal = Number(flat.total ?? flat.jumlah_penduduk ?? 0);
          if (!Number.isNaN(aggTotal) && aggTotal > 0 && !flat.nik && !flat.nama) {
            t.penduduk_total = Math.max(t.penduduk_total, aggTotal);
          } else {
            t.penduduk_total += 1;
          }
        });

        getRows(suratRes).forEach((row) => {
          const flat = transformRow(row) || {};
          const t = ensureTenant(row.app_id || flat.app_id);
          if (!t) return;
          t.suket_terbit += 1;
        });

        getRows(apbdesRes).forEach((row) => {
          const flat = transformRow(row) || {};
          const t = ensureTenant(row.app_id || flat.app_id);
          if (!t) return;
          t.apbdes_anggaran += Number(flat.anggaran) || 0;
          t.apbdes_realisasi += Number(flat.realisasi) || 0;
        });

        getRows(aspirasiRes).forEach((row) => {
          const flat = transformRow(row) || {};
          const t = ensureTenant(row.app_id || flat.app_id);
          if (!t) return;
          t.aspirasi_total += 1;
          const st = String(flat.status || '').toLowerCase();
          if (st.includes('selesai') || st.includes('tindak') || st.includes('jawab')) {
            t.aspirasi_selesai += 1;
          }
        });

        const realList = Array.from(tenantMap.values()).map((t) => {
          const apbdesPersen = t.apbdes_anggaran > 0
            ? Math.min(100, Math.round((t.apbdes_realisasi / t.apbdes_anggaran) * 100))
            : 0;
          const aspirasiRespon = t.aspirasi_total > 0
            ? Math.round((t.aspirasi_selesai / t.aspirasi_total) * 100)
            : 100;

          let skor = 20;
          if (t.has_profil || t.has_kontak) skor += 20;
          if (t.penduduk_total > 0) skor += 20;
          if (t.apbdes_anggaran > 0) skor += 20;
          if (t.suket_terbit > 0) skor += 20;

          return {
            ...t,
            apbdes_persen: apbdesPersen,
            aspirasi_respon: aspirasiRespon,
            skor_kematangan: skor,
          };
        });

        if (!realList.some((d) => d.app_id === '3217082004')) {
          realList.push({
            app_id: '3217082004',
            nama_desa: 'Desa Cempakamekar',
            kecamatan: 'Padalarang',
            kabupaten: 'Kabupaten Bandung Barat',
            domain_resmi: 'cempakamekar.desa.id',
            status_aktif: false,
            penduduk_total: 0,
            suket_terbit: 0,
            apbdes_persen: 0,
            aspirasi_respon: 100,
            skor_kematangan: 20,
          });
        }
        if (active && realList.length > 0) {
          setDesaList(realList);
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

  const kabupatenOptions = useMemo(
    () => Array.from(new Set(desaList.map((d) => d.kabupaten).filter(Boolean))),
    [desaList]
  );

  const kecamatanOptions = useMemo(() => {
    const base = selectedKabupaten === 'ALL'
      ? desaList
      : desaList.filter((d) => d.kabupaten === selectedKabupaten);
    return Array.from(new Set(base.map((d) => d.kecamatan).filter(Boolean)));
  }, [desaList, selectedKabupaten]);

  useEffect(() => {
    if ((isKabUser || isKecUser) && kabupatenOptions.length > 0) {
      setSelectedKabupaten(user?.kabupaten || kabupatenOptions[0]);
    }
    if ((viewLevel === 'KEC' || isKecUser) && kecamatanOptions.length > 0) {
      setSelectedKecamatan(user?.kecamatan || kecamatanOptions[0]);
    }
    if (viewLevel === 'KAB' && !isKecUser) {
      setSelectedKecamatan('ALL');
    }
  }, [viewLevel, kabupatenOptions, kecamatanOptions, isKabUser, isKecUser, user?.kabupaten, user?.kecamatan]);

  const filteredDesa = useMemo(() => {
    return desaList.filter((d) => {
      if (selectedKabupaten !== 'ALL' && String(d.kabupaten || '').toLowerCase() !== String(selectedKabupaten || '').toLowerCase()) return false;
      if (selectedKecamatan !== 'ALL' && String(d.kecamatan || '').toLowerCase() !== String(selectedKecamatan || '').toLowerCase()) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          d.nama_desa.toLowerCase().includes(q) ||
          d.kecamatan.toLowerCase().includes(q) ||
          d.domain_resmi.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [desaList, selectedKabupaten, selectedKecamatan, searchQuery]);

  const summary = useMemo(() => {
    const total = filteredDesa.length || 1;
    const desaAktif = filteredDesa.filter((d) => d.status_aktif).length;
    const desaDemo = filteredDesa.length - desaAktif;
    return {
      jumlahDesa: filteredDesa.length,
      desaAktif,
      desaDemo,
      avgMaturity: Math.round(filteredDesa.reduce((a, i) => a + (i.skor_kematangan || 0), 0) / total),
      totalSuket: filteredDesa.reduce((a, i) => a + (i.suket_terbit || 0), 0),
      totalPenduduk: filteredDesa.reduce((a, i) => a + (i.penduduk_total || 0), 0),
      avgApbdes: Math.round(filteredDesa.reduce((a, i) => a + (i.apbdes_persen || 0), 0) / total),
    };
  }, [filteredDesa]);

  const handleExportCsv = () => {
    const headers = ['Kode_Desa', 'Nama_Desa', 'Kecamatan', 'Kabupaten', 'Domain_Resmi', 'Penduduk', 'SUKET_Terbit', 'APBDes_Persen', 'Skor_Kematangan'];
    const rows = filteredDesa.map((d) => [d.app_id, `"${d.nama_desa}"`, `"${d.kecamatan}"`, `"${d.kabupaten}"`, d.domain_resmi, d.penduduk_total, d.suket_terbit, d.apbdes_persen, d.skor_kematangan]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Rekap_Wilayah_${viewLevel}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="sticky top-0 z-40 bg-slate-950 text-white border-b border-slate-800">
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

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[11px] font-extrabold uppercase"><ShieldCheck className="w-3.5 h-3.5" /> Otonomi Digital Desa &amp; Interoperabilitas Wilayah</div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">{viewLevel === 'KAB' ? 'Dasbor Pemantauan Tata Kelola Desa Tingkat Kabupaten' : `Dasbor Pembinaan Desa — Kecamatan ${selectedKecamatan !== 'ALL' ? selectedKecamatan : ''}`}</h1>
            <p className="text-xs text-slate-600">Setiap desa memegang kendali penuh atas operasional harian &amp; domain <strong>.desa.id</strong>, sementara rekapitulasi terstandar tersinkronisasi otomatis untuk pembinaan wilayah.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={selectedKabupaten}
              onChange={(e) => setSelectedKabupaten(e.target.value)}
              disabled={isKabUser || isKecUser}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-75 disabled:cursor-not-allowed"
            >
              {isSuperUser && <option value="ALL">Semua Kabupaten</option>}
              {kabupatenOptions.map((k) => <option key={k} value={k}>{k}</option>)}
            </select>
            <select
              value={selectedKecamatan}
              onChange={(e) => setSelectedKecamatan(e.target.value)}
              disabled={isKecUser}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-75 disabled:cursor-not-allowed"
            >
              {!isKecUser && <option value="ALL">Semua Kecamatan</option>}
              {kecamatanOptions.map((kec) => <option key={kec} value={kec}>Kec. {kec}</option>)}
            </select>
            <button type="button" onClick={handleExportCsv} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold shadow-sm"><Download className="w-4 h-4" /> Ekspor Rekap CSV</button>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm"><div className="flex items-center justify-between text-xs font-bold text-slate-500"><span>Desa Terintegrasi</span><Building2 className="w-4 h-4 text-blue-700" /></div><div className="mt-2 text-2xl font-extrabold text-slate-900">{summary.jumlahDesa} Desa</div><div className="mt-1 text-[11px] text-blue-700 font-semibold">{summary.desaAktif} Aktif (Live) • {summary.desaDemo} Demo</div></div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm"><div className="flex items-center justify-between text-xs font-bold text-slate-500"><span>Indeks Kematangan Digital</span><Sparkles className="w-4 h-4 text-amber-500" /></div><div className="mt-2 text-2xl font-extrabold text-slate-900">{summary.avgMaturity}%</div><div className="mt-1 text-[11px] text-slate-500">Rata-rata kelengkapan tata kelola</div></div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm"><div className="flex items-center justify-between text-xs font-bold text-slate-500"><span>Layanan SUKET Terbit</span><FileCheck2 className="w-4 h-4 text-blue-700" /></div><div className="mt-2 text-2xl font-extrabold text-slate-900">{summary.totalSuket.toLocaleString('id-ID')}</div><div className="mt-1 text-[11px] text-slate-500">Surat keterangan mandiri ber-QR</div></div>
          <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-sm"><div className="flex items-center justify-between text-xs font-bold text-slate-500"><span>Serapan APBDes &amp; Populasi</span><BarChart3 className="w-4 h-4 text-blue-700" /></div><div className="mt-2 text-2xl font-extrabold text-slate-900">{summary.avgApbdes}%</div><div className="mt-1 text-[11px] text-slate-500">{summary.totalPenduduk.toLocaleString('id-ID')} jiwa tercatat</div></div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div><h2 className="text-base font-extrabold text-slate-900">Rekapitulasi Kinerja &amp; Kematangan Digital Per Desa</h2><p className="text-xs text-slate-500">Pantau keterisian profil, transparansi APBDes, Layanan SUKET, dan portal publik masing-masing desa.</p></div>
            <div className="relative w-full sm:w-64"><Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" /><input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Cari desa atau kecamatan..." className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl" /></div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200/80"><tr><th className="px-5 py-3.5">Desa &amp; Wilayah</th><th className="px-4 py-3.5">Domain Resmi</th><th className="px-4 py-3.5">Penduduk</th><th className="px-4 py-3.5">Layanan SUKET</th><th className="px-4 py-3.5">APBDes</th><th className="px-4 py-3.5">Skor Kematangan</th><th className="px-5 py-3.5 text-right">Portal Desa</th></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (<tr><td colSpan={7} className="px-5 py-8 text-center text-slate-500">Memuat data agregasi wilayah...</td></tr>) : filteredDesa.length === 0 ? (<tr><td colSpan={7} className="px-5 py-8 text-center text-slate-500">Tidak ada desa yang sesuai dengan filter wilayah.</td></tr>) : (
                  filteredDesa.map((desa) => (
                    <tr key={desa.app_id} className="hover:bg-slate-50/80">
                      <td className="px-5 py-3.5"><div className="font-extrabold text-slate-900 flex items-center gap-2">
                          <span>{desa.nama_desa}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${desa.status_aktif ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600 border border-slate-200'}`}>
                            {desa.status_aktif ? 'Aktif (Live)' : 'Non-Aktif (Demo)'}
                          </span>
                        </div><div className="text-[11px] text-slate-500 flex items-center gap-1"><MapPin className="w-3 h-3 text-blue-600" /> Kec. {desa.kecamatan} • {desa.kabupaten}</div></td>
                      <td className="px-4 py-3.5 font-mono text-[11px] text-blue-700 font-semibold">{desa.domain_resmi}</td>
                      <td className="px-4 py-3.5 font-semibold text-slate-700">{desa.penduduk_total.toLocaleString('id-ID')}</td>
                      <td className="px-4 py-3.5 font-semibold text-slate-700">{desa.suket_terbit} dok</td>
                      <td className="px-4 py-3.5 font-semibold text-slate-700">{desa.apbdes_persen}%</td>
                      <td className="px-4 py-3.5"><div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 font-extrabold text-[11px]"><CheckCircle2 className="w-3.5 h-3.5 text-blue-600" /> {desa.skor_kematangan}%</div></td>
                      <td className="px-5 py-3.5 text-right"><a href={`/?app_id=${desa.app_id}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-blue-700 hover:text-white text-slate-700 font-bold text-[11px] transition-colors">Tinjau <ExternalLink className="w-3 h-3" /></a></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}
