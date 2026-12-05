import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2, Inbox, LifeBuoy, Handshake, FileCheck2,
  AlertTriangle, ArrowRight, RefreshCw, Sparkles, Server
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { listSaasLeads } from '@/lib/saasLeads';
import { listHelpdeskTickets } from '@/lib/saasHelpdesk';
import { listSaasPartners } from '@/lib/saasPartners';
import { listSaasLicenses } from '@/lib/saasLicenses';

export default function SaasOfficialDashboard() {
  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState([]);
  const [leads, setLeads] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [partners, setPartners] = useState([]);
  const [licenses, setLicenses] = useState([]);

  const loadAll = async () => {
    setLoading(true);
    const [cRes, lRes, tRes, pRes, licRes] = await Promise.all([
      supabase.from('WebsiteSetting').select('*'),
      listSaasLeads(),
      listHelpdeskTickets(),
      listSaasPartners(),
      listSaasLicenses(),
    ]);

    const cMap = new Map();
    (cRes.data || []).forEach((row) => {
      const id = row.app_id || row.data?.app_id;
      if (!id || id.startsWith('saas_')) return;
      const nama = row.nama_desa || row.data?.nama_desa || id;
      const paket = row.paket || row.data?.paket || 'premium';
      const isActive = row.is_active !== undefined ? !!row.is_active : (row.data?.is_active !== undefined ? !!row.data.is_active : (id === '3217082005' || id === 'tagogapu'));
      const status = isActive ? 'Aktif' : 'Non-Aktif';
      if (!cMap.has(id)) cMap.set(id, { app_id: id, nama_desa: nama, paket, status, is_active: isActive });
    });

    setClients(Array.from(cMap.values()));
    setLeads(lRes.data || []);
    setTickets(tRes.data || []);
    setPartners(pRes.data || []);
    setLicenses(licRes.data || []);
    setLoading(false);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const newLeads = leads.filter((l) => (l.status || 'Baru') === 'Baru');
  const openTickets = tickets.filter((t) => (t.status || 'Terbuka') !== 'Selesai');
  const now = Date.now();
  const expiringSoon = licenses.filter((i) => {
    if (!i.tgl_jatuh_tempo) return false;
    const diff = (new Date(i.tgl_jatuh_tempo).getTime() - now) / 86400000;
    return diff >= 0 && diff <= 30;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-blue-600">
            <Sparkles className="w-3.5 h-3.5" /> PT Cinta Karya Kita • Kendali Eksekutif
          </span>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-0.5">Dashboard Official KELOLA DESA</h1>
          <p className="text-sm text-slate-500">Pantau pertumbuhan klien desa, antrean permohonan demo, tiket bantuan, dan status lisensi lintas wilayah.</p>
        </div>
        <button type="button" onClick={loadAll} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-sm">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Segarkan Ringkasan
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          { label: 'Total Klien Desa Aktif', val: clients.filter((c) => c.status === 'Aktif').length, sub: 'Desa aktif terisolasi', to: '/admin/manajemen-modul', icon: Building2, color: 'text-blue-600 bg-blue-50' },
          { label: 'Permohonan Demo Baru', val: newLeads.length, sub: `Dari ${leads.length} total pengajuan`, to: '/admin/permohonan-saas', icon: Inbox, color: 'text-rose-600 bg-rose-50' },
          { label: 'Tiket Helpdesk Aktif', val: openTickets.length, sub: 'Menunggu penyelesaian', to: '/admin/helpdesk-pusat', icon: LifeBuoy, color: 'text-amber-600 bg-amber-50' },
          { label: 'Mitra Wilayah Aktif', val: partners.filter((p) => p.status === 'Aktif').length, sub: `${partners.length} mitra terdaftar`, to: '/admin/mitra-wilayah', icon: Handshake, color: 'text-emerald-600 bg-emerald-50' },
          { label: 'Kontrak & Lisensi Aktif', val: licenses.filter((l) => l.status_bayar === 'Lunas').length, sub: `${licenses.filter((l) => l.model === 'On-Premise').length} instalasi On-Premise`, to: '/admin/tagihan-lisensi', icon: FileCheck2, color: 'text-indigo-600 bg-indigo-50' },
          { label: 'Jatuh Tempo ≤ 30 Hari', val: expiringSoon.length, sub: 'Perlu pengingat perpanjangan', to: '/admin/tagihan-lisensi', icon: AlertTriangle, color: 'text-orange-600 bg-orange-50' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link key={kpi.label} to={kpi.to} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm hover:border-blue-300 transition-all flex items-start justify-between">
              <div>
                <span className="text-xs font-medium text-slate-500 block">{kpi.label}</span>
                <span className="text-3xl font-extrabold text-slate-900 mt-1 block">{kpi.val}</span>
                <span className="text-[11px] text-slate-500 mt-1 block">{kpi.sub}</span>
              </div>
              <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${kpi.color}`}><Icon className="w-5 h-5" /></div>
            </Link>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-bold text-sm text-slate-900">Antrean Permohonan Demo & Mitra Terbaru</h2>
            <Link to="/admin/permohonan-saas" className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1">
              Lihat Semua <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {leads.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">Belum ada permohonan masuk.</p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {leads.slice(0, 5).map((l) => (
                <div key={l.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900">{l.nama} <span className="font-normal text-slate-500">({l.wilayah})</span></div>
                    <div className="text-[11px] text-slate-500 uppercase">{l.jenis} • Paket {l.paket}</div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${(l.status || 'Baru') === 'Baru' ? 'bg-rose-50 text-rose-700' : 'bg-blue-50 text-blue-700'}`}>
                    {l.status || 'Baru'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="font-bold text-sm text-slate-900">Tiket Helpdesk Klien Terbaru</h2>
            <Link to="/admin/helpdesk-pusat" className="text-xs font-semibold text-blue-600 hover:underline inline-flex items-center gap-1">
              Kelola Tiket <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          {tickets.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">Belum ada tiket bantuan dari klien desa.</p>
          ) : (
            <div className="divide-y divide-slate-100 text-xs">
              {tickets.slice(0, 5).map((t) => (
                <div key={t.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-slate-900">{t.subjek}</div>
                    <div className="text-[11px] text-slate-500">{t.nama_desa} ({t.tenant_app_id}) • {t.kategori}</div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${(t.status || 'Terbuka') === 'Terbuka' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'}`}>
                    {t.status || 'Terbuka'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
