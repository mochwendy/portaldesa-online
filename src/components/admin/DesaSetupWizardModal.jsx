import React, { useState } from 'react';
import {
  Sparkles, CheckCircle2, ArrowRight, ArrowLeft,
  Building2, Users, FileText, Globe, X
} from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { getCurrentAppId } from '@/lib/tenantConfig';

export default function DesaSetupWizardModal({ open, onClose, initialSettings = {}, onSaved }) {
  const appId = getCurrentAppId() || 'default';
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    nama_desa: initialSettings?.nama_desa || '',
    kecamatan: initialSettings?.kecamatan || '',
    alamat_kantor: initialSettings?.alamat_kantor || '',
    email_desa: initialSettings?.email_desa || '',
    nama_kades: initialSettings?.nama_kades || '',
    nama_sekdes: initialSettings?.nama_sekdes || '',
    perangkat_nama: '',
    perangkat_jabatan: 'Sekretaris Desa',
    wa_layanan: initialSettings?.wa_layanan || '',
  });

  if (!open) return null;

  const handleFinish = async () => {
    setSaving(true);
    const merged = {
      ...initialSettings,
      app_id: appId,
      nama_desa: form.nama_desa,
      kecamatan: form.kecamatan,
      alamat_kantor: form.alamat_kantor,
      email_desa: form.email_desa,
      nama_kades: form.nama_kades,
      nama_sekdes: form.nama_sekdes,
      wa_layanan: form.wa_layanan,
      setup_completed: true,
    };

    const { data: existing } = await supabase
      .from('WebsiteSetting')
      .select('id, data')
      .eq('data->>app_id', appId)
      .limit(1)
      .maybeSingle();

    if (existing?.id) {
      // Preserve existing active_modules during wizard setup
      const existingData = existing.data || {};
      const mergedData = { ...existingData, ...merged };
      await supabase
        .from('WebsiteSetting')
        .update({ data: mergedData })
        .eq('id', existing.id);
    } else {
      await supabase
        .from('WebsiteSetting')
        .insert({ id: crypto.randomUUID(), data: merged });
    }

    if (form.perangkat_nama.trim()) {
      await supabase.from('PerangkatDesa').insert({
        app_id: appId,
        nama: form.perangkat_nama.trim(),
        jabatan: form.perangkat_jabatan,
        data: { app_id: appId, nama: form.perangkat_nama.trim(), jabatan: form.perangkat_jabatan, status: 'Aktif' },
      });
    }

    localStorage.setItem(`simdesta_wizard_done_${appId}`, '1');
    setSaving(false);
    if (onSaved) onSaved(merged);
    onClose();
  };
  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden text-xs">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-blue-50/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center"><Sparkles className="w-4 h-4" /></div>
            <div>
              <h3 className="font-bold text-sm text-slate-900">Wizard Setup Awal Portal Desa</h3>
              <p className="text-[11px] text-slate-600">Langkah {step} dari 4 • Lengkapi identitas dasar agar portal warga siap digunakan</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-200/70"><X className="w-4 h-4" /></button>
        </div>

        <div className="grid grid-cols-4 border-b border-slate-100 bg-white text-[11px] font-semibold">
          {[
            { n: 1, label: '1. Profil & Kop', icon: Building2 },
            { n: 2, label: '2. Perangkat Inti', icon: Users },
            { n: 3, label: '3. Layanan & WA', icon: FileText },
            { n: 4, label: '4. Siap Tayang', icon: Globe },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.n} className={`py-2.5 px-3 flex items-center justify-center gap-1.5 border-b-2 ${step === s.n ? 'border-blue-600 text-blue-600 bg-blue-50/40' : 'border-transparent text-slate-400'}`}>
                <Icon className="w-3.5 h-3.5" /> <span className="hidden sm:inline">{s.label}</span>
              </div>
            );
          })}
        </div>

        <div className="p-6 space-y-4">
          {step === 1 && (
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Desa Resmi *</label>
                <input type="text" value={form.nama_desa} onChange={(e) => setForm({ ...form, nama_desa: e.target.value })} placeholder="Desa Kertamulya" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Kecamatan & Kabupaten</label>
                <input type="text" value={form.kecamatan} onChange={(e) => setForm({ ...form, kecamatan: e.target.value })} placeholder="Kec. Padalarang, Kab. Bandung Barat" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-700 mb-1">Alamat Lengkap Kantor Desa</label>
                <input type="text" value={form.alamat_kantor} onChange={(e) => setForm({ ...form, alamat_kantor: e.target.value })} placeholder="Jl. Raya Tagog No. 12..." className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Kepala Desa</label>
                <input type="text" value={form.nama_kades} onChange={(e) => setForm({ ...form, nama_kades: e.target.value })} placeholder="H. Ahmad Suryana" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Sekretaris Desa</label>
                <input type="text" value={form.nama_sekdes} onChange={(e) => setForm({ ...form, nama_sekdes: e.target.value })} placeholder="Budi Santoso, S.IP" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Perangkat Desa Pertama</label>
                <input type="text" value={form.perangkat_nama} onChange={(e) => setForm({ ...form, perangkat_nama: e.target.value })} placeholder="Contoh: Rina Marlina" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Jabatan</label>
                <input type="text" value={form.perangkat_jabatan} onChange={(e) => setForm({ ...form, perangkat_jabatan: e.target.value })} placeholder="Kasi Pelayanan / Kaur Umum" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nomor WhatsApp Pusat Layanan Desa</label>
                <input type="tel" value={form.wa_layanan} onChange={(e) => setForm({ ...form, wa_layanan: e.target.value })} placeholder="0812xxxxxxxx" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email Resmi Pemerintahan Desa</label>
                <input type="email" value={form.email_desa} onChange={(e) => setForm({ ...form, email_desa: e.target.value })} placeholder="pemdes@namadesa.desa.id" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5">
              <div className="font-bold text-slate-900">Ringkasan Konfigurasi Awal Portal Desa</div>
              <div>Nama Desa: <strong>{form.nama_desa || '-'}</strong></div>
              <div>Alamat Kantor: <strong>{form.alamat_kantor || '-'}</strong></div>
              <div>Kepala Desa: <strong>{form.nama_kades || '-'}</strong> • Sekdes: <strong>{form.nama_sekdes || '-'}</strong></div>
              <div>WhatsApp Layanan: <strong>{form.wa_layanan || '-'}</strong></div>
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-slate-100">
            <button type="button" disabled={step === 1} onClick={() => setStep((s) => s - 1)} className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600 disabled:opacity-40">
              <ArrowLeft className="w-3.5 h-3.5" /> Sebelumnya
            </button>
            {step < 4 ? (
              <button type="button" onClick={() => setStep((s) => s + 1)} className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700">
                Lanjut <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button type="button" disabled={saving} onClick={handleFinish} className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700">
                <CheckCircle2 className="w-4 h-4" /> {saving ? 'Menyimpan...' : 'Simpan & Selesaikan Setup'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
