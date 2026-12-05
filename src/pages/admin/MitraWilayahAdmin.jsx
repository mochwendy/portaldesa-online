import React, { useState, useEffect } from 'react';
import {
  Handshake, Plus, Trash2, ExternalLink, MapPin,
  CheckCircle2, Users, Percent, Search
} from 'lucide-react';
import { listSaasPartners, saveSaasPartner, deleteSaasPartner } from '@/lib/saasPartners';

const EMPTY_FORM = {
  nama_mitra: '',
  pic_nama: '',
  whatsapp: '',
  wilayah_cakupan: '',
  kode_referral: '',
  persen_komisi: '15',
  desa_binaan: '0',
  status: 'Aktif',
  catatan: '',
};

export default function MitraWilayahAdmin() {
  const [partners, setPartners] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = async () => {
    const res = await listSaasPartners();
    setPartners(res.data || []);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await saveSaasPartner(form, editingId);
    setForm(EMPTY_FORM);
    setEditingId(null);
    setShowForm(false);
    loadData();
  };

  const handleEdit = (item) => {
    setForm({ ...EMPTY_FORM, ...item });
    setEditingId(item.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Hapus data mitra wilayah ini?')) return;
    await deleteSaasPartner(id);
    loadData();
  };

  const filtered = partners.filter((p) => {
    const q = searchQuery.toLowerCase();
    return (
      !q ||
      (p.nama_mitra || '').toLowerCase().includes(q) ||
      (p.pic_nama || '').toLowerCase().includes(q) ||
      (p.wilayah_cakupan || '').toLowerCase().includes(q) ||
      (p.kode_referral || '').toLowerCase().includes(q)
    );
  });

  const totalDesaBinaan = partners.reduce((acc, p) => acc + (parseInt(p.desa_binaan, 10) || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Manajemen Mitra Wilayah</h1>
          <p className="text-sm text-slate-500 mt-0.5">Kelola jaringan mitra penjualan, cakupan kabupaten/provinsi, kode referral, dan komisi daerah.</p>
        </div>
        <button
          type="button"
          onClick={() => { setForm(EMPTY_FORM); setEditingId(null); setShowForm((v) => !v); }}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shadow-sm"
        >
          <Plus className="w-4 h-4" /> {showForm ? 'Tutup Form' : 'Tambah Mitra Wilayah'}
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Mitra Wilayah', val: partners.length, icon: Handshake, color: 'text-slate-700 bg-slate-100' },
          { label: 'Mitra Status Aktif', val: partners.filter((p) => p.status === 'Aktif').length, icon: CheckCircle2, color: 'text-blue-600 bg-blue-50' },
          { label: 'Total Desa Binaan', val: totalDesaBinaan, icon: Users, color: 'text-emerald-600 bg-emerald-50' },
          { label: 'Cakupan Daerah', val: new Set(partners.map((p) => p.wilayah_cakupan).filter(Boolean)).size, icon: MapPin, color: 'text-amber-600 bg-amber-50' },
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
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-5 rounded-2xl border border-blue-200 shadow-sm space-y-4 text-xs">
          <div className="font-bold text-sm text-slate-900">{editingId ? 'Edit Data Mitra Wilayah' : 'Registrasi Mitra Wilayah Baru'}</div>
          <div className="grid md:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nama Mitra / Perusahaan / Lembaga *</label>
              <input required type="text" value={form.nama_mitra} onChange={(e) => setForm({ ...form, nama_mitra: e.target.value })} placeholder="CV Mitra Digital Nusantara" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nama PIC / Koordinator Wilayah *</label>
              <input required type="text" value={form.pic_nama} onChange={(e) => setForm({ ...form, pic_nama: e.target.value })} placeholder="Hendra Wijaya" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nomor WhatsApp PIC *</label>
              <input required type="tel" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} placeholder="0812xxx" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Wilayah Cakupan (Kabupaten / Provinsi) *</label>
              <input required type="text" value={form.wilayah_cakupan} onChange={(e) => setForm({ ...form, wilayah_cakupan: e.target.value })} placeholder="Kabupaten Bandung Barat, Jawa Barat" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Kode Referral Mitra</label>
              <input type="text" value={form.kode_referral} onChange={(e) => setForm({ ...form, kode_referral: e.target.value.toUpperCase() })} placeholder="MTR-KBB01" className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono uppercase" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Skema Komisi / Bagi Hasil (%)</label>
              <input type="number" value={form.persen_komisi} onChange={(e) => setForm({ ...form, persen_komisi: e.target.value })} placeholder="15" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Jumlah Desa Binaan Aktif</label>
              <input type="number" value={form.desa_binaan} onChange={(e) => setForm({ ...form, desa_binaan: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Status Kemitraan</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                <option value="Aktif">Aktif</option>
                <option value="Calon Mitra">Calon Mitra</option>
                <option value="Nonaktif">Nonaktif</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Catatan Kemitraan</label>
              <input type="text" value={form.catatan} onChange={(e) => setForm({ ...form, catatan: e.target.value })} placeholder="Target 20 desa Q1 2027..." className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold">Batal</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700">Simpan Data Mitra</button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
          <span className="font-bold text-xs text-slate-700">Daftar Mitra Penjualan & Pendampingan Daerah</span>
          <div className="relative w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Cari mitra, wilayah, kode..." className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-xl" />
          </div>
        </div>
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">Belum ada data mitra wilayah yang terdaftar.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-3 px-4">Mitra & PIC</th>
                  <th className="py-3 px-4">Wilayah Cakupan</th>
                  <th className="py-3 px-4">Referral & Komisi</th>
                  <th className="py-3 px-4">Desa Binaan & Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((item) => {
                  const waClean = String(item.whatsapp || '').replace(/^0/, '62').replace(/\D/g, '');
                  const msg = encodeURIComponent(`Halo Bapak/Ibu ${item.pic_nama} (${item.nama_mitra}), koordinasi kemitraan SIMDESTA PT Cinta Karya Kita untuk wilayah ${item.wilayah_cakupan}.`);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{item.nama_mitra || item.pic_nama || item.whatsapp}</div>
                        {item.kategori_mitra && <span className="inline-block mt-1 mb-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200">{item.kategori_mitra}</span>}
                        <div className="text-slate-600">{item.pic_nama}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{item.whatsapp}{item.email ? ` • ${item.email}` : ''}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">{item.wilayah_cakupan || '-'}</span>
                        <div className="text-slate-600 mt-1">{item.kabupaten}{item.provinsi ? `, ${item.provinsi}` : ''}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-mono font-bold text-blue-600 block">{item.kode_referral || '-'}</span>
                        <button type="button" onClick={() => navigator.clipboard?.writeText(`https://kelola-desa.id/?ref=${item.kode_referral}`)} className="mt-1 text-[10px] px-2 py-0.5 rounded border border-slate-200 text-slate-600 hover:bg-slate-50">Salin Link Referral</button>
                        <span className="text-slate-500 flex items-center gap-1 mt-1"><Percent className="w-3 h-3" /> Komisi {item.persen_komisi || 0}%</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{item.desa_binaan || 0} Desa</div>
                        {item.desa_binaan_list && <div className="text-[11px] text-slate-500">{item.desa_binaan_list}</div>}
                        <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${item.status === 'Aktif' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                          {item.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                        <button type="button" onClick={() => handleEdit(item)} className="px-2.5 py-1.5 rounded-xl border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50">Edit</button>
                        {waClean && (
                          <a href={`https://wa.me{waClean}?text=${msg}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700">
                            WA <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                        <button type="button" onClick={() => handleDelete(item.id)} className="p-1.5 rounded-xl border border-slate-200 text-slate-500 hover:text-rose-600">
                          <Trash2 className="w-3.5 h-3.5" />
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
