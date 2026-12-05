import React, { useState, useEffect } from 'react';
import {
  Inbox, RefreshCw, Search, ExternalLink, Trash2,
  CheckCircle2, Clock, Sparkles, PhoneCall
} from 'lucide-react';
import { listSaasLeads, updateSaasLeadStatus } from '@/lib/saasLeads';
import { supabase } from '@/lib/supabaseClient';

const STATUS_OPTIONS = ['Baru', 'Dihubungi', 'Demo Aktif', 'Selesai'];

export default function PermohonanSaasAdmin() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchLeads = async () => {
    setLoading(true);
    const res = await listSaasLeads();
    setLeads(res.data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchLeads();
    window.addEventListener('simdesta_saas_leads_updated', fetchLeads);
    return () => window.removeEventListener('simdesta_saas_leads_updated', fetchLeads);
  }, []);

  const handleStatusChange = async (lead, newStatus) => {
    await updateSaasLeadStatus(lead.id, lead, newStatus);
    fetchLeads();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Hapus data pengajuan ini?')) return;
    await supabase.from('WebsiteSetting').delete().eq('id', id);
    window.dispatchEvent(new Event('simdesta_saas_leads_updated'));
    fetchLeads();
  };

  const filteredLeads = leads.filter((l) => {
    const matchStatus = filterStatus === 'Semua' || (l.status || 'Baru') === filterStatus;
    const q = searchQuery.toLowerCase();
    const matchSearch =
      !q ||
      (l.nama || '').toLowerCase().includes(q) ||
      (l.wilayah || '').toLowerCase().includes(q) ||
      (l.whatsapp || '').toLowerCase().includes(q) ||
      (l.catatan || '').toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const stats = {
    total: leads.length,
    baru: leads.filter((l) => (l.status || 'Baru') === 'Baru').length,
    dihubungi: leads.filter((l) => l.status === 'Dihubungi').length,
    aktif: leads.filter((l) => l.status === 'Demo Aktif' || l.status === 'Selesai').length,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Permohonan Demo & Mitra Wilayah</h1>
          <p className="text-sm text-slate-500 mt-0.5">Kelola pengajuan dari Halaman Depan Official SIMDESTA.</p>
        </div>
        <button type="button" onClick={fetchLeads} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 shadow-sm">
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Segarkan Data
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Pengajuan', val: stats.total, icon: Inbox, color: 'text-slate-700 bg-slate-100' },
          { label: 'Baru (Perlu Tindakan)', val: stats.baru, icon: Clock, color: 'text-rose-600 bg-rose-50' },
          { label: 'Sedang Dihubungi', val: stats.dihubungi, icon: PhoneCall, color: 'text-amber-600 bg-amber-50' },
          { label: 'Demo Aktif / Selesai', val: stats.aktif, icon: CheckCircle2, color: 'text-blue-600 bg-blue-50' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div key={item.label} className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-xs font-medium text-slate-500 block">{item.label}</span>
                <span className="text-2xl font-extrabold text-slate-900 mt-1 block">{item.val}</span>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${item.color}`}><Icon className="w-5 h-5" /></div>
            </div>
          );
        })}
      </div>
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-50/50">
          <div className="flex flex-wrap gap-1.5">
            {['Semua', ...STATUS_OPTIONS].map((st) => (
              <button key={st} type="button" onClick={() => setFilterStatus(st)} className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${filterStatus === st ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                {st}
              </button>
            ))}
          </div>
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Cari nama, desa, WA, catatan..." className="w-full pl-9 pr-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500" />
          </div>
        </div>

        {filteredLeads.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">Tidak ada data permohonan yang sesuai filter saat ini.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-3 px-4">Waktu & Pemohon</th>
                  <th className="py-3 px-4">Jenis & Wilayah</th>
                  <th className="py-3 px-4">Paket</th>
                  <th className="py-3 px-4">Catatan Tambahan</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredLeads.map((lead) => {
                  const waClean = String(lead.whatsapp || '').replace(/^0/, '62').replace(/\D/g, '');
                  const replyText = encodeURIComponent(`Halo Bapak/Ibu ${lead.nama}, terima kasih telah mengajukan ${lead.jenis === 'demo' ? 'Demo SIMDESTA' : 'Kemitraan Wilayah SIMDESTA'} untuk ${lead.wilayah}.`);
                  return (
                    <tr key={lead.id} className="hover:bg-slate-50/80 align-top">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{lead.nama}</div>
                        <div className="text-slate-600 font-mono mt-0.5">{lead.whatsapp}</div>
                        <div className="text-[10px] text-slate-400 mt-1">{lead.created_at ? new Date(lead.created_at).toLocaleString('id-ID') : '-'}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/70">
                          <Sparkles className="w-3 h-3" /> {lead.jenis === 'demo' ? 'Demo Desa' : 'Mitra Wilayah'}
                        </span>
                        <div className="font-semibold text-slate-800 mt-1">{lead.wilayah}</div>
                      </td>
                      <td className="py-3.5 px-4 font-bold uppercase text-slate-800">{lead.paket || '-'}</td>
                      <td className="py-3.5 px-4 text-slate-600 max-w-xs whitespace-pre-wrap">{lead.catatan || '-'}</td>
                      <td className="py-3.5 px-4">
                        <select value={lead.status || 'Baru'} onChange={(e) => handleStatusChange(lead, e.target.value)} className="text-xs font-semibold px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white">
                          {STATUS_OPTIONS.map((opt) => (<option key={opt} value={opt}>{opt}</option>))}
                        </select>
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                        <a href={`https://wa.me{waClean}?text=${replyText}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700">
                          Balas WA <ExternalLink className="w-3 h-3" />
                        </a>
                        <button type="button" onClick={() => handleDelete(lead.id)} className="p-1.5 rounded-xl border border-slate-200 text-slate-500 hover:text-rose-600 hover:bg-rose-50" title="Hapus">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
