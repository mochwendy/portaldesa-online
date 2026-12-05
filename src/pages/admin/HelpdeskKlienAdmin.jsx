import React, { useState, useEffect } from 'react';
import HelpdeskKnowledgeBase from '@/components/admin/HelpdeskKnowledgeBase';
import { LifeBuoy, Send, RefreshCw, CheckCircle2, Clock, MessageSquare } from 'lucide-react';
import { createHelpdeskTicket, listHelpdeskTickets } from '@/lib/saasHelpdesk';
import { supabase } from '@/lib/supabaseClient';
import { getCurrentAppId } from '@/lib/tenantConfig';
import useWebsiteSettings from '@/hooks/useWebsiteSettings';
import { getValidNamaDesa } from '@/lib/websiteSettings';
import { useAuth } from '@/lib/AuthContext';

export default function HelpdeskKlienAdmin() {
  const appId = getCurrentAppId() || 'default';
  const { settings } = useWebsiteSettings();
  const { user } = useAuth();
  const namaDesa = getValidNamaDesa(settings) || `Desa (${appId})`;

  const [tickets, setTickets] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [sentOk, setSentOk] = useState(false);
  const [openWizard, setOpenWizard] = useState(false);
  const [form, setForm] = useState({
    kategori: 'Teknis Sistem',
    prioritas: 'Normal',
    pelapor_wa: '',
    subjek: '',
    pesan: '',
  });

  const loadTickets = async () => {
    const res = await listHelpdeskTickets(appId);
    setTickets(res.data || []);
  };

  useEffect(() => {
    loadTickets();
    const channel = supabase.channel('helpdesk_klien_' + appId).on('postgres_changes', { event: '*', schema: 'public', table: 'WebsiteSetting' }, () => loadTickets()).subscribe();
    const iv = setInterval(() => loadTickets(), 5000);
    return () => { supabase.removeChannel(channel); clearInterval(iv); };
  }, [appId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    await createHelpdeskTicket({
      tenant_app_id: appId,
      nama_desa: namaDesa,
      pelapor_nama: user?.full_name || user?.email || 'Perangkat Desa',
      pelapor_wa: form.pelapor_wa,
      kategori: form.kategori,
      prioritas: form.prioritas,
      subjek: form.subjek,
      pesan: form.pesan,
    });
    setSubmitting(false);
    setSentOk(true);
    setForm({ kategori: 'Teknis Sistem', prioritas: 'Normal', pelapor_wa: '', subjek: '', pesan: '' });
    loadTickets();
    setTimeout(() => setSentOk(false), 4000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Helpdesk & Bantuan Resmi KELOLA DESA</h1>
          <p className="text-sm text-slate-500 mt-0.5">Kirim kendala teknis, permintaan penyesuaian, atau konsultasi langsung ke tim Pusat KELOLA DESA.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setOpenWizard(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shadow-sm">
            Wizard Setup Awal Desa
          </button>
          <button type="button" onClick={loadTickets} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50">
          <RefreshCw className="w-3.5 h-3.5" /> Segarkan Status
        </button>
        </div>
      </div>

      
      <HelpdeskKnowledgeBase />

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form onSubmit={handleSubmit} className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3.5 text-xs">
          <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <LifeBuoy className="w-4 h-4 text-blue-600" /> Buat Tiket Bantuan Baru
          </div>
          {sentOk && (
            <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 font-semibold">
              Tiket berhasil terkirim ke Pusat KELOLA DESA dan segera ditangani tim teknis kami.
            </div>
          )}
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Kategori</label>
              <select value={form.kategori} onChange={(e) => setForm({ ...form, kategori: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                <option>Teknis Sistem</option>
                <option>Layanan Surat & QR</option>
                <option>Data Penduduk</option>
                <option>Transparansi APBDes</option>
                <option>Upgrade Paket / Modul</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Prioritas</label>
              <select value={form.prioritas} onChange={(e) => setForm({ ...form, prioritas: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                <option value="Normal">Normal</option>
                <option value="Mendesak">Mendesak</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Nomor WhatsApp Pelapor *</label>
            <input required type="tel" value={form.pelapor_wa} onChange={(e) => setForm({ ...form, pelapor_wa: e.target.value })} placeholder="0812xxx (untuk koordinasi cepat)" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Judul Kendala / Kebutuhan *</label>
            <input required type="text" value={form.subjek} onChange={(e) => setForm({ ...form, subjek: e.target.value })} placeholder="Contoh: Penyesuaian kop surat keterangan usaha" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Detail Penjelasan *</label>
            <textarea required rows={4} value={form.pesan} onChange={(e) => setForm({ ...form, pesan: e.target.value })} placeholder="Jelaskan kendala atau bantuan yang dibutuhkan..." className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
          </div>
          <button type="submit" disabled={submitting} className="w-full py-2.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700 inline-flex items-center justify-center gap-2">
            <Send className="w-3.5 h-3.5" /> {submitting ? 'Mengirim Tiket...' : 'Kirim ke Pusat KELOLA DESA'}
          </button>
        </form>

        <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
          <div className="font-bold text-sm text-slate-900">Riwayat Tiket Bantuan {namaDesa} ({tickets.length})</div>
          {tickets.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500 bg-slate-50 rounded-xl border border-slate-200/70">
              Belum ada tiket bantuan yang dikirim dari instansi ini.
            </div>
          ) : (
            <div className="space-y-3">
              {tickets.map((t) => (
                <div key={t.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/60 text-xs space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900 text-sm">{t.subjek}</span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      t.status === 'Selesai' ? 'bg-emerald-50 text-emerald-700' :
                      t.status === 'Diproses' ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'
                    }`}>
                      {t.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {t.kategori} • Prioritas {t.prioritas} • {t.created_at ? new Date(t.created_at).toLocaleString('id-ID') : '-'}
                  </div>
                  <p className="text-slate-700 whitespace-pre-wrap">{t.pesan}</p>
                  {t.balasan_pusat && (
                    <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-950 space-y-1">
                      <div className="font-bold text-[11px] text-blue-700 flex items-center gap-1">
                        <MessageSquare className="w-3.5 h-3.5" /> Tanggapan Resmi Tim KELOLA DESA:
                      </div>
                      <p className="whitespace-pre-wrap">{t.balasan_pusat}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
