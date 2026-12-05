import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell, Legend } from 'recharts';
import { toNumber } from '@/lib/supabaseClient.js';
import useWebsiteSettings from '@/hooks/useWebsiteSettings';
import { useAuth } from '@/lib/AuthContext';
import { useRoleAccess } from '@/lib/AuthContext';
import { GROUP_CODES } from '@/lib/AuthContext';
import { Wallet, FileText, Archive } from 'lucide-react';

const STATUS_COLORS = {
  'Diajukan': 'hsl(200 55% 45%)',
  'Diproses': 'hsl(38 75% 50%)',
  'Diverifikasi': 'hsl(38 75% 50%)',
  'Disetujui': 'hsl(160 58% 32%)',
  'Selesai': 'hsl(100 50% 40%)',
  'Ditolak': 'hsl(0 72% 50%)',
  'Menunggu Verifikasi': 'hsl(45 80% 50%)',
};

function EmptyState({ icon: Icon, title, message }) {
  return (
    <div className="h-full flex flex-col items-center justify-center text-muted-foreground p-8">
      <Icon className="w-12 h-12 opacity-40 mb-3" />
      <p className="font-medium text-sm">{title}</p>
      <p className="text-xs text-center mt-1">{message}</p>
    </div>
  );
}

export default function CrossSectorAnalytics({ data }) {
  const { settings } = useWebsiteSettings();
  const { apbdes, surat, realisasi } = data;
  const { user } = useAuth();
  
  // Always call hooks at top level (React hooks rules)
  const roleAccess = useRoleAccess('ADMIN_DESA');
  
  // Role-based access control: SU (Super Admin), ADM, KADES, SEKDES, STAF can see analytics
  // Check for Super Admin (SU) first - full access
  const isSuperAdmin = user?.grup_kode === GROUP_CODES.SU;
  const hasAccess = isSuperAdmin || roleAccess || user?.role_level >= 1; // SUPER_ADMIN, ADMIN_DESA, OPERATOR

  if (!hasAccess) {
    return null; // Don't render for non-authorized roles
  }

  const apbdesItems = Array.isArray(apbdes) ? apbdes : [];
  const suratItems = Array.isArray(surat) ? surat : [];
  const realisasiItems = Array.isArray(realisasi) ? realisasi : [];

  // Anggaran vs Realisasi per bidang
  const anggaranByKategori = {};
  const realisasiByKategori = {};
  
  apbdesItems.filter(a => a.jenis === 'Belanja').forEach(a => {
    const key = a.kategori || 'Lainnya';
    anggaranByKategori[key] = (anggaranByKategori[key] || 0) + toNumber(a.anggaran);
    realisasiByKategori[key] = (realisasiByKategori[key] || 0) + toNumber(a.realisasi);
  });

  const anggaranChart = Object.entries(anggaranByKategori).map(([name, value]) => ({ name, value }));
  const realisasiChart = Object.entries(realisasiByKategori).map(([name, value]) => ({ name, value }));

  // Status surat bulan berjalan
  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();
  
  const suratBulanIni = suratItems.filter(s => {
    const tgl = new Date(s.tanggal_surat || s.created_date);
    return tgl.getMonth() + 1 === currentMonth && tgl.getFullYear() === currentYear;
  });

  const suratStatusCount = {};
  suratBulanIni.forEach(s => {
    const status = s.status || 'Lainnya';
    suratStatusCount[status] = (suratStatusCount[status] || 0) + 1;
  });

  const suratStatusChart = Object.entries(suratStatusCount).map(([name, value]) => ({ name, value }));

  return (
    <div className="bg-card rounded-2xl border border-border p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold text-lg">Visualisasi Analitik Lintas Sektor</h3>
        <p className="text-sm text-muted-foreground">
          {getValidNamaDesa(settings)} &bull; {currentMonth}/{currentYear}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Anggaran vs Realisasi */}
        <div className="space-y-4">
          <p className="text-xs font-medium text-muted-foreground mb-2">
            Anggaran vs Realisasi Belanja per Bidang
          </p>
          {anggaranChart.length === 0 ? (
            <EmptyState icon={Wallet} title="Belum ada data APBDes" message="Belum ada data Belanja APBDes yang diinput" />
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={anggaranChart.map((item, idx) => ({
                ...item,
                realisasi: realisasiChart[idx]?.value || 0
              }))} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" tickFormatter={(v) => `${(v / 1000000).toFixed(0)}jt`} fontSize={12} />
                <YAxis type="category" dataKey="name" fontSize={12} width={90} />
                <Tooltip formatter={(v) => `Rp ${v.toLocaleString('id-ID')}`} />
                <Bar dataKey="value" fill="hsl(200 55% 45%)" radius={[0, 6, 6, 0]} />
                <Bar dataKey="realisasi" fill="hsl(160 58% 32%)" radius={[0, 6, 6, 0]} />
                <Legend verticalAlign="top" height={36} />
              </BarChart>
            </ResponsiveContainer>
          )}

        </div>

        {/* Distribusi Status Surat */}
        <div className="space-y-4">
          <p className="text-xs font-medium text-muted-foreground mb-2">
            Distribusi Status Layanan Surat Bulan Berjalan
          </p>
          {suratStatusChart.length === 0 ? (
            <EmptyState icon={FileText} title="Belum ada data Surat" message="Belum ada layanan surat bulan ini" />
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie 
                  data={suratStatusChart} 
                  dataKey="value" 
                  nameKey="name" 
                  cx="50%" 
                  cy="50%" 
                  outerRadius={70} 
                  paddingAngle={2}
                >
                  {suratStatusChart.map((entry, i) => (
                    <Cell key={i} fill={STATUS_COLORS[entry.name] || `hsl(${30 + i * 30} 70% 50%)`} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => `${v} surat`} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}

function getValidNamaDesa(settings) {
  const nama = settings?.nama_desa;
  if (!nama || nama.trim() === '' || nama.toLowerCase() === 'default') {
    return 'SIMDESTA';
  }
  return nama;
}