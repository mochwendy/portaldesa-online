import React, { useState, useEffect } from 'react';
import {
  Plus, Trash2, ExternalLink, CheckCircle2,
  AlertTriangle, Server, Building2, Printer, FileText
} from 'lucide-react';
import { listSaasLicenses, saveSaasLicense, deleteSaasLicense } from '@/lib/saasLicenses';
import { supabase } from '@/lib/supabaseClient';

const DEFAULT_PAID_INFRA_ITEMS = (item) => [
  item.model === 'On-Premise (Server Mandiri Instansi)'
    ? 'Infrastruktur Server: Server Mandiri Milik Instansi (Tanpa Tagihan Hosting Tahunan PT CKK)'
    : item.model === 'On-Premise (Hosting PT CKK)'
    ? 'Infrastruktur Server: Dedicated / Cloud Hosting PT Cinta Karya Kita (Layanan 1 Tahun — Perpanjangan Hosting, Domain & SSL di Tahun Berikutnya)'
    : 'Infrastruktur Server: Cloud Hosting Terkelola Resmi PT Cinta Karya Kita',
  'Domain Resmi: Registrasi / Integrasi Domain (*.desa.id atau Subdomain kelola-desa.id)',
  'Keamanan Koneksi: Sertifikat Keamanan SSL / HTTPS Aktif (Enkripsi End-to-End)',
  'Implementasi & Pendampingan: Konfigurasi Awal, Bimbingan Teknis & Garansi Pemeliharaan',
];

const PACKAGE_MODULE_DETAILS = {
  Basic: [
    '1. Dashboard Eksekutif & Statistik Desa',
    '2. Manajemen Data Penduduk & Kartu Keluarga (KK)',
    '3. Portal Berita & Informasi Publik Desa',
    '4. Direktori Struktur & Perangkat Desa',
    '5. Pengumuman & Agenda Resmi Desa',
    '6. Profil Wilayah, Sejarah & Visi Misi Desa',
    '7. Pengaturan Identitas & Portal Publik Dasar',
  ],
  Medium: [
    '1. Seluruh 7 Modul Paket Basic',
    '8. Layanan Surat Keterangan Online & Verifikasi QR Code',
    '9. Transparansi APBDes & Baliho Anggaran Digital',
    '10. Rekap Usulan Musdus & Realisasi Pembangunan',
    '11. Aspirasi & Pengaduan Warga Berfoto',
    '12. Etalase UMKM, BUMDes & Kontak Darurat Desa',
    '13. Manajemen Bansos & Notifikasi WhatsApp Gateway',
  ],
  Premium: [
    '1. Seluruh 12 Modul Paket Medium',
    '13. Monitoring Realisasi Fisik & Foto Progres 0-100%',
    '14. Integrasi WhatsApp Gateway Notifikasi Otomatis',
    '15. Manajemen Menu Navigasi & Halaman Kustom Portal',
    '16. Kontrol Hak Akses 7 Grup Perangkat Desa (RBAC)',
    '17. Manajemen Akun Perangkat & Operator Desa',
    '18. Dukungan Prioritas & Pembaruan Sistem Penuh',
  ],
  'On-Premise': [
    '1. Lisensi Penuh 18 Modul KELOLA DESA (Back Office & Portal Warga)',
    '2. Instalasi & Konfigurasi Server Mandiri Instansi',
    '3. Integrasi Kode Wilayah Kemendagri & Domain Resmi',
    '4. Bimbingan Teknis (Bimtek) Perangkat Desa & Transfer Pengetahuan',
  ],
};

const EMPTY_FORM = {
  kode_wilayah: '',
  nama_instansi: '',
  pic_nama: '',
  pic_whatsapp: '',
  model: 'Cloud Official',
  paket: 'Medium',
  nomor_lisensi: '',
  nomor_invoice: '',
  tgl_mulai: new Date().toISOString().slice(0, 10),
  tgl_jatuh_tempo: new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10),
  tgl_bayar: new Date().toISOString().slice(0, 10),
  metode_bayar: 'Transfer Bank',
  nilai_kontrak: '',
  status_bayar: 'Lunas',
  dokumen_url: '',
  catatan_transaksi: '',
  custom_items: [],
};

export default function TagihanLisensiAdmin() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [invoiceItem, setInvoiceItem] = useState(null);
  const [tenants, setTenants] = useState([]);

  const loadData = async () => {
    const res = await listSaasLicenses();
    setItems(res.data || []);
    const { data } = await supabase.from('WebsiteSetting').select('*').eq('data->>app_id', 'tenant_settings');
    // fallback: all settings to find by app_id
    const { data: all } = await supabase.from('WebsiteSetting').select('*');
    const list = (all || []).map((r) => ({ app_id: r.app_id || r.data?.app_id, ...(r.data || {}) }));
    setTenants(list);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await saveSaasLicense(form, editingId);
    setForm(EMPTY_FORM);
    setEditingId(null);
    setShowForm(false);
    loadData();
  };

  const handleEdit = (item) => {
    setForm({
      ...EMPTY_FORM,
      ...item,
      custom_items: Array.isArray(item.custom_items) ? item.custom_items : [],
    });
    setEditingId(item.id);
    setShowForm(true);
  };

  const handleCreateRenewal = (item) => {
    const baseEnd = item.tgl_jatuh_tempo ? new Date(item.tgl_jatuh_tempo) : new Date();
    const nextStart = baseEnd.toISOString().slice(0, 10);
    const nextEnd = new Date(baseEnd.getTime() + 365 * 86400000).toISOString().slice(0, 10);
    const nextYear = nextEnd.slice(0, 4);
    const isOnPremHost = item.model === 'On-Premise (Hosting PT CKK)';

    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      kode_wilayah: item.kode_wilayah,
      nama_instansi: item.nama_instansi,
      pic_nama: item.pic_nama || '',
      pic_whatsapp: item.pic_whatsapp || '',
      model: item.model,
      paket: item.paket,
      nomor_lisensi: item.nomor_lisensi || '',
      nomor_invoice: `INV/CKK/${nextYear}/${String(item.kode_wilayah || '').slice(-4)}`,
      tgl_mulai: nextStart,
      tgl_jatuh_tempo: nextEnd,
      tgl_bayar: '',
      metode_bayar: 'Transfer Bank',
      nilai_kontrak: '',
      status_bayar: 'Menunggu Pembayaran',
      dokumen_url: '',
      catatan_transaksi: isOnPremHost
        ? `Tagihan perpanjangan tahunan Server Hosting, Domain Resmi & Sertifikat SSL untuk lisensi On-Premise ${item.nama_instansi}.`
        : `Tagihan perpanjangan layanan tahunan KELOLA DESA Paket ${item.paket}.`,
      custom_items: isOnPremHost
        ? [{ nama: 'Perpanjangan Tahunan Server Hosting, Domain (*.desa.id) & SSL', harga: '' }]
        : [],
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Hapus data kontrak/lisensi ini?')) return;
    await deleteSaasLicense(id);
    loadData();
  };

  const now = Date.now();
  const soonCount = items.filter((i) => {
    if (!i.tgl_jatuh_tempo) return false;
    const diffDays = (new Date(i.tgl_jatuh_tempo).getTime() - now) / 86400000;
    return diffDays >= 0 && diffDays <= 30;
  }).length;
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Tagihan, Kontrak & Lisensi</h1>
          <p className="text-sm text-slate-500 mt-0.5">Kelola masa aktif berlangganan, catatan transaksi, dokumen SPK, dan cetak Invoice/Kuitansi resmi.</p>
        </div>
        <button type="button" onClick={() => { setForm(EMPTY_FORM); setEditingId(null); setShowForm((v) => !v); }} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shadow-sm">
          <Plus className="w-4 h-4" /> {showForm ? 'Tutup Form' : 'Tambah Kontrak / Lisensi'}
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 print:hidden">
        {[
          { label: 'Total Kontrak Klien', val: items.length, icon: Building2, color: 'text-slate-700 bg-slate-100' },
          { label: 'Status Lunas / Aktif', val: items.filter((i) => i.status_bayar === 'Lunas').length, icon: CheckCircle2, color: 'text-blue-600 bg-blue-50' },
          { label: 'Jatuh Tempo ≤ 30 Hari', val: soonCount, icon: AlertTriangle, color: 'text-amber-600 bg-amber-50' },
          { label: 'Instalasi On-Premise', val: items.filter((i) => String(i.model || '').startsWith('On-Premise')).length, icon: Server, color: 'text-emerald-600 bg-emerald-50' },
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

      {invoiceItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-8 shadow-2xl space-y-4 text-xs text-slate-800 print:shadow-none print:max-w-full">
            <div className="flex items-center justify-between border-b-2 border-slate-900 pb-4">
              <div className="flex items-center gap-3">
                <img src="/logo-pt-ckk.jpeg" alt="PT CKK" className="h-11 w-auto object-contain" />
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">PT CINTA KARYA KITA</h2>
                  <p className="text-[11px] text-slate-500">Official Platform KELOLA DESA • kelola-desa.id</p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-base font-extrabold uppercase tracking-wider text-blue-700 block">
                  {invoiceItem.status_bayar === 'Lunas' ? 'KUITANSI / INVOICE LUNAS' : 'INVOICE TAGIHAN'}
                </span>
                <span className="font-mono text-[11px] text-slate-600">{invoiceItem.nomor_invoice || `INV-${invoiceItem.nomor_lisensi || invoiceItem.kode_wilayah}`}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Ditagihkan Kepada</span>
                <div className="font-bold text-sm text-slate-900 mt-0.5">{invoiceItem.nama_instansi}</div>
                <div className="font-mono text-blue-600">Kode Kemendagri: {invoiceItem.kode_wilayah}</div>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold uppercase text-slate-400 block">Detail Lisensi & Pembayaran</span>
                <div className="font-mono font-bold text-slate-900 mt-0.5">{invoiceItem.nomor_lisensi || '-'}</div>
                <div className="text-slate-600">Tgl Bayar: {invoiceItem.tgl_bayar || invoiceItem.tgl_mulai} ({invoiceItem.metode_bayar || 'Transfer'})</div>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 space-y-3">
              <div className="flex justify-between items-start font-bold text-slate-900 border-b border-slate-100 pb-2">
                <div>
                  <span>Implementasi Sistem Informasi Desa KELOLA DESA — Paket {invoiceItem.paket} ({invoiceItem.model})</span>
                  <span className="block text-[11px] font-normal text-slate-500 mt-0.5">
                    Masa Berlaku: <strong>{invoiceItem.tgl_mulai}</strong> s/d <strong>{invoiceItem.tgl_jatuh_tempo}</strong>
                  </span>
                </div>
                <span className="text-sm shrink-0">{invoiceItem.nilai_kontrak || '-'}</span>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-blue-700 block mb-1">1. Item Default Infrastruktur, Domain & Keamanan (Termasuk):</span>
                <ul className="space-y-1 text-[11px] text-slate-700 bg-blue-50/50 p-2.5 rounded-lg border border-blue-100">
                  {DEFAULT_PAID_INFRA_ITEMS(invoiceItem).map((inf) => (
                    <li key={inf} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" />
                      <span>{inf}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase text-slate-500 block mb-1">2. Rincian Item Modul yang Dikembangkan & Diaktifkan:</span>
                <div className="grid sm:grid-cols-2 gap-1 text-[11px] text-slate-700 bg-slate-50 p-2.5 rounded-lg border border-slate-200/70">
                  {(PACKAGE_MODULE_DETAILS[invoiceItem.paket] || PACKAGE_MODULE_DETAILS.Basic).map((m) => (
                    <div key={m}>{m}</div>
                  ))}
                </div>
              </div>

              {Array.isArray(invoiceItem.custom_items) && invoiceItem.custom_items.filter((c) => c.nama).length > 0 && (
                <div>
                  <span className="text-[10px] font-bold uppercase text-emerald-700 block mb-1">3. Item Tambahan / Layanan Kustom:</span>
                  <div className="divide-y divide-slate-100 border border-slate-200/80 rounded-lg text-[11px]">
                    {invoiceItem.custom_items.filter((c) => c.nama).map((c, idx) => (
                      <div key={idx} className="px-3 py-1.5 flex justify-between bg-white">
                        <span className="font-medium text-slate-800">{c.nama}</span>
                        <span className="font-bold text-slate-900">{c.harga || 'Termasuk'}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {invoiceItem.catatan_transaksi && (
                <div className="text-slate-600 pt-1.5 border-t border-slate-100 italic text-[11px]">
                  Catatan Transaksi: {invoiceItem.catatan_transaksi}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2 print:hidden">
              <button type="button" onClick={() => setInvoiceItem(null)} className="px-4 py-2 rounded-xl border border-slate-200 font-semibold text-slate-600">Tutup</button>
              <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700">
                <Printer className="w-4 h-4" /> Cetak / Simpan PDF
              </button>
            </div>
          </div>
        </div>
      )}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white p-5 rounded-2xl border border-blue-200 shadow-sm space-y-4 text-xs print:hidden">
          <div className="font-bold text-sm text-slate-900">{editingId ? 'Edit Kontrak, Transaksi & Dokumen' : 'Catat Kontrak & Transaksi Baru'}</div>
          <div className="grid md:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Kode Kemendagri / Kab *</label>
              <input required type="text" value={form.kode_wilayah} onChange={(e) => setForm({ ...form, kode_wilayah: e.target.value })} placeholder="3217082005" className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nama Desa / Pemerintah Kabupaten *</label>
              <input required type="text" value={form.nama_instansi} onChange={(e) => setForm({ ...form, nama_instansi: e.target.value })} placeholder="Desa Tagog Apu" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nomor Lisensi Resmi</label>
              <input type="text" value={form.nomor_lisensi} onChange={(e) => setForm({ ...form, nomor_lisensi: e.target.value })} placeholder="SMD-OP-2026-2005" className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nomor Invoice / Kuitansi</label>
              <input type="text" value={form.nomor_invoice} onChange={(e) => setForm({ ...form, nomor_invoice: e.target.value })} placeholder="INV/CKK/2026/001" className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Model Implementasi</label>
              <select value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                <option value="Cloud Official">Cloud Official (kelola-desa.id)</option>
                <option value="On-Premise (Hosting PT CKK)">On-Premise (Include Hosting, Domain & SSL PT CKK — 1 Tahun)</option>
                <option value="On-Premise (Server Mandiri Instansi)">On-Premise (Server Mandiri Milik Desa / Kab)</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Paket Layanan</label>
              <select value={form.paket} onChange={(e) => setForm({ ...form, paket: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                <option value="Basic">Paket Basic (7 Modul)</option>
                <option value="Medium">Paket Reguler (13 Modul)</option>
                <option value="Premium">Paket Premium (18 Modul)</option>
                <option value="On-Premise">Lisensi On-Premise Lengkap</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nilai Kontrak / Transaksi</label>
              <input type="text" value={form.nilai_kontrak} onChange={(e) => setForm({ ...form, nilai_kontrak: e.target.value })} placeholder="Rp 14.500.000" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Metode & Tanggal Bayar</label>
              <div className="grid grid-cols-2 gap-1.5">
                <input type="text" value={form.metode_bayar} onChange={(e) => setForm({ ...form, metode_bayar: e.target.value })} placeholder="Transfer Bank" className="w-full px-2.5 py-2 border border-slate-200 rounded-xl" />
                <input type="date" value={form.tgl_bayar} onChange={(e) => setForm({ ...form, tgl_bayar: e.target.value })} className="w-full px-2.5 py-2 border border-slate-200 rounded-xl" />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Status Pembayaran</label>
              <select value={form.status_bayar} onChange={(e) => setForm({ ...form, status_bayar: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                <option value="Lunas">Lunas</option>
                <option value="Menunggu Pembayaran">Menunggu Pembayaran</option>
                <option value="Termin / DP">Termin / DP</option>
                <option value="Kedaluwarsa">Kedaluwarsa</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Masa Berlaku (Mulai s/d Jatuh Tempo)</label>
              <div className="grid grid-cols-2 gap-1.5">
                <input type="date" value={form.tgl_mulai} onChange={(e) => setForm({ ...form, tgl_mulai: e.target.value })} className="w-full px-2.5 py-2 border border-slate-200 rounded-xl" />
                <input type="date" value={form.tgl_jatuh_tempo} onChange={(e) => setForm({ ...form, tgl_jatuh_tempo: e.target.value })} className="w-full px-2.5 py-2 border border-slate-200 rounded-xl" />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nama PIC & WhatsApp</label>
              <div className="grid grid-cols-2 gap-1.5">
                <input type="text" value={form.pic_nama} onChange={(e) => setForm({ ...form, pic_nama: e.target.value })} placeholder="Nama PIC" className="w-full px-2.5 py-2 border border-slate-200 rounded-xl" />
                <input type="tel" value={form.pic_whatsapp} onChange={(e) => setForm({ ...form, pic_whatsapp: e.target.value })} placeholder="0812xxx" className="w-full px-2.5 py-2 border border-slate-200 rounded-xl" />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Link Dokumen SPK / Bukti Transfer</label>
              <input type="url" value={form.dokumen_url} onChange={(e) => setForm({ ...form, dokumen_url: e.target.value })} placeholder="https://google.com..." className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div className="md:col-span-3 space-y-2 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <label className="block font-semibold text-slate-700">Item Tambahan / Layanan Kustom (Di Luar Paket Default)</label>
                <button type="button" onClick={() => setForm({ ...form, custom_items: [...(form.custom_items || []), { nama: '', harga: '' }] })} className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-semibold hover:bg-blue-100">
                  <Plus className="w-3 h-3" /> Tambah Item Kustom
                </button>
              </div>
              {(form.custom_items || []).map((ci, idx) => (
                <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                  <input type="text" value={ci.nama} onChange={(e) => { const next = [...form.custom_items]; next[idx] = { ...next[idx], nama: e.target.value }; setForm({ ...form, custom_items: next }); }} placeholder="Contoh: Integrasi WhatsApp Gateway / Server Lokal" className="col-span-7 px-3 py-1.5 border border-slate-200 rounded-xl" />
                  <input type="text" value={ci.harga} onChange={(e) => { const next = [...form.custom_items]; next[idx] = { ...next[idx], harga: e.target.value }; setForm({ ...form, custom_items: next }); }} placeholder="Contoh: Rp 2.500.000 / Termasuk" className="col-span-4 px-3 py-1.5 border border-slate-200 rounded-xl" />
                  <button type="button" onClick={() => setForm({ ...form, custom_items: form.custom_items.filter((_, i) => i !== idx) })} className="col-span-1 flex justify-center text-slate-400 hover:text-rose-600"><Trash2 className="w-4 h-4" /></button>
                </div>
              ))}
            </div>
            <div className="md:col-span-3">
              <label className="block font-semibold text-slate-700 mb-1">Catatan Transaksi, SPK & Rincian Pembayaran</label>
              <textarea rows={2} value={form.catatan_transaksi} onChange={(e) => setForm({ ...form, catatan_transaksi: e.target.value })} placeholder="Catatan pembayaran, nomor SPK, atau keterangan termin..." className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold">Batal</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700">Simpan Data Kontrak & Transaksi</button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden print:hidden">
        {items.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">Belum ada data kontrak atau lisensi klien yang dicatat.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-3 px-4">Instansi & Lisensi</th>
                  <th className="py-3 px-4">Model & Paket</th>
                  <th className="py-3 px-4">Catatan Transaksi & Dokumen</th>
                  <th className="py-3 px-4">Nilai & Status</th>
                  <th className="py-3 px-4 text-right">Aksi & Invoice</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 align-top">
                {items.map((item) => {
                  const fallbackTenant = tenants.find((t) => t.app_id === item.app_id);
                  const rawPhone = item.no_wa || item.phone || item.telepon || item.pic_phone || item.pic_whatsapp || fallbackTenant?.no_wa || fallbackTenant?.phone || fallbackTenant?.whatsapp || fallbackTenant?.pic_whatsapp || '';
                  const waClean = String(rawPhone).replace(/^0/, '62').replace(/\D/g, '');
                  const reminderMsg = encodeURIComponent(`Halo Bapak/Ibu ${item.pic_nama || item.nama_instansi}, informasi kontrak KELOLA DESA (${item.paket} - ${item.model}) No. Invoice ${item.nomor_invoice || '-'}, Nominal ${item.nilai_kontrak || '-'}, Status ${item.status_bayar || '-'}. Nama Desa: ${item.nama_instansi}.`);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{item.nama_instansi}</div>
                        <div className="font-mono text-[11px] text-blue-600">{item.kode_wilayah} • {item.nomor_lisensi || '-'}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">Berlaku: {item.tgl_mulai} s/d {item.tgl_jatuh_tempo}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-slate-800 block">{item.model}</span>
                        <span className="text-slate-500 block">Paket {item.paket}</span>
                        {item.model === 'On-Premise (Hosting PT CKK)' && (
                          <span className="inline-block mt-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-semibold">
                            Flag: Tagihan Thn Berikutnya (Hosting, Domain & SSL)
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 max-w-xs space-y-1">
                        {item.nomor_invoice && <div className="font-mono font-bold text-slate-700">{item.nomor_invoice} ({item.metode_bayar || 'Transfer'})</div>}
                        <p className="text-slate-600">{item.catatan_transaksi || 'Belum ada catatan transaksi'}</p>
                        {item.dokumen_url && (
                          <a href={item.dokumen_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-blue-600 font-semibold hover:underline"><FileText className="w-3 h-3" /> Lihat Berkas SPK / Bukti</a>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{item.nilai_kontrak || '-'}</div>
                        <span className={`inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${item.status_bayar === 'Lunas' ? 'bg-blue-50 text-blue-700' : 'bg-amber-50 text-amber-700'}`}>{item.status_bayar}</span>
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                        <button type="button" onClick={() => setInvoiceItem(item)} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-900 text-white font-semibold hover:bg-slate-800"><Printer className="w-3 h-3" /> Invoice</button>
                        <button type="button" onClick={() => handleCreateRenewal(item)} className="px-2.5 py-1.5 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 font-semibold hover:bg-amber-100" title="Terbitkan Tagihan Tahun Berikutnya">+ Tagihan Thn Berikutnya</button>
                        <button type="button" onClick={() => handleEdit(item)} className="px-2.5 py-1.5 rounded-xl border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50">Edit</button>
                        <button type="button" onClick={() => {
                          if (!waClean) { alert('Nomor WhatsApp belum tersedia. Lengkapi lewat tombol Edit.'); return; }
                          window.open(`https://wa.me/${waClean}?text=${reminderMsg}`, '_blank', 'noopener,noreferrer');
                        }} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700">WA <ExternalLink className="w-3 h-3" /></button>
                        <button type="button" onClick={() => handleDelete(item.id)} className="p-1.5 rounded-xl border border-slate-200 text-slate-500 hover:text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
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
