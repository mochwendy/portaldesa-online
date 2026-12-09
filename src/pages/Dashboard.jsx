import DesaSetupWizardModal from '@/components/admin/DesaSetupWizardModal';
import TenantBillingNotice from '@/components/admin/TenantBillingNotice';
import React, { useState, useEffect, useMemo } from 'react';
import { toNumber } from '@/lib/supabaseClient.js';
import { createSupabaseEntity } from '@/api/supabaseAdapter.js';
import { Link } from 'react-router-dom';
import {
  FileText, Wallet, ArrowRight, BarChart2, Users, Building2, Crown, Sparkles, Package, TrendingUp, Globe
} from 'lucide-react';
import StatusBadge from '@/components/StatusBadge';
import DashboardUsulanCharts from '@/components/dashboard/DashboardUsulanCharts';
import DashboardAspirasiPanel from '@/components/dashboard/DashboardAspirasiPanel';
import RealisasiStats from '@/components/realisasi/RealisasiStats';
import RealisasiCharts from '@/components/realisasi/RealisasiCharts';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid
} from 'recharts';
import PendudukStatsGrid from '@/components/penduduk/PendudukStatsGrid';
import PendudukCharts from '@/components/penduduk/PendudukCharts';
import { fetchPendudukStats } from '@/lib/pendudukStats';
import ExecutiveKPIIndicators from '@/components/dashboard/ExecutiveKPIIndicators';
import ActionCenter from '@/components/dashboard/ActionCenter';
import CrossSectorAnalytics from '@/components/dashboard/CrossSectorAnalytics';
import { useAuth, GROUP_CODES, ROLE_LEVELS, SUPER_ADMIN_CREDENTIALS } from '@/lib/AuthContext';
import { getCurrentAppId, getTerminologiWilayah } from '@/lib/tenantConfig';
import { getSettingsCache } from '@/lib/websiteSettings';
import { useRoleAccess } from '@/lib/AuthContext';
import useActiveModules from '@/hooks/useActiveModules';
import { resolveTenantFromHost } from '@/lib/tenantConfig';
import { fetchSettings, setSettingsCache } from '@/lib/websiteSettings';

const EMPTY_DATA = {
  pendudukStats: null, 
  surat: [], 
  apbdes: [], 
  umkm: [],
  aspirasi: [], 
  aspirasiStats: { baru: 0, diproses: 0, selesai: 0 },
  usulan: [], 
  realisasi: [],
  userGroups: [],
  akunAkses: [],
  websiteSetting: {},
  demografiSummary: {},
};

const safeArray = (val) => (Array.isArray(val) ? val : []);
const safeObject = (val) => (val && typeof val === 'object' ? val : {});

function EmptyState({ icon: Icon, title, message }) {
  return (
    <div className="h-full flex flex-col items-center justify-center text-muted-foreground p-8">
      <Icon className="w-12 h-12 opacity-40 mb-3" />
      <p className="font-medium text-sm">{title}</p>
      <p className="text-xs text-center mt-1">{message}</p>
    </div>
  );
}

export default function Dashboard() {
  const [openDesaWizard, setOpenDesaWizard] = useState(false);
  const [openBillingModal, setOpenBillingModal] = useState(false);
  const { user } = useAuth();
  const { isModuleActive, loading: modulesLoading } = useActiveModules();
  
  // Role-based access control: SU (Super Admin), ADM, KADES, SEKDES, STAF can see dashboard
  // WARGA (warga) and GUEST cannot see executive dashboard
  // Check for Super Admin (SU) first - full access
  const effectiveGroup = (user?.group_code || user?.grup_kode || "").toUpperCase();
  const isSuperAdmin = effectiveGroup === GROUP_CODES.SU || (effectiveGroup === "" && user?.email === SUPER_ADMIN_CREDENTIALS.email);
  // Always call hooks at top level (React hooks rules)
  const roleAccess = useRoleAccess('ADMIN_DESA');
  const hasAccess = isSuperAdmin || roleAccess || user?.role_level >= 1; // SUPER_ADMIN, ADMIN_DESA, OPERATOR
  
  // Detect Super User Platform Control Center mode (same logic as Layout.jsx)
  const tenantResolution = useMemo(() => resolveTenantFromHost(), []);
  const isSaasMarketingMode = tenantResolution.mode === 'SAAS_MARKETING';
  const isSuperUserControlCenter = isSuperAdmin && isSaasMarketingMode;
  
  const [data, setData] = useState(EMPTY_DATA);
  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState([]);
  const [clientsLoading, setClientsLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        // Load clients if in Super User Control Center mode
        if (isSuperUserControlCenter) {
          setClientsLoading(true);
          const websiteSettingEntity = createSupabaseEntity('WebsiteSetting');
          const list = await websiteSettingEntity.list('-updated_at', 200);
          
          const transformed = (list || [])
            .filter(item => item && (item.app_id || item.data?.app_id))
            .map(item => {
              const rawData = item.data || {};
              const appId = item.app_id || rawData.app_id || 'default';
              const namaDesa = item.nama_desa || rawData.nama_desa || (appId === 'default' ? 'Default (Semua Klien)' : appId);
              const activeModules = item.active_modules || rawData.active_modules || [];
              const paket = item.paket || rawData.paket || 'premium';
              return { app_id: appId, nama_desa: namaDesa, active_modules: activeModules, paket: paket, id: item.id };
            });
          
          // Deduplicate by app_id
          const uniqueMap = new Map();
          transformed.forEach(c => {
            const k = String(c.app_id).trim().toLowerCase();
            const prev = uniqueMap.get(k);
            if (!prev || (Array.isArray(c.active_modules) && c.active_modules.length > 0)) {
              uniqueMap.set(k, { ...prev, ...c, app_id: k });
            }
          });
          const deduped = Array.from(uniqueMap.values()).filter(c => c.app_id !== 'default');
          setClients(deduped);
          setClientsLoading(false);
        }

        const suratEntity = createSupabaseEntity('SuratKeterangan');
        const apbdesEntity = createSupabaseEntity('APBDes');
        const umkmEntity = createSupabaseEntity('UMKM');
        const aspirasiEntity = createSupabaseEntity('Aspirasi');
        const usulanEntity = createSupabaseEntity('UsulanPembangunan');
        const realisasiEntity = createSupabaseEntity('RealisasiPembangunan');
        const userGroupEntity = createSupabaseEntity('UserGroup');
        const akunAksesEntity = createSupabaseEntity('AkunAkses');
        const websiteSettingEntity = createSupabaseEntity('WebsiteSetting');
        const pendudukEntity = createSupabaseEntity('Penduduk');

        const results = await Promise.allSettled([
          fetchPendudukStats(),
          suratEntity.list('-created_date', 200), // Match LayananSurat.jsx limit
          apbdesEntity.filter({ tahun_anggaran: 2026 }),
          umkmEntity.filter({ status: 'Aktif' }),
          aspirasiEntity.list('-created_date', 6),
          aspirasiEntity.count({ status: 'Baru' }),
          aspirasiEntity.count({ status: { $in: ['Diproses', 'Dijawab'] } }),
          aspirasiEntity.count({ status: 'Selesai' }),
          usulanEntity.filter({}, { sort: '-created_date', limit: 500 }), // Match UsulanPembangunanAdmin.jsx
          realisasiEntity.filter({}, { sort: '-created_date', limit: 100 }), // Match RealisasiPembangunanAdmin.jsx
          userGroupEntity.list({ limit: 500 }),
          akunAksesEntity.list({ limit: 500 }),
          websiteSettingEntity.list('-created_date', 1),
          pendudukEntity.list({ limit: 1 }), // triggers demografi_summary via appSettings
        ]);
        // Satu permintaan gagal tidak boleh mengosongkan seluruh dashboard.
        const [
          pendudukStats, surat, apbdes, umkm, aspirasi, aspirasiBaru, aspirasiDiproses, aspirasiSelesai, 
          usulan, realisasi, userGroups, akunAkses, websiteSetting, pendudkTrigger
        ] = results.map((r) => (r.status === 'fulfilled' ? r.value : null));
        
        setData({
          pendudukStats: pendudukStats || null,
          surat: safeArray(surat?.items || surat),
          apbdes: safeArray(Array.isArray(apbdes) ? apbdes : apbdes?.items),
          umkm: safeArray(umkm?.items || umkm),
          aspirasi: safeArray(aspirasi?.items || aspirasi),
          aspirasiStats: { baru: aspirasiBaru || 0, diproses: aspirasiDiproses || 0, selesai: aspirasiSelesai || 0 },
          usulan: safeArray(usulan?.items || usulan),
          realisasi: safeArray(realisasi?.items || realisasi),
          userGroups: safeArray(userGroups?.items || userGroups),
          akunAkses: safeArray(akunAkses?.items || akunAkses),
          websiteSetting: safeObject(websiteSetting),
          demografiSummary: safeObject(pendudukStats), // stats already has demografi
        });
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    })();
  }, [isSuperUserControlCenter]);

  if (!hasAccess) {
    return <div className="p-8 text-center">
      <h2 className="text-2xl font-bold text-red-600">Akses Ditolak</h2>
      <p className="text-sm text-muted-foreground">Anda tidak memiliki izin untuk mengakses dashboard ini.</p>
      <p className="text-xs text-muted-foreground mt-2">Hubungi administrator untuk akses penuh.</p>
    </div>;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="w-8 h-8 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  const totalPenduduk = data.pendudukStats?.total || 0;
  const lakiLaki = data.pendudukStats?.lakiLaki || 0;
  const perempuan = data.pendudukStats?.perempuan || 0;
  const suratSelesai = data.surat.filter((s) => s.status === 'Selesai').length;
  const suratProses = data.surat.filter((s) => s.status === 'Diproses' || s.status === 'Diajukan').length;

  const apbdesItems = safeArray(data.apbdes);
  const umkmItems = safeArray(data.umkm);

  const totalPendapatan = apbdesItems.filter((a) => a.jenis === 'Pendapatan').reduce((sum, a) => sum + toNumber(a.anggaran), 0);
  const totalBelanja = apbdesItems.filter((a) => a.jenis === 'Belanja').reduce((sum, a) => sum + toNumber(a.anggaran), 0);
  const totalRealisasi = apbdesItems.filter((a) => a.jenis === 'Belanja').reduce((sum, a) => sum + toNumber(a.realisasi), 0);
  const persentaseRealisasi = totalBelanja > 0 ? Math.round((totalRealisasi / totalBelanja) * 100) : 0;

  const formatRupiah = (n) =>
    new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

  const belanjaByKategori = {};
  apbdesItems
    .filter((a) => a.jenis === 'Belanja')
    .forEach((a) => {
      const key = a.kategori || 'Lainnya';
      if (!belanjaByKategori[key]) belanjaByKategori[key] = 0;
      belanjaByKategori[key] += toNumber(a.anggaran);
    });
  const belanjaChart = Object.entries(belanjaByKategori).map(([name, value]) => ({ name, value }));

  return (
    <div className="space-y-6">

      <DesaSetupWizardModal open={openDesaWizard} onClose={() => setOpenDesaWizard(false)} />

      {/* Hero */}
      <div className="bg-gradient-to-r from-slate-900 via-blue-900 to-blue-700 rounded-2xl shadow-sm p-6 lg:p-8 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-20 -mt-20" />
        <div className="relative">
          <p className="text-white/70 text-sm font-medium">Selamat Datang di</p>
          <h1 className="text-2xl lg:text-4xl font-extrabold mt-1 tracking-tight">
            Sistem Informasi Manajemen {getTerminologiWilayah(getCurrentAppId(), getSettingsCache()?.nama_desa).jenis} Terintegrasi
          </h1>
          <p className="text-white/70 mt-2 max-w-2xl text-sm lg:text-base">
            Tata Kelola Layanan Dan Inovasi Digital {getTerminologiWilayah(getCurrentAppId(), getSettingsCache()?.nama_desa).instansi}
          </p>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mt-5">
            <div className="flex flex-wrap gap-3">
              {isModuleActive('surat') && (
                <Link
                  to="/admin/surat"
                  className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-blue-100 transition-colors"
                >
                  <FileText className="w-4 h-4" /> Layanan Suket
                </Link>
              )}
              {isModuleActive('apbdes') && (
                <Link
                  to="/admin/apbdes"
                  className="inline-flex items-center gap-2 bg-white/20 text-white px-4 py-2.5 rounded-xl text-sm font-semibold hover:bg-white/30 transition-colors"
                >
                  <Wallet className="w-4 h-4" /> Lihat {getTerminologiWilayah(getCurrentAppId(), getSettingsCache()?.nama_desa).anggaran}
                </Link>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 lg:justify-end">
              <button
                type="button"
                onClick={() => setOpenDesaWizard(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Wizard Setup {getTerminologiWilayah(getCurrentAppId(), getSettingsCache()?.nama_desa).jenis}
              </button>
              <button
                type="button"
                onClick={() => setOpenBillingModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold shadow-sm transition-colors"
              >
                <Crown className="w-3.5 h-3.5" /> Info Paket &amp; Tagihan
              </button>
            </div>
          </div>
        </div>
      </div>

      {openBillingModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                <Crown className="w-4 h-4 text-amber-500" /> Informasi Lisensi, Masa Aktif &amp; Tagihan Desa
              </div>
              <button
                type="button"
                onClick={() => setOpenBillingModal(false)}
                className="px-3 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-600 hover:text-slate-900"
              >
                Tutup
              </button>
            </div>
            <div className="p-6">
              <TenantBillingNotice />
            </div>
          </div>
        </div>
      )}

      {/* Executive KPI Indicators */}
      <ExecutiveKPIIndicators data={data} />

      {/* Action Center */}
      <ActionCenter data={data} />

      {/* Cross Sector Analytics */}
      <CrossSectorAnalytics data={data} />

      {/* Data Kependudukan */}
      {isModuleActive('penduduk') && (
        <div className="space-y-4" style={{ width: '100%', maxWidth: '100%', display: 'block' }}>
          <div className="flex items-center justify-between" style={{ width: '100%', maxWidth: '100%', display: 'block' }}>
            <div>
              <h2 className="text-xl font-extrabold">Data Kependudukan</h2>
              <p className="text-sm text-muted-foreground">Indikator demografi berbasis Data Kartu Keluarga desa</p>
            </div>
            <Link to="/admin/penduduk" className="text-sm text-primary font-medium flex items-center gap-1 hover:underline">
              Kelola <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div style={{ width: '100%', maxWidth: '100%', display: 'block' }}>
            <PendudukStatsGrid stats={data.pendudukStats} />
          </div>
          <div style={{ width: '100%', maxWidth: '100%', display: 'block' }}>
            <PendudukCharts stats={data.pendudukStats} />
          </div>
        </div>
      )}

      {/* APBDes Chart */}
      {isModuleActive('apbdes') && (
        <div className="bg-card rounded-2xl border border-border p-6">
          <h3 className="font-bold text-lg mb-1">Belanja APBDes 2026</h3>
          <p className="text-sm text-muted-foreground mb-4">Distribusi per kategori (Rp)</p>
          {belanjaChart.length === 0 ? (
            <EmptyState icon={BarChart2} title="Belum ada data APBDes" message="Belum ada data Belanja APBDes yang diinput" />
          ) : (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={belanjaChart} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tickFormatter={(v) => `${(v / 1000000).toFixed(0)}jt`} fontSize={12} />
                <YAxis type="category" dataKey="name" fontSize={12} width={90} />
                <Tooltip formatter={(v) => formatRupiah(v)} />
                <Bar dataKey="value" fill="hsl(160 58% 32%)" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      )}

      {/* Usulan Pembangunan */}
      {isModuleActive('pembangunan') && (
        <DashboardUsulanCharts usulan={data.usulan} />
      )}

      {/* Realisasi Pembangunan */}
      {isModuleActive('realisasi') && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-extrabold">Realisasi Pembangunan</h2>
              <p className="text-sm text-muted-foreground">Progress fisik & anggaran kegiatan pembangunan desa</p>
            </div>
            <Link to="/admin/realisasi" className="text-sm text-primary font-medium flex items-center gap-1 hover:underline">
              Kelola <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <RealisasiStats items={data.realisasi} />
          <RealisasiCharts items={data.realisasi} />
        </div>
      )}

      {/* Recent + Integration */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {isModuleActive('surat') && (
          <div className="bg-card rounded-2xl border border-border p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg">Surat Terbaru</h3>
              <Link to="/admin/surat" className="text-sm text-primary font-medium flex items-center gap-1 hover:underline">
                Lihat semua <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
            <div className="space-y-3">
              {data.surat.slice(0, 5).map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-3 py-2 border-b border-border last:border-0">
                  <div className="min-w-0">
                    <p className="font-medium text-sm truncate">{s.nama_pemohon}</p>
                    <p className="text-xs text-muted-foreground truncate">{s.jenis_surat}</p>
                  </div>
                  <StatusBadge status={s.status} />
              </div>
            ))}
            {data.surat.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-4">Belum ada surat</p>
            )}
          </div>
        </div>
      )}

        {isModuleActive('aspirasi') && (
          <DashboardAspirasiPanel items={data.aspirasi} stats={data.aspirasiStats} />
        )}
      </div>
    </div>
  );
}