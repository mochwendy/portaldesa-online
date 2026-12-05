import React, { useState, useEffect } from 'react';
import { LifeBuoy, RefreshCw, ExternalLink, Send, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { listHelpdeskTickets, replyHelpdeskTicket } from '@/lib/saasHelpdesk';
import { supabase } from '@/lib/supabaseClient';

export default function HelpdeskPusatAdmin() {
  const [tickets, setTickets] = useState([]);
  const [filterStatus, setFilterStatus] = useState('Semua');
  const [replyDrafts, setReplyDrafts] = useState({});
  const [statusDrafts, setStatusDrafts] = useState({});

  const loadData = async () => {
    const res = await listHelpdeskTickets();
    const list = res.data || [];
    setTickets(list);
    const rMap = {};
    const sMap = {};
    list.forEach((t) => {
      rMap[t.id] = t.balasan_pusat || '';
      sMap[t.id] = t.status || 'Terbuka';
    });
    setReplyDrafts(rMap);
    setStatusDrafts(sMap);
  };

  useEffect(() => {
    loadData();
    const channel = supabase.channel('helpdesk_pusat').on('postgres_changes', { event: '*', schema: 'public', table: 'WebsiteSetting' }, () => loadData()).subscribe();
    const iv = setInterval(() => loadData(), 5000);
    return () => { supabase.removeChannel(channel); clearInterval(iv); };
  }, []);

  const handleSaveReply = async (ticket) => {
    let status = statusDrafts[ticket.id] || 'Terbuka';
    if ((replyDrafts[ticket.id] || '').trim() && status === 'Terbuka') status = 'Selesai';
    setStatusDrafts({ ...statusDrafts, [ticket.id]: status });
    await replyHelpdeskTicket(ticket.id, ticket, replyDrafts[ticket.id] || '', status);
    loadData();
    alert('Balasan tiket berhasil dikirim & status diperbarui');
  };

  const filtered = tickets.filter((t) => filterStatus === 'Semua' || (t.status || 'Terbuka') === filterStatus);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Tiket Helpdesk Klien</h1>
          <p className="text-sm text-slate-500 mt-0.5">Tangani laporan kendala teknis dan permintaan bantuan langsung dari seluruh desa klien.</p>
        </div>
        <button type="button" onClick={loadData} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50">
          <RefreshCw className="w-4 h-4" /> Segarkan Tiket
        </button>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Tiket Terbuka', val: tickets.filter((t) => (t.status || 'Terbuka') === 'Terbuka').length, icon: AlertCircle, color: 'text-rose-600 bg-rose-50' },
          { label: 'Sedang Diproses', val: tickets.filter((t) => t.status === 'Diproses').length, icon: Clock, color: 'text-amber-600 bg-amber-50' },
          { label: 'Selesai Ditangani', val: tickets.filter((t) => t.status === 'Selesai').length, icon: CheckCircle2, color: 'text-blue-600 bg-blue-50' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-xs font-medium text-slate-500 block">{kpi.label}</span>
                <span className="text-2xl font-extrabold text-slate-900 mt-1 block">{kpi.val}</span>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${kpi.color}`}><Icon className="w-5 h-5" /></div>
            </div>
          );
        })}
      </div>

      <div className="flex gap-1.5">
        {['Semua', 'Terbuka', 'Diproses', 'Selesai'].map((st) => (
          <button key={st} type="button" onClick={() => setFilterStatus(st)} className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${filterStatus === st ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-600'}`}>
            {st}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="bg-white p-12 rounded-2xl border border-slate-200/80 text-center text-sm text-slate-500">
            Tidak ada tiket helpdesk pada filter ini.
          </div>
        ) : (
          filtered.map((t) => {
            const waClean = String(t.pelapor_wa || '').replace(/^0/, '62').replace(/\D/g, '');
            const waText = encodeURIComponent(`Halo Bapak/Ibu ${t.pelapor_nama} (${t.nama_desa}), terkait tiket helpdesk "${t.subjek}", tim support KELOLA DESA siap membantu.`);
            return (
              <div key={t.id} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm text-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <span className="font-mono font-bold text-blue-600 mr-2">{t.tenant_app_id}</span>
                    <span className="font-bold text-slate-900 text-sm">{t.nama_desa}</span>
                    <span className="text-slate-500 ml-2">• Pelapor: {t.pelapor_nama} ({t.pelapor_wa})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold">{t.kategori}</span>
                    <button type="button" onClick={() => {
                      const raw = String(t.pelapor_wa || '').trim();
                      const clean = raw.replace(/^0/, '62').replace(/\D/g, '');
                      if (!clean) { alert('Nomor WhatsApp pelapor belum tersedia.'); return; }
                      window.open(`https://wa.me/${clean}?text=${waText}`, '_blank', 'noopener,noreferrer');
                    }} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700">
                      Chat WA <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <div>
                  <div className="font-bold text-slate-900 text-sm">{t.subjek}</div>
                  <p className="text-slate-700 mt-1 whitespace-pre-wrap">{t.pesan}</p>
                </div>
                <div className="grid md:grid-cols-12 gap-3 pt-2 bg-slate-50 p-3.5 rounded-xl border border-slate-200/70">
                  <div className="md:col-span-8">
                    <label className="block font-semibold text-slate-700 mb-1">Balasan / Solusi untuk Klien Desa</label>
                    <textarea rows={2} value={replyDrafts[t.id] || ''} onChange={(e) => setReplyDrafts({ ...replyDrafts, [t.id]: e.target.value })} placeholder="Tulis jawaban atau langkah penyelesaian yang akan tampil di dashboard desa..." className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl" />
                  </div>
                  <div className="md:col-span-4 flex flex-col justify-between gap-2">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Status Tiket</label>
                      <select value={statusDrafts[t.id] || 'Terbuka'} onChange={(e) => setStatusDrafts({ ...statusDrafts, [t.id]: e.target.value })} className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-semibold">
                        <option value="Terbuka">Terbuka</option>
                        <option value="Diproses">Diproses</option>
                        <option value="Selesai">Selesai</option>
                      </select>
                    </div>
                    <button type="button" onClick={() => handleSaveReply(t)} className="w-full py-2 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 inline-flex items-center justify-center gap-1.5">
                      <Send className="w-3.5 h-3.5" /> Kirim Balasan & Simpan
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
