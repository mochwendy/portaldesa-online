import React from 'react';
import { Users, FileText, Wallet, Store } from 'lucide-react';
import { toNumber } from '@/lib/supabaseClient.js';
import StatCard from '@/components/StatCard';
import useWebsiteSettings from '@/hooks/useWebsiteSettings';
import { getCurrentAppId, getTerminologiWilayah } from '@/lib/tenantConfig';
import { getSettingsCache } from '@/lib/websiteSettings';
import { Progress } from '@/components/ui/progress';
import { useAuth } from '@/lib/AuthContext';
import { useRoleAccess } from '@/lib/AuthContext';
import { GROUP_CODES } from '@/lib/AuthContext';

export default function ExecutiveKPIIndicators({ data }) {
  const { settings } = useWebsiteSettings();
  const { pendudukStats, surat, apbdes, realisasi } = data;
  const { user } = useAuth();
  
  // Always call hooks at top level (React hooks rules)
  const roleAccess = useRoleAccess('ADMIN_DESA');
  
  // Role-based access control: SU (Super Admin), ADM, KADES, SEKDES, STAF can see dashboard
  // WARGA (warga) and GUEST cannot see executive dashboard
  // Check for Super Admin (SU) first - full access
  const isSuperAdmin = user?.grup_kode === GROUP_CODES.SU;
  const hasAccess = isSuperAdmin || roleAccess || user?.role_level >= 1; // SUPER_ADMIN, ADMIN_DESA, OPERATOR

  if (!hasAccess) {
    return null; // Don't render for non-authorized roles
  }

  const totalPenduduk = data.pendudukStats?.total || 0;
  const lakiLaki = data.pendudukStats?.lakiLaki || 0;
  const perempuan = data.pendudukStats?.perempuan || 0;
  const suratSelesai = data.surat.filter((s) => s.status === 'Selesai').length;
  const suratProses = data.surat.filter((s) => s.status === 'Diproses' || s.status === 'Diajukan').length;
  const suratPending = data.surat.filter((s) => s.status === 'Menunggu Verifikasi').length;

  const apbdesItems = Array.isArray(data.apbdes) ? data.apbdes : [];
  const totalPendapatan = apbdesItems.filter((a) => a.jenis === 'Pendapatan').reduce((sum, a) => sum + toNumber(a.anggaran), 0);
  const totalBelanja = apbdesItems.filter((a) => a.jenis === 'Belanja').reduce((sum, a) => sum + toNumber(a.anggaran), 0);
  const totalRealisasi = apbdesItems.filter((a) => a.jenis === 'Belanja').reduce((sum, a) => sum + toNumber(a.realisasi), 0);
  const persentaseRealisasi = totalBelanja > 0 ? Math.round((totalRealisasi / totalBelanja) * 100) : 0;

  const realisasiItems = Array.isArray(data.realisasi) ? data.realisasi : [];
  const totalProgres = realisasiItems.reduce((sum, r) => sum + toNumber(r.persentase_progress), 0);
  const rataRataProgres = realisasiItems.length > 0 ? Math.round(totalProgres / realisasiItems.length) : 0;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {/* Kependudukan */}
      <StatCard
        icon={Users}
        label="Total Penduduk"
        value={totalPenduduk}
        sublabel={`${lakiLaki} L / ${perempuan} P`}
        accent="bg-primary/10 text-primary"
      />
      {/* Serapan APBDes */}
      <StatCard
        icon={Wallet}
        label={`Serapan ${getTerminologiWilayah(getCurrentAppId(), getSettingsCache()?.nama_desa).anggaran}`}
        value={`${persentaseRealisasi}%`}
        sublabel="Anggaran tahun aktif"
        accent="bg-amber-50 text-amber-600"
      >
        <div className="mt-2">
          <Progress value={persentaseRealisasi} className="h-1.5" />
          <p className="text-xs text-muted-foreground mt-1 flex justify-between">
            <span>{persentaseRealisasi}%</span>
            <span>Rp {totalRealisasi.toLocaleString('id-ID')} / {totalBelanja.toLocaleString('id-ID')}</span>
          </p>
        </div>
      </StatCard>
      {/* Realisasi Pembangunan */}
      <StatCard
        icon={Store}
        label="Progres Pembangunan"
        value={`${rataRataProgres}%`}
        sublabel="Rata-rata kegiatan berjalan"
        accent="bg-emerald-50 text-emerald-600"
      >
        <div className="mt-2">
          <Progress value={rataRataProgres} className="h-1.5" />
          <p className="text-xs text-muted-foreground mt-1">
            {realisasiItems.length} kegiatan
          </p>
        </div>
      </StatCard>
      {/* Layanan Surat */}
      <StatCard
        icon={FileText}
        label="Layanan Surat"
        value={`${suratSelesai} selesai`}
        sublabel={`${suratPending} verifikasi · ${suratProses} proses`}
        accent="bg-blue-50 text-blue-600"
      >
        <div className="mt-2 flex items-center gap-4">
          <div className="flex-1">
            <Progress value={suratSelesai > 0 ? Math.round((suratSelesai / (suratSelesai + suratProses + suratPending)) * 100) : 0} className="h-1.5" />
            <p className="text-xs text-muted-foreground mt-1">
              <span className="text-green-600">Selesai</span>
              <span className="text-yellow-600">Proses</span>
              <span className="text-red-600">Verifikasi</span>
            </p>
          </div>
        </div>
      </StatCard>
    </div>
  );
}