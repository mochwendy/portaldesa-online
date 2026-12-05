import { AlertTriangle, CheckCircle2, Edit, FileText, Users } from 'lucide-react';
import { Plus, Icon, Trash2 } from 'lucide-react';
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

const EMPTY_FORM = { nama: '', nik: '', no_kk: '', alamat: '', jenis_bantuan: 'BLT-DD', nominal: '', tahap: 'Tahap 1', status_penyaluran: 'Terdaftar', catatan: '' };

export default function BansosAdmin() {
  const { user } = useAuth();
  const appId = getCurrentAppId();
  const [items, setItems] = useState([]);
  const [penerima, setPenerima] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    nama: '', nik: '', no_kk: '', alamat: '', jenis_bantuan: '', nominal: '', tahap: '', status_penyaluran: '', catatan: ''
  });
  const [showForm, setShowForm] = useState(false);
  const [showPenerimaDialog, setShowPenerimaDialog] = useState(false);
  const [searchPenerima, setSearchPenerima] = useState('');
  const [filteredPenerima, setFilteredPenerima] = useState([]);
  const [isSaving, setIsSaving] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const bansosEntity = createSupabaseEntity('BansosPenerima');
      const list = await bansosEntity.filter({ app_id: appId }, { limit: 500 });
      setItems(list.items || []);
      
      const pendudukEntity = createSupabaseEntity('Penduduk');
      const pendudukList = await pendudukEntity.filter({ app_id: appId }, { limit: 500 });
      setPenerima(pendudukList.items || []);
      
      // Filter by search
      const filtered = (pendudukList.items || []).filter(p => 
        p.nama?.toLowerCase().includes(searchPenerima.toLowerCase()) ||
        p.nik?.includes(searchPenerima) ||
        p.no_kk?.includes(searchPenerima)
      );
      setFilteredPenerima(filtered);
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
  }, [appId, searchPenerima]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.nama || !form.nik || !form.jenis_bantuan || !form.nominal) {
      toast({
        title: 'Input Tidak Lengkap',
        description: 'Nama, NIK, Jenis Bantuan, dan Nominal wajib diisi.',
        variant: 'destructive',
      });
      return;
    }

    setIsSaving(true);
    try {
      const bansosEntity = createSupabaseEntity('BansosPenerima');
      const payload = {
        app_id: appId,
        nama: form.nama,
        nik: form.nik,
        no_kk: form.no_kk,
        alamat: form.alamat,
        jenis_bantuan: form.jenis_bantuan,
        nominal: parseInt(form.nominal) || 0,
        tahap: form.tahap || '',
        status_penyaluran: form.status_penyaluran || 'Menunggu',
        catatan: form.catatan || '',
      };

      if (editingId) {
        await bansosEntity.update(editingId, payload);
        toast({
          title: 'Data Berhasil Diperbarui',
          description: 'Data penerima bansos telah diperbarui.',
        });
      } else {
        await bansosEntity.create(payload);
        toast({
          title: 'Data Berhasil Disimpan',
          description: 'Data penerima bansos baru telah disimpan.',
        });
      }

      setForm({
        nama: '', nik: '', no_kk: '', alamat: '', jenis_bantuan: '', nominal: '', tahap: '', status_penyaluran: '', catatan: ''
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
      nama: item.nama || '',
      nik: item.nik || '',
      no_kk: item.no_kk || '',
      alamat: item.alamat || '',
      jenis_bantuan: item.jenis_bantuan || '',
      nominal: item.nominal ? String(item.nominal) : '',
      tahap: item.tahap || '',
      status_penyaluran: item.status_penyaluran || '',
      catatan: item.catatan || '',
    });
    setEditingId(item.id);
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Hapus data penerima bansos ini?')) return;
    try {
      const bansosEntity = createSupabaseEntity('BansosPenerima');
      await bansosEntity.delete(id);
      toast({
        title: 'Data Berhasil Dihapus',
        description: 'Data penerima bansos telah dihapus.',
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

  const handlePenerimaSelect = (penerimaItem) => {
    setForm(prev => ({
      ...prev,
      nama: penerimaItem.nama,
      nik: penerimaItem.nik,
      no_kk: penerimaItem.no_kk,
      alamat: penerimaItem.alamat,
    }));
    setShowPenerimaDialog(false);
    setSearchPenerima('');
    setFilteredPenerima([]);
  };

  const totalKPM = items.length;
  const sudahTersalurkan = items.filter(i => i.status_penyaluran === 'Tersalurkan').length;
  const menungguPenyaluran = items.filter(i => i.status_penyaluran === 'Menunggu').length;
  const totalAnggaran = items.reduce((sum, i) => sum + (i.nominal || 0), 0);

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
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Manajemen Bantuan Sosial (Bansos)</h1>
          <p className="text-sm text-slate-500 mt-0.5">Kelola data penerima bantuan sosial desa, jenis bantuan, nominal, dan status penyaluran.</p>
        </div>
        <button type="button" onClick={() => { setForm({ ...EMPTY_FORM }); setEditingId(null); setShowForm((v) => !v); }} className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shadow-sm">
          <Plus className="w-4 h-4" /> {showForm ? 'Tutup Form' : 'Tambah Penerima Bansos'}
        </button>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 print:hidden">
        {[
          { label: 'Total Penerima', val: totalKPM, icon: Users, color: 'text-slate-700 bg-slate-100' },
          { label: 'Sudah Tersalurkan', val: sudahTersalurkan, icon: CheckCircle2, color: 'text-green-600 bg-green-50' },
          { label: 'Menunggu Penyaluran', val: menungguPenyaluran, icon: AlertTriangle, color: 'text-amber-600 bg-amber-50' },
          { label: 'Total Anggaran', val: `Rp ${totalAnggaran.toLocaleString('id-ID')} `, icon: FileText, color: 'text-blue-600 bg-blue-50' },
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
          <div className="font-bold text-sm text-slate-900">{editingId ? 'Edit Penerima Bansos' : 'Tambah Penerima Bansos Baru'}</div>
          <div className="grid md:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nama Penerima</label>
              <input required type="text" value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">NIK</label>
              <input required type="text" value={form.nik} onChange={(e) => setForm({ ...form, nik: e.target.value })} placeholder="1234567890123456" className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">No. KK</label>
              <input type="text" value={form.no_kk} onChange={(e) => setForm({ ...form, no_kk: e.target.value })} placeholder="1234567890123456" className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Alamat</label>
              <input type="text" value={form.alamat} onChange={(e) => setForm({ ...form, alamat: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Jenis Bantuan</label>
              <select value={form.jenis_bantuan} onChange={(e) => setForm({ ...form, jenis_bantuan: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                <option value="">-- Pilih Jenis Bantuan --</option>
                <option value="BLT-DD">BLT-DD</option>
                <option value="PKH">PKH</option>
                <option value="BPNT">BPNT</option>
                <option value="Bantuan Pangan">Bantuan Pangan</option>
                <option value="Bantuan Provinsi">Bantuan Provinsi</option>
                <option value="Bantuan Kabupaten">Bantuan Kabupaten</option>
                <option value="Lainnya">Lainnya</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Nominal (Rp)</label>
              <input type="number" value={form.nominal} onChange={(e) => setForm({ ...form, nominal: e.target.value })} placeholder="Contoh: 200000" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tahap</label>
              <input type="text" value={form.tahap} onChange={(e) => setForm({ ...form, tahap: e.target.value })} placeholder="Tahap 1, Tahap 2, dsb" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Status Penyaluran</label>
              <select value={form.status_penyaluran} onChange={(e) => setForm({ ...form, status_penyaluran: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                <option value="Menunggu">Menunggu</option>
                <option value="Tersalurkan">Tersalurkan</option>
                <option value="Ditolak">Ditolak</option>
                <option value="Dibatalkan">Dibatalkan</option>
              </select>
            </div>
            <div className="md:col-span-3">
              <label className="block font-semibold text-slate-700 mb-1">Catatan</label>
              <textarea rows={3} value={form.catatan} onChange={(e) => setForm({ ...form, catatan: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-semibold">Batal</button>
            <button type="submit" disabled={isSaving} className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700">
              {isSaving ? 'Menyimpan...' : 'Simpan Data Penerima'}
            </button>
          </div>
        </form>
      )}

      {showPenerimaDialog && (
        <Dialog open={showPenerimaDialog} onOpenChange={setShowPenerimaDialog}>
          <DialogContent className="max-w-[480px]">
            <DialogHeader>
              <DialogTitle>Pilih Penerima Penduduk</DialogTitle>
              <DialogDescription>
                Cari dan pilih data penduduk untuk diisi otomatis ke form penerima bansos.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <div className="flex items-center justify-between">
                  <label htmlFor="search_penerima">Cari Penerima</label>
                  <Button
                    type="button"
                    variant="link"
                    size="sm"
                    className="h-auto p-0 text-xs text-primary"
                    onClick={() => setSearchPenerima('')}
                  >
                    <RefreshCw className="w-3 h-3 mr-1" />
                    Reset
                  </Button>
                </div>
                <Input
                  id="search_penerima"
                  placeholder="Cari nama, NIK, atau No. KK..."
                  value={searchPenerima}
                  onChange={(e) => setSearchPenerima(e.target.value)}
                  className="flex-1"
                />
              </div>
              <div className="flex-1 overflow-auto min-h-[300px] max-h-[400px] border border-border rounded-lg">
                <Table>
                  <TableHeader className="sticky top-0 bg-muted z-10">
                    <TableRow>
                      <TableHead>Nama</TableHead>
                      <TableHead className="font-mono w-32">NIK</TableHead>
                      <TableHead className="font-mono w-32">No. KK</TableHead>
                      <TableHead>Alamat</TableHead>
                      <TableHead className="text-right w-24">Aksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredPenerima.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                          Tidak ada data penduduk yang sesuai dengan pencarian.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredPenerima.map((p) => (
                        <TableRow key={p.id} className="hover:bg-muted/50">
                          <TableCell>{p.nama}</TableCell>
                          <TableCell className="font-mono text-primary">{p.nik}</TableCell>
                          <TableCell className="font-mono">{p.no_kk}</TableCell>
                          <TableCell>{p.alamat}</TableCell>
                          <TableCell className="text-right space-x-1">
                            <Button
                              variant="default"
                              size="sm"
                              onClick={() => handlePenerimaSelect(p)}
                              className="text-xs"
                            >
                              Pilih
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setShowPenerimaDialog(false)}>
                Batal
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden print:hidden">
        {items.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">Belum ada data penerima bansos yang dicatat.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-3 px-4">Nama & NIK</th>
                  <th className="py-3 px-4">Jenis Bantuan & Nominal</th>
                  <th className="py-3 px-4">Tahap & Status</th>
                  <th className="py-3 px-4">Alamat</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 align-top">
                {items.map((item) => {
                  const statusColor = item.status_penyaluran === 'Tersalurkan' ? 'text-green-700' : item.status_penyaluran === 'Menunggu' ? 'text-amber-700' : 'text-rose-700';
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">{item.nama}</div>
                        <div className="font-mono text-[11px] text-blue-600">{item.nik}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-semibold text-slate-800 block">{item.jenis_bantuan}</span>
                        <span className="font-mono text-[11px] text-blue-600 block">Rp {(item.nominal || 0).toLocaleString('id-ID')}</span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-[10px] text-slate-500 block">Tahap: {item.tahap || '-'}</span>
                        <span className={`font-semibold text-[10px] ${statusColor}`} block>{item.status_penyaluran}</span>
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">{item.alamat || '-'}</td>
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
