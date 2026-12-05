import React, { useState, useEffect } from 'react';
import { Activity, RefreshCw, Search, ShieldCheck, Clock } from 'lucide-react';
import { listSaasActivities } from '@/lib/saasActivityLog';
import { listSaasLeads } from '@/lib/saasLeads';
import { listHelpdeskTickets } from '@/lib/saasHelpdesk';
import { listSaasLicenses } from '@/lib/saasLicenses';

export default function LogAktivitasPusatAdmin() {
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadAllLogs = async () => {
    setLoading(true);
    const [auditLogs, leadsRes, ticketsRes, licRes] = await Promise.all([
      listSaasActivities(40),
      listSaasLeads(),
      listHelpdeskTickets(),
      listSaasLicenses(),
    ]);

    const merged = [
      ...auditLogs,
      ...(leadsRes.data || []).map((l) => ({
        id: `lead-${l.id}`,
        created_at: l.created_at,
        actor: l.nama || 'Calon Klien',
        tenant: l.wilayah || 'Portal Official',
        action: l.jenis === 'demo' ? 'Pengajuan Demo Desa' : 'Pengajuan Mitra Wilayah',
        detail: `Paket ${String(l.paket || '').toUpperCase()} • Status: ${l.status || 'Baru'}`,
      })),
      ...(ticketsRes.data || []).map((t) => ({
        id: `ticket-${t.id}`,
        created_at: t.created_at,
        actor: t.pelapor_nama || 'Perangkat Desa',
        tenant: `${t.nama_desa} (${t.tenant_app_id})`,
        action: `Tiket Helpdesk: ${t.subjek}`,
        detail: `Kategori ${t.kategori} • Status: ${t.status || 'Terbuka'}`,
      })),
      ...(licRes.data || []).map((c) => ({
        id: `lic-${c.id}`,
        created_at: c.created_at,
        actor: 'Super Admin',
        tenant: `${c.nama_instansi} (${c.kode_wilayah})`,
        action: `Kontrak & Lisensi (${c.model})`,
        detail: `Paket ${c.paket} • Berlaku s/d ${c.tgl_jatuh_tempo} (${c.status_bayar})`,
      })),
    ].sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());

    setLogs(merged);
    setLoading(false);
  };

  useEffect(() => {
    loadAllLogs();
  }, []);

  const filtered = logs.filter((item) => {
    const q = search.toLowerCase();
    return (
      !q ||
      (item.actor || '').toLowerCase().includes(q) ||
      (item.tenant || '').toLowerCase().includes(q) ||
      (item.action || '').toLowerCase().includes(q) ||
      (item.detail || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Log Aktivitas & Audit Lintas Klien</h1>
          <p className="text-sm text-slate-500 mt-0.5">Rekam jejak otomatis seluruh transaksi pengajuan, tiket helpdesk, kontrak lisensi, dan aktivitas sistem.</p>
        </div>
        <button type="button" onClick={loadAllLogs} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-sm">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Segarkan Log
        </button>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <ShieldCheck className="w-4 h-4 text-blue-600" /> Menampilkan {filtered.length} catatan aktivitas terbaru
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari desa, pelaku, jenis aktivitas..." className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl" />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">Belum ada catatan aktivitas yang terekam.</div>
        ) : (
          <div className="divide-y divide-slate-100 text-xs">
            {filtered.map((item) => (
              <div key={item.id} className="p-4 hover:bg-slate-50/80 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{item.action}</span>
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-semibold">{item.tenant}</span>
                  </div>
                  <p className="text-slate-600">{item.detail}</p>
                </div>
                <div className="text-left sm:text-right text-[11px] text-slate-500 shrink-0">
                  <div className="font-semibold text-slate-700">{item.actor}</div>
                  <div className="inline-flex items-center gap-1"><Clock className="w-3 h-3" /> {item.created_at ? new Date(item.created_at).toLocaleString('id-ID') : '-'}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
