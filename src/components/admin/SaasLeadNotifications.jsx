import React, { useState, useEffect } from 'react';
import { Bell, CheckCircle2, Clock, ExternalLink } from 'lucide-react';
import { listSaasLeads, updateSaasLeadStatus } from '@/lib/saasLeads';

export default function SaasLeadNotifications() {
  const [leads, setLeads] = useState([]);
  const [open, setOpen] = useState(false);

  const load = async () => {
    const res = await listSaasLeads();
    setLeads(res.data || []);
  };

  useEffect(() => {
    load();
    const timer = setInterval(load, 20000);
    window.addEventListener('simdesta_saas_leads_updated', load);
    return () => {
      clearInterval(timer);
      window.removeEventListener('simdesta_saas_leads_updated', load);
    };
  }, []);

  const newCount = leads.filter((l) => l.status === 'Baru').length;

  const handleQuickMark = async (lead) => {
    await updateSaasLeadStatus(lead.id, lead, 'Dihubungi');
    load();
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 transition-colors"
        title="Notifikasi Permohonan Demo & Mitra"
      >
        <Bell className="w-5 h-5" />
        {newCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-[20px] h-5 px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center shadow-sm">
            {newCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between bg-slate-50">
            <span className="font-bold text-xs text-slate-900">Permohonan Demo & Mitra ({leads.length})</span>
            <span className="text-[11px] font-semibold text-blue-600">{newCount} Baru</span>
          </div>
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {leads.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">Belum ada pengajuan demo atau mitra masuk.</div>
            ) : (
              leads.slice(0, 8).map((lead) => (
                <div key={lead.id} className="p-3.5 text-xs hover:bg-slate-50 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{lead.nama}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                      lead.status === 'Baru' ? 'bg-rose-50 text-rose-700 border border-rose-200' :
                      lead.status === 'Dihubungi' ? 'bg-amber-50 text-amber-700 border border-amber-200' :
                      'bg-blue-50 text-blue-700 border border-blue-200'
                    }`}>
                      {lead.status}
                    </span>
                  </div>
                  <div className="text-slate-600">
                    {lead.jenis === 'demo' ? `Demo: ${lead.wilayah} • Paket ${String(lead.paket || '').toUpperCase()}` : `Mitra Wilayah: ${lead.wilayah}`}
                  </div>
                  {lead.catatan && <div className="text-[11px] text-slate-500 italic">"{lead.catatan}"</div>}
                  <div className="flex items-center justify-between pt-1">
                    <a
                      href={`https://wa.me{String(lead.whatsapp || '').replace(/^0/, '62').replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-blue-600 font-semibold hover:underline"
                    >
                      WA: {lead.whatsapp} <ExternalLink className="w-3 h-3" />
                    </a>
                    {lead.status === 'Baru' && (
                      <button type="button" onClick={() => handleQuickMark(lead)} className="inline-flex items-center gap-1 text-[11px] text-slate-600 hover:text-blue-600 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Tandai Dihubungi
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 text-center">
            <a href="/admin/permohonan-saas" onClick={() => setOpen(false)} className="text-xs font-semibold text-blue-600 hover:underline">
              Kelola Semua di Kendali Pusat
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
