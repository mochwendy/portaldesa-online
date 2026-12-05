import { AlertTriangle, BookOpen, Check, Edit, LayoutGrid, X } from 'lucide-react';
import { Plus, Printer, Icon, Trash2 } from 'lucide-react';
import { RefreshCw } from 'lucide-react';
import React, { useState, useEffect } from 'react';
import { Table, TableHeader, TableRow, TableCell, TableBody, TableHead } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectContent, SelectValue, SelectItem } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { supabase } from '@/lib/supabaseClient';
import { useAuth } from '@/lib/AuthContext';
import { createSupabaseEntity, supabaseKelolaAkunAkses } from '@/api/supabaseAdapter';
import { getCurrentAppId } from '@/lib/tenantConfig';
import { toast } from '@/components/ui/use-toast';
import useWebsiteSettings from '@/hooks/useWebsiteSettings';
import { getValidNamaDesa } from '@/lib/websiteSettings';

const EMPTY_FORM = { kode_barang: '', register: '', nama_aset: '', kategori_aset: 'Tanah Kas Desa', asal_usul: 'APBDes', tahun_perolehan: '2026', luas_atau_jumlah: '1', satuan: 'Bidang', nilai_perolehan: '', kondisi: 'Baik', lokasi_aset: '', status_pemanfaatan: 'Digunakan Desa', bukti_kepemilikan: '', keterangan: '' };

export default function AsetDesaAdmin() {
  const { user } = useAuth();
  const appId = getCurrentAppId();
  const { settings } = useWebsiteSettings();
  const namaDesa = getValidNamaDesa(settings);
  const alamatDesa = settings?.footer_alamat || '';
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    kode_barang: '', register: '', nama_aset: '', kategori: '', asal_usul: '', tahun_perolehan: '', luas_jumlah: '', nilai_perolehan: '', kondisi: '', lokasi: '', status_pemanfaatan: '', no_sertifikat: '', catatan: ''
  });
  const [showForm, setShowForm] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const asetEntity = createSupabaseEntity('AsetDesa');
      const list = await asetEntity.filter({ app_id: appId }, { limit: 500 });
      setItems(list.items || []);
    } catch (e) {
      console.error('Failed to load data:', e);
      toast({
        title: 'Gagal Memuat Data',
        description: 'Terjadi kesalahan saat memuat data dari database.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [appId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nama_aset || !form.kategori || !form.tahun_perolehan || !form.nilai_perolehan) {
      toast({
        title: 'Input Tidak Lengkap',
        description: 'Nama Aset, Kategori, Tahun Perolehan, dan Nilai Perolehan wajib diisi.',
        variant: 'destructive',
      });
      return;
    }

    setIsSaving(true);
    try {
      const asetEntity = createSupabaseEntity('AsetDesa');
      const payload = {
        app_id: appId,
        kode_barang: form.kode_barang || '',
        register: form.register || '',
        nama_aset: form.nama_aset,
        kategori: form.kategori,
        asal_usul: form.asal_usul || '',
        tahun_perolehan: form.tahun_perolehan,
        luas_jumlah: form.luas_jumlah || '',
        nilai_perolehan: parseInt(form.nilai_perolehan) || 0,
        kondisi: form.kondisi || '',
        lokasi: form.lokasi || '',
        status_pemanfaatan: form.status_pemanfaatan || '',
        no_sertifikat: form.no_sertifikat || '',
        catatan: form.catatan || '',
      };

      if (editingId) {
        await asetEntity.update(editingId, payload);
        toast({
          title: 'Data Berhasil Diperbarui',
          description: 'Data aset desa telah diperbarui.',
        });
      } else {
        await asetEntity.create(payload);
        toast({
          title: 'Data Berhasil Disimpan',
          description: 'Data aset desa baru telah disimpan.',
        });
      }

      setForm({
        kode_barang: '', register: '', nama_aset: '', kategori: '', asal_usul: '', tahun_perolehan: '', luas_jumlah: '', nilai_perolehan: '', kondisi: '', lokasi: '', status_pemanfaatan: '', no_sertifikat: '', catatan: ''
      });
      setEditingId(null);
      setShowForm(false);
      loadData();
    } catch (e) {
      console.error('Failed to save:', e);
      toast({
        title: 'Gagal Menyimpan',
        description: 'Terjadi kesalahan saat menyimpan ke database.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleEdit = (item) => {
    setForm({
      kode_barang: item.kode_barang || '',
      register: item.register || '',
      nama_aset: item.nama_aset || '',
      kategori: item.kategori || '',
      asal_usul: item.asal_usul || '',
      tahun_perolehan: item.tahun_perolehan || '',
      luas_jumlah: item.luas_jumlah || '',
      nilai_perolehan: item.nilai_perolehan ? String(item.nilai_perolehan) : '',
      kondisi: item.kondisi || '',
      lokasi: item.lokasi || '',
      status_pemanfaatan: item.status_pemanfaatan || '',
      no_sertifikat: item.no_sertifikat || '',
      catatan: item.catatan || '',
    });
    setEditingId(item.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Hapus data aset desa ini?')) return;
    try {
      const asetEntity = createSupabaseEntity('AsetDesa');
      await asetEntity.delete(id);
      toast({
        title: 'Data Berhasil Dihapus',
        description: 'Data aset desa telah dihapus.',
      });
      loadData();
    } catch (e) {
      console.error('Failed to delete:', e);
      toast({
        title: 'Gagal Menghapus',
        description: 'Terjadi kesalahan saat menghapus data.',
        variant: 'destructive',
      });
    }
  };

  const handlePrintReport = () => {
    const totalNilai = items.reduce((sum, i) => sum + (i.nilai_perolehan || 0), 0);
    const rows = items.map((item, idx) => `
      <tr>
        <td style="border:1px solid #000;padding:4px;text-align:center;">${idx + 1}</td>
        <td style="border:1px solid #000;padding:4px;">${item.kode_barang || '-'}</td>
        <td style="border:1px solid #000;padding:4px;">${item.register || '-'}</td>
        <td style="border:1px solid #000;padding:4px;">${item.nama_aset || '-'}</td>
        <td style="border:1px solid #000;padding:4px;">${item.kategori || '-'}</td>
        <td style="border:1px solid #000;padding:4px;">${item.asal_usul || '-'}</td>
        <td style="border:1px solid #000;padding:4px;text-align:center;">${item.tahun_perolehan || '-'}</td>
        <td style="border:1px solid #000;padding:4px;">${item.luas_jumlah || '-'}</td>
        <td style="border:1px solid #000;padding:4px;text-align:right;">${(item.nilai_perolehan || 0).toLocaleString('id-ID')}</td>
        <td style="border:1px solid #000;padding:4px;">${item.kondisi || '-'}</td>
        <td style="border:1px solid #000;padding:4px;">${item.lokasi || '-'} / ${item.status_pemanfaatan || '-'}</td>
      </tr>
    `).join('');
    const printWin = window.open('', '_blank', 'width=1024,height=768');
    printWin.document.write(`
      <!DOCTYPE html><html><head><title>Buku Inventaris Aset Desa</title>
      <style>body{font-family:Arial,sans-serif;margin:24px;} table{border-collapse:collapse;width:100%;font-size:10px;} th,td{border:1px solid #000;} h1,h2{text-align:center;}</style>
      </head><body>
      <h2>PEMERINTAH DESA ${String(namaDesa).toUpperCase()}</h2>
      <p style="text-align:center;margin:0;">${alamatDesa}</p>
      <h3 style="margin-top:16px;">BUKU INVENTARIS ASET DESA & TANAH KAS DESA (Sesuai Permendagri No. 1 Tahun 2016)</h3>
      <table><thead><tr>
        <th>No</th><th>Kode Barang</th><th>Register</th><th>Nama Aset</th><th>Kategori</th><th>Asal Usul</th><th>Tahun</th><th>Luas/Jumlah</th><th>Nilai Perolehan (Rp)</th><th>Kondisi</th><th>Lokasi & Status Pemanfaatan</th>
      </tr></thead><tbody>${rows}</tbody></table>
      <p style="text-align:right;font-weight:bold;margin-top:8px;">Total Nilai Kekayaan Aset Desa: Rp ${totalNilai.toLocaleString('id-ID')}</p>
      <table style="margin-top:32px;border:none;width:100%;"><tr>
        <td style="width:50%;text-align:center;border:none;">Kepala Desa<br><br><br><br>____________________</td>
        <td style="width:50%;text-align:center;border:none;">Pengurus Barang/Sekretaris Desa<br><br><br><br>____________________</td>
      </tr></table>
      </body></html>
    `);
    printWin.document.close();
    printWin.focus();
    printWin.print();
  };

  const totalNilaiAset = items.reduce((sum, i) => sum + (i.nilai_perolehan || 0), 0);
  const totalTanahKas = items.filter(i => i.kategori === 'Tanah Kas Desa').length;
  const totalUnit = items.length;
  const kondisiBaik = items.filter(i => i.kondisi === 'Baik').length;
  const kondisiPerluPerbaikan = items.filter(i => i.kondisi !== 'Baik').length;

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center">
        <RefreshCw className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Inventarisasi Aset Desa & Tanah Kas Desa</h1>
          <p className="text-sm text-slate-500 mt-0.5">Kelola inventaris aset desa, tanah kas desa, dan nilai kekayaan desa sesuai Permendagri No. 1 Tahun 2016.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => { setForm({ ...EMPTY_FORM }); setEditingId(null); setShowForm((v) => !v); }} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shadow-sm">
            <Plus className="w-4 h-4" /> {showForm ? 'Tutup Form' : 'Tambah Aset Desa'}
          </button>
          <button type="button" onClick={handlePrintReport} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-green-600 text-white text-xs font-semibold hover:bg-green-700">
            <Printer className="w-4 h-4" /> Cetak Laporan Inventaris
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 print:hidden">
        {[
          { label: 'Total Nilai Kekayaan Aset', val: `Rp ${totalNilaiAset.toLocaleString('id-ID')} `, icon: LayoutGrid, color: 'text-slate-700 bg-slate-100' },
          { label: 'Jumlah Bidang Tanah Kas Desa', val: totalTanahKas, icon: X, color: 'text-green-600 bg-green-50' },
          { label: 'Total Unit Inventaris', val: totalUnit, icon: BookOpen, color: 'text-blue-600 bg-blue-50' },
          { label: 'Kondisi Baik', val: kondisiBaik, icon: Check, color: 'text-green-600 bg-green-50' },
          { label: 'Perlu Perbaikan', val: kondisiPerluPerbaikan, icon: AlertTriangle, color: 'text-amber-600 bg-amber-50' },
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
        <form onSubmit={handleSubmit} className="bg-white p-5 rounded-2xl border border-blue-200 shadow-sm space-y-4 text-xs print:hidden">
          <div className="font-bold text-sm text-slate-900">{editingId ? 'Edit Aset Desa' : 'Tambah Aset Desa Baru'}</div>
          <div className="grid md:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Kode Barang</label>
              <input type="text" value={form.kode_barang} onChange={(e) => setForm({ ...form, kode_barang: e.target.value })} placeholder="Contoh: AS-001" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Register</label>
              <input type="text" value={form.register} onChange={(e) => setForm({ ...form, register: e.target.value })} placeholder="Contoh: 001/RT/2024" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nama Aset</label>
              <input required type="text" value={form.nama_aset} onChange={(e) => setForm({ ...form, nama_aset: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Kategori</label>
              <select value={form.kategori} onChange={(e) => setForm({ ...form, kategori: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                <option value="">-- Pilih Kategori --</option>
                <option value="Tanah Kas Desa">Tanah Kas Desa</option>
                <option value="Peralatan & Mesin">Peralatan & Mesin</option>
                <option value="Gedung & Bangunan">Gedung & Bangunan</option>
                <option value="Jalan, Irigasi & Jaringan">Jalan, Irigasi & Jaringan</option>
                <option value="Aset Tetap Lainnya">Aset Tetap Lainnya</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Asal Usul</label>
              <input type="text" value={form.asal_usul} onChange={(e) => setForm({ ...form, asal_usul: e.target.value })} placeholder="Contoh: Pembelian, Hibah, Hibah Daerah, dsb" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tahun Perolehan</label>
              <input required type="number" value={form.tahun_perolehan} onChange={(e) => setForm({ ...form, tahun_perolehan: e.target.value })} placeholder="2024" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Luas/Jumlah</label>
              <input type="text" value={form.luas_jumlah} onChange={(e) => setForm({ ...form, luas_jumlah: e.target.value })} placeholder="Contoh: 100 m2, 5 unit, 2 buah" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nilai Perolehan (Rp)</label>
              <input required type="number" value={form.nilai_perolehan} onChange={(e) => setForm({ ...form, nilai_perolehan: e.target.value })} placeholder="Contoh: 5000000" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Kondisi</label>
              <select value={form.kondisi} onChange={(e) => setForm({ ...form, kondisi: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                <option value="">-- Pilih Kondisi --</option>
                <option value="Baik">Baik</option>
                <option value="Rusak Ringan">Rusak Ringan</option>
                <option value="Rusak Berat">Rusak Berat</option>
                <option value="Tidak Berfungsi">Tidak Berfungsi</option>
                <option value="Hilang">Hilang</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Lokasi</label>
              <input type="text" value={form.lokasi} onChange={(e) => setForm({ ...form, lokasi: e.target.value })} placeholder="Contoh: RT 01/RW 02, Dusun 1, Sekolah Dasar, dsb" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Status Pemanfaatan</label>
              <select value={form.status_pemanfaatan} onChange={(e) => setForm({ ...form, status_pemanfaatan: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                <option value="">-- Pilih Status --</option>
                <option value="Digunakan">Digunakan</option>
                <option value="Tidak Digunakan">Tidak Digunakan</option>
                <option value="Dijual">Dijual</option>
                <option value="Disumbangkan">Disumbangkan</option>
                <option value="Dihancurkan">Dihancurkan</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">No. Sertifikat/Bukti Kepemilikan</label>
              <input type="text" value={form.no_sertifikat} onChange={(e) => setForm({ ...form, no_sertifikat: e.target.value })} placeholder="Contoh: 12345/2024/DPK-Desa" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div className="md:col-span-3">
              <label className="block font-semibold text-slate-700 mb-1">Catatan</label>
              <textarea rows={3} value={form.catatan} onChange={(e) => setForm({ ...form, catatan: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold">Batal</button>
            <button type="submit" disabled={isSaving} className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700">
              {isSaving ? 'Menyimpan...' : 'Simpan Data Aset'}
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden print:hidden">
        {items.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">Belum ada data aset desa yang dicatat.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-3 px-4">Kode & Nama Aset</th>
                  <th className="py-3 px-4">Kategori & Nilai</th>
                  <th className="py-3 px-4">Tahun & Kondisi</th>
                  <th className="py-3 px-4">Lokasi & Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 align-top">
                {items.map((item) => {
                  const statusColor = item.kondisi === 'Baik' ? 'text-green-700' : 'text-amber-700';
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80">
                      <td className="py-3.5 px-4">
                        <div className="font-mono text-[11px] text-blue-600">{item.kode_barang || '-'}</div>
                        <div className="font-bold text-slate-900">{item.nama_aset}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-slate-800 block">{item.kategori}</span>
                        <span className="font-mono text-[11px] text-blue-600 block">Rp {(item.nilai_perolehan || 0).toLocaleString('id-ID')}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-[10px] text-slate-500 block">Tahun: {item.tahun_perolehan || '-'}</span>
                        <span className={`font-semibold text-[10px] ${statusColor}`} block>{item.kondisi}</span>
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <div>{item.lokasi || '-'}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5">Status: {item.status_pemanfaatan || '-'}</div>
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-1.5 whitespace-nowrap">
                        <button type="button" onClick={() => handleEdit(item)} className="px-2.5 py-1.5 rounded-xl border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50">Edit</button>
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