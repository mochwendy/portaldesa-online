import { getCurrentAppId, getTerminologiWilayah } from '@/lib/tenantConfig';
import { getSettingsCache } from '@/lib/websiteSettings';
import React, { useState, useEffect, useRef } from 'react';
import { createSupabaseEntity } from '@/api/supabaseAdapter';
import { Plus, Search, Pencil, Trash2, Newspaper, X, Loader2, Upload, ImageIcon, AlignCenter, AlignJustify, AlignLeft, AlignRight, Bold, Italic, ListOrdered, List, Underline, Eraser } from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter
} from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import { supabase } from '@/lib/supabaseClient';
import { getValidImageUrl } from '@/lib/websiteSettings';
import ReactQuill from 'react-quill-new';
import 'react-quill-new/dist/quill.snow.css';

const kategoriOpts = ['Berita', 'Pengumuman', 'Kegiatan', 'Agenda'];
const statusOpts = ['Draft', 'Dipublikasi', 'Arsip'];
const today = new Date().toISOString().split('T')[0];

const BERITA_BUCKET = 'berita';

function normalizeBeritaData(rawList) {
  return (rawList || []).filter(Boolean).map(item => ({ ...item, ...(item.data || {}) }));
}

const emptyForm = {
  judul: '', ringkasan: '', isi: '', gambar_url: '',
  kategori: 'Berita', penulis: '', tanggal_publikasi: today, status: 'Dipublikasi', lineHeight: '1.5'
};

export default function BeritaAdmin() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [imagePreview, setImagePreview] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  const load = async () => {
    setLoading(true);
    try {
      const entity = createSupabaseEntity('Berita');
      const data = await entity.list('-tanggal_publikasi', 200);
      setRecords(normalizeBeritaData(data?.items || data));
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.match(/^image\/(jpeg|png|webp)$/)) {
      setError('Format file tidak didukung. Gunakan JPG, PNG, atau WEBP.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Ukuran file terlalu besar. Maksimal 5MB.');
      return;
    }
    setError('');
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = (event) => {
      setImagePreview(event.target.result);
    };
    reader.readAsDataURL(file);
  };

  const uploadImage = async (file) => {
    if (!supabase) {
      setError('Supabase tidak dikonfigurasi');
      return null;
    }
    try {
      const fileExt = file.name.split('.').pop().toLowerCase();
      const fileName = `berita-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from(BERITA_BUCKET)
        .upload(fileName, file, { cacheControl: '3600', upsert: false });
      if (uploadError) throw uploadError;
      const { data: urlData } = supabase.storage.from(BERITA_BUCKET).getPublicUrl(fileName);
      return urlData.publicUrl;
    } catch (err) {
      console.error('Upload error:', err);
      throw err;
    }
  };

  const [error, setError] = useState('');

  const filtered = records.filter((r) =>
    !search || r.judul?.toLowerCase().includes(search.toLowerCase()) || r.kategori?.toLowerCase().includes(search.toLowerCase()) || r.data?.kategori?.toLowerCase().includes(search.toLowerCase())
  );

  const openAdd = () => {
    setForm(emptyForm);
    setEditId(null);
    setDialogOpen(true);
    setImagePreview(null);
    setSelectedFile(null);
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const openEdit = (r) => {
    setForm({ ...r });
    setEditId(r.id);
    setDialogOpen(true);
    setImagePreview(getValidImageUrl(r.gambar_url || r.data?.gambar_url || r.data?.image_url));
    setSelectedFile(null);
    setError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleRemoveImage = () => {
    setForm((f) => ({ ...f, gambar_url: '' }));
    setImagePreview(null);
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const save = async () => {
    if (!form.judul.trim() || !form.isi.trim()) {
      setError('Judul dan isi berita wajib diisi.');
      return;
    }
    setError('');
    setLoading(true);
    
    let finalForm = { ...form };
    
    // Auto-upload image if a file is selected
    if (selectedFile && !form.gambar_url.startsWith('http')) {
      setUploading(true);
      try {
        const publicUrl = await uploadImage(selectedFile);
        if (publicUrl) {
          finalForm.gambar_url = publicUrl;
        }
      } catch (err) {
        setLoading(false);
        setUploading(false);
        setError('Gagal mengunggah gambar: ' + (err?.message || 'Unknown error'));
        return;
      }
      setUploading(false);
    }

    try {
      const entity = createSupabaseEntity('Berita');
      let result;
      if (editId) {
        result = await entity.update(editId, finalForm);
      } else {
        result = await entity.create(finalForm);
      }
      if (result.error) throw result.error;
      setDialogOpen(false);
      load();
    } catch (err) {
      setError(err?.message || 'Gagal menyimpan berita');
    } finally {
      setLoading(false);
    }
  };

  const remove = async (id) => {
    if (!confirm('Hapus berita ini?')) return;
    const entity = createSupabaseEntity('Berita');
    await entity.delete(id);
    load();
  };

  return (
    <div>
      <PageHeader title={`Kelola Berita ${getTerminologiWilayah(getCurrentAppId(), getSettingsCache()?.nama_desa).jenis}`} subtitle="CMS — kelola konten berita dan pengumuman untuk website publik">
        <Button onClick={openAdd} className="bg-primary hover:bg-primary/90">
          <Plus className="w-4 h-4 mr-1" /> Tulis Berita
        </Button>
      </PageHeader>

      <div className="bg-card rounded-2xl border border-border overflow-hidden">
        <div className="p-4 border-b border-border">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Cari berita..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center text-muted-foreground">Memuat data...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Judul</th>
                  <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Kategori</th>
                  <th className="text-left px-4 py-3 font-semibold hidden lg:table-cell">Tanggal</th>
                  <th className="text-left px-4 py-3 font-semibold hidden lg:table-cell">Penulis</th>
                  <th className="text-left px-4 py-3 font-semibold">Status</th>
                  <th className="text-right px-4 py-3 font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((r) => (
                  <tr key={r.id} className="border-t border-border hover:bg-muted/30">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {getValidImageUrl(r.gambar_url) ? (
                          <img src={getValidImageUrl(r.gambar_url)} alt="" className="w-10 h-10 rounded-lg object-cover flex-shrink-0" />
                        ) : (
                          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                            <Newspaper className="w-4 h-4 text-primary" />
                          </div>
                        )}
                        <p className="font-medium line-clamp-1">{r.judul}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 hidden md:table-cell text-muted-foreground">{r.kategori || '-'}</td>
                    <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground">
                      {r.tanggal_publikasi ? new Date(r.tanggal_publikasi).toLocaleDateString('id-ID') : '-'}
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground">{r.penulis || '-'}</td>
                    <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => openEdit(r)} className="p-1.5 rounded-lg hover:bg-primary/10 text-primary" title="Edit">
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button onClick={() => remove(r.id)} className="p-1.5 rounded-lg hover:bg-red-50 text-muted-foreground hover:text-red-600" title="Hapus">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && <p className="text-center text-muted-foreground py-12">Belum ada berita.</p>}
          </div>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-5xl w-[95vw] max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editId ? 'Edit Berita' : 'Tulis Berita Baru'}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6 h-[calc(100%-48px)]">
            {/* Kolom Kiri (2/3 lebar) - Area Menulis */}
            <div className="lg:col-span-2 space-y-6">
              <div>
                <Label>Judul</Label>
                <Input value={form.judul} onChange={(e) => setForm({ ...form, judul: e.target.value })} />
              </div>
              <div>
                <Label>Ringkasan</Label>
                <Textarea value={form.ringkasan} onChange={(e) => setForm({ ...form, ringkasan: e.target.value })} rows={2} placeholder="Ringkasan singkat untuk tampilan daftar" />
              </div>
              <div>
                <Label>Isi Berita</Label>
                <div className="flex flex-col h-[320px] border border-input bg-background rounded-md">
                  <div className="flex h-10 border-b border-input items-center px-2 bg-muted/50">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Bold className="w-4 h-4" />
                      <Italic className="w-4 h-4" />
                      <Underline className="w-4 h-4" />
                      <AlignLeft className="w-4 h-4" />
                      <AlignCenter className="w-4 h-4" />
                      <AlignRight className="w-4 h-4" />
                      <AlignJustify className="w-4 h-4" />
                      <ListOrdered className="w-4 h-4" />
                      <List className="w-4 h-4" />
                      <Select
                        value={form.lineHeight || '1.5'}
                        onValueChange={(v) => setForm({...form, lineHeight: v})}
                        className="h-8 w-24"
                      >
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="1.0">1.0</SelectItem>
                          <SelectItem value="1.15">1.15</SelectItem>
                          <SelectItem value="1.5">1.5</SelectItem>
                          <SelectItem value="2.0">2.0</SelectItem>
                        </SelectContent>
                      </Select>
                      <Eraser className="w-4 h-4" onClick={() => setForm({...form, isi: ''})} />
                    </div>
                    <div className="ml-auto flex items-center gap-2 text-sm">
                      <span className="text-muted-foreground">Font: Calibri, Arial, sans-serif</span>
                      <span className="text-muted-foreground">Ukuran: 12pt</span>
                    </div>
                  </div>
                  <ReactQuill
                    theme="snow"
                    value={form.isi}
                    onChange={(value) => setForm({...form, isi: value})}
                    className="flex-1 w-full p-4"
                    modules={{
                      toolbar: [
                        [{ header: [1, 2, 3, false] }],
                        ['bold', 'italic', 'underline', 'strike'],
                        [{ 'list': 'ordered'}, { 'list': 'bullet' }],
                        [{ 'align': [] }],
                        [{ 'header': [1, 2, 3, 4, 5, 6, false] }, 'clean'],
                        [{ 'color': [] }, { 'background': [] }],
                        ['link', 'image', 'video'],
                        ['clean']
                      ]
                    }}
                    formats={[
                      "header", "bold", "italic", "underline", "strike", "blockquote",
                      "list", "bullet", "align", "color", "background",
                      "link", "image", "video", "clean"
                    ]}
                  />
                </div>
              </div>
            </div>
            
            {/* Kolom Kanan (1/3 lebar) - Metadata & Publikasi */}
            <div className="lg:col-span-1 space-y-6">
              <div className="space-y-2">
                <Label>Gambar Sampul (opsional)</Label>
                <div className="space-y-3">
                  {getValidImageUrl(imagePreview) ? (
                    <div className="relative w-full h-48 rounded-xl overflow-hidden border border-border">
                      <img src={getValidImageUrl(imagePreview)} alt="Preview gambar sampul" className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        className="absolute top-2 right-2 bg-black/60 text-white rounded-full p-1.5 hover:bg-black/80 transition-colors"
                        aria-label="Hapus gambar"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="w-full h-48 rounded-xl border-2 border-dashed border-border flex items-center justify-center bg-muted/30">
                      <ImageIcon className="w-10 h-10 text-muted-foreground" />
                    </div>
                  )}
                  
                  <div className="flex flex-col gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={handleFileSelect}
                      className="hidden"
                      id="berita-image-upload"
                      disabled={uploading || loading}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading || loading}
                      className="w-full"
                    >
                      {uploading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin mr-1" />
                          Memproses...
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4 mr-1" />
                          Pilih File (JPG/PNG/WEBP)
                        </>
                      )}
                    </Button>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-muted-foreground flex items-center gap-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!!form.gambar_url && form.gambar_url.startsWith('http')}
                        onChange={() => {}}
                        className="w-3 h-3"
                        disabled
                      />
                      Atau gunakan URL manual:
                    </label>
                  </div>
                  <Input
                    value={form.gambar_url && !form.gambar_url.startsWith('data:') ? form.gambar_url : ''}
                    onChange={(e) => setForm({ ...form, gambar_url: e.target.value })}
                    placeholder="https://..."
                    className="text-sm"
                  />
                </div>
              </div>
              
              <div className="space-y-4">
                <div>
                  <Label>Kategori</Label>
                  <Select value={form.kategori} onValueChange={(v) => setForm({ ...form, kategori: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {kategoriOpts.map((k) => <SelectItem key={k} value={k}>{k}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Status</Label>
                  <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {statusOpts.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Penulis</Label>
                  <Input value={form.penulis} onChange={(e) => setForm({ ...form, penulis: e.target.value })} />
                </div>
                <div>
                  <Label>Tanggal Publikasi</Label>
                  <Input type="date" value={form.tanggal_publikasi} onChange={(e) => setForm({ ...form, tanggal_publikasi: e.target.value })} />
                </div>
              </div>
            </div>
          </div>
          
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)} disabled={loading || uploading}>Batal</Button>
            <Button onClick={save} disabled={loading || uploading} className="bg-primary hover:bg-primary/90">
              {loading && <Loader2 className="w-4 h-4 animate-spin mr-1" />}
              {editId ? 'Simpan' : 'Publikasi'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}