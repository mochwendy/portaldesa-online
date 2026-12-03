import React, { useState, useRef } from 'react';
import { createSupabaseEntity } from '@/api/supabaseAdapter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import { Image } from '@/components/ui/image';
import { Loader2, Upload, X, ImageIcon } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';

const KATEGORI = ['Kuliner', 'Kerajinan', 'Pertanian', 'Perdagangan', 'Jasa', 'Pariwisata', 'Lainnya'];

const initialForm = {
  nama_usaha: '',
  nama_pemilik: '',
  kategori: 'Kuliner',
  deskripsi: '',
  alamat: '',
  kontak: '',
  harga_range: '',
  gambar_url: '',
};

const UMKM_BUCKET = 'umkm';

export default function UmkmDaftarForm({ onSubmitted }) {
  const [form, setForm] = useState(initialForm);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [imagePreview, setImagePreview] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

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
      const fileName = `umkm-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${fileExt}`;
      const { error: uploadError } = await supabase.storage
        .from(UMKM_BUCKET)
        .upload(fileName, file, { cacheControl: '3600', upsert: false });
      if (uploadError) throw uploadError;
      const { data: urlData } = supabase.storage.from(UMKM_BUCKET).getPublicUrl(fileName);
      return urlData.publicUrl;
    } catch (err) {
      console.error('Upload error:', err);
      throw err;
    }
  };

  const handleUploadImage = async () => {
    const file = selectedFile;
    if (!file) {
      setError('Pilih file gambar terlebih dahulu');
      return;
    }
    setUploading(true);
    setError('');
    try {
      const publicUrl = await uploadImage(file);
      if (publicUrl) {
        setForm((f) => ({ ...f, gambar_url: publicUrl }));
        setImagePreview(publicUrl);
      }
    } catch (err) {
      setError('Gagal mengunggah gambar: ' + (err?.message || 'Unknown error'));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setSelectedFile(null);
    }
  };

  const handleRemoveImage = () => {
    setForm((f) => ({ ...f, gambar_url: '' }));
    setImagePreview(null);
    setSelectedFile(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.nama_usaha.trim() || !form.nama_pemilik.trim() || !form.kontak.trim()) {
      setError('Nama usaha, nama pemilik, dan kontak wajib diisi.');
      return;
    }
    
    let finalForm = { ...form };
    
    if (selectedFile && !form.gambar_url.startsWith('http')) {
      setUploading(true);
      try {
        const publicUrl = await uploadImage(selectedFile);
        if (publicUrl) {
          finalForm.gambar_url = publicUrl;
        }
      } catch (err) {
        setUploading(false);
        setError('Gagal mengunggah gambar: ' + (err?.message || 'Unknown error'));
        return;
      }
      setUploading(false);
    }

    setLoading(true);
    try {
      const entity = createSupabaseEntity('UMKM');
      const result = await entity.create({ ...finalForm, status: 'Aktif' });
      if (result.error) throw result.error;
      onSubmitted?.(result.data);
    } catch (err) {
      setError(err?.message || 'Gagal menyimpan data UMKM');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="bg-card border border-border rounded-2xl p-6 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="nama_usaha">Nama Usaha *</Label>
          <Input id="nama_usaha" placeholder="Contoh: Kopi Robusta Tagog" value={form.nama_usaha} onChange={set('nama_usaha')} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="nama_pemilik">Nama Pemilik *</Label>
          <Input id="nama_pemilik" placeholder="Nama warga pemilik usaha" value={form.nama_pemilik} onChange={set('nama_pemilik')} />
        </div>
        <div className="space-y-2">
          <Label>Kategori *</Label>
          <Select value={form.kategori} onValueChange={(v) => setForm((f) => ({ ...f, kategori: v }))}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {KATEGORI.map((k) => <SelectItem key={k} value={k}>{k}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="kontak">Nomor WhatsApp *</Label>
          <Input id="kontak" placeholder="08xxxxxxxxxx" value={form.kontak} onChange={set('kontak')} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="alamat">Alamat Usaha</Label>
          <Input id="alamat" placeholder="RT / RW / Dusun" value={form.alamat} onChange={set('alamat')} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="harga_range">Kisaran Harga</Label>
          <Input id="harga_range" placeholder="Contoh: Rp 10.000 - Rp 50.000" value={form.harga_range} onChange={set('harga_range')} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="deskripsi">Deskripsi Produk</Label>
        <Textarea id="deskripsi" rows={3} placeholder="Ceritakan produk atau jasa yang Anda tawarkan" value={form.deskripsi} onChange={set('deskripsi')} />
      </div>

      <div className="space-y-2">
        <Label>Foto Produk (opsional)</Label>
        <div className="space-y-3">
          {imagePreview ? (
            <div className="relative w-48 h-48 rounded-xl overflow-hidden border border-border">
              <Image src={imagePreview} alt="Preview foto produk" className="w-full h-full" fittingType="fill" />
              <button
                type="button"
                onClick={handleRemoveImage}
                className="absolute top-2 right-2 bg-black/60 text-white rounded-full p-1.5 hover:bg-black/80 transition-colors"
                aria-label="Hapus foto"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="w-48 h-48 rounded-xl border-2 border-dashed border-border flex items-center justify-center bg-muted/30">
              <ImageIcon className="w-10 h-10 text-muted-foreground" />
            </div>
          )}
          
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileSelect}
              className="hidden"
              id="umkm-front-image-upload"
              disabled={uploading}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="w-full sm:w-auto"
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
            <Button
              type="button"
              variant="outline"
              onClick={handleUploadImage}
              disabled={uploading || !fileInputRef.current?.files?.length}
              className="w-full sm:w-auto"
            >
              <ImageIcon className="w-4 h-4 mr-1" />
              Unggah ke Server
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

      {error && <p className="text-sm text-destructive">{error}</p>}

      <Button type="submit" disabled={loading || uploading} className="w-full sm:w-auto">
        {loading && <Loader2 className="w-4 h-4 animate-spin" />} Daftarkan UMKM Saya
      </Button>
    </form>
  );
}