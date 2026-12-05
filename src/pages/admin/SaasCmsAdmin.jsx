import React, { useState, useEffect } from 'react';
import { Save, RotateCcw, Plus, Trash2, CheckCircle2, Globe } from 'lucide-react';
import { DEFAULT_SAAS_CMS, getSaasCmsConfig, saveSaasCmsConfig } from '@/lib/saasCmsConfig';

export default function SaasCmsAdmin() {
  const [config, setConfig] = useState(DEFAULT_SAAS_CMS);
  const [rowId, setRowId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    getSaasCmsConfig().then((res) => {
      setConfig(res.data);
      setRowId(res.rowId);
    });
  }, []);

  const handlePackageChange = (idx, field, value) => {
    const next = [...config.packages];
    next[idx] = { ...next[idx], [field]: value };
    setConfig({ ...config, packages: next });
  };

  const handlePatchChange = (idx, field, value) => {
    const next = [...config.patch_notes];
    next[idx] = { ...next[idx], [field]: value };
    setConfig({ ...config, patch_notes: next });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    const res = await saveSaasCmsConfig(config, rowId);
    if (res?.data?.id) setRowId(res.data.id);
    setSaving(false);
    setSavedToast(true);
    setTimeout(() => setSavedToast(false), 3000);
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Pengaturan Halaman Depan Official</h1>
          <p className="text-sm text-slate-500 mt-0.5">Ubah harga paket, nomor WhatsApp penjualan, dan riwayat rilis tanpa menyentuh kode.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setConfig(DEFAULT_SAAS_CMS)} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50">
            <RotateCcw className="w-3.5 h-3.5" /> Reset Default
          </button>
          <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shadow-sm">
            <Save className="w-4 h-4" /> {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
          </button>
        </div>
      </div>

      {savedToast && (
        <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs font-semibold text-blue-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-blue-600" /> Konfigurasi Halaman Depan Official berhasil disimpan dan langsung aktif!
        </div>
      )}

      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm grid md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Nomor WhatsApp Tujuan Penjualan (Format 628xxx)</label>
          <input type="text" value={config.whatsapp_number} onChange={(e) => setConfig({ ...config, whatsapp_number: e.target.value })} className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl" />
        </div>
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1">Badge Utama Hero Section</label>
          <input type="text" value={config.hero_badge} onChange={(e) => setConfig({ ...config, hero_badge: e.target.value })} className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-xl" />
        </div>
      </div>

      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
        <h2 className="text-base font-bold text-slate-900">Pengaturan Harga & Keterangan 4 Paket Layanan</h2>
        <div className="grid md:grid-cols-2 gap-4">
          {config.packages.map((pkg, idx) => (
            <div key={pkg.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5 text-xs">
              <div className="font-bold text-blue-700 uppercase">{pkg.name} ({pkg.id})</div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Harga Tampil</label>
                  <input type="text" value={pkg.price} onChange={(e) => handlePackageChange(idx, 'price', e.target.value)} className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg" />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Periode / Keterangan</label>
                  <input type="text" value={pkg.period} onChange={(e) => handlePackageChange(idx, 'period', e.target.value)} className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg" />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Deskripsi Singkat</label>
                <input type="text" value={pkg.desc} onChange={(e) => handlePackageChange(idx, 'desc', e.target.value)} className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Riwayat Rilis Sistem (Patch Notes)</h2>
          <button
            type="button"
            onClick={() => setConfig({ ...config, patch_notes: [{ version: 'v1.7', date: 'Des 2026', title: 'Pembaruan Baru', desc: '' }, ...config.patch_notes] })}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold hover:bg-blue-100"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Rilis
          </button>
        </div>
        <div className="space-y-2.5">
          {config.patch_notes.map((note, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-xl border border-slate-200/80 text-xs">
              <input type="text" value={note.version} onChange={(e) => handlePatchChange(idx, 'version', e.target.value)} className="col-span-2 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg font-bold" />
              <input type="text" value={note.date} onChange={(e) => handlePatchChange(idx, 'date', e.target.value)} className="col-span-2 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg" />
              <input type="text" value={note.title} onChange={(e) => handlePatchChange(idx, 'title', e.target.value)} className="col-span-7 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg" />
              <button type="button" onClick={() => setConfig({ ...config, patch_notes: config.patch_notes.filter((_, i) => i !== idx) })} className="col-span-1 flex justify-center text-slate-400 hover:text-rose-600">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
