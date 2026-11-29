import React, { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Image } from '@/components/ui/image';
import { useToast } from '@/components/ui/use-toast';
import { Upload, Trash2, ImageIcon, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { FileUpload } from '@/components/ui/file-upload';
import { getValidNamaDesa } from '@/lib/websiteSettings';

export default function IdentitasTab({ form, onChange }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const filePath = `logo/${Date.now()}-${file.name}`;
      const { data, error } = await supabase.storage.from('surat-pdf').upload(filePath, file, { cacheControl: '3600' });
      if (error) throw error;
      
      // Create signed URL (1 year expiry) for public access
      const { data: signedUrlData, error: urlError } = await supabase.storage
        .from('surat-pdf')
        .createSignedUrl(data.path, 31536000);
      
      if (urlError) throw urlError;
      
      onChange('logo_url', signedUrlData?.signedUrl || `/data/files/${data.path}`);
      toast({ title: 'Logo berhasil diunggah' });
    } catch (err) {
      toast({ title: 'Gagal mengunggah logo', description: err.message, variant: 'destructive' });
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-muted/40 p-5">
        <h3 className="font-semibold text-foreground mb-4">Identitas Instansi</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label htmlFor="nama-desa">Nama Desa / Instansi</Label>
            <Input
              id="nama-desa"
              placeholder="SIMDESTA"
              value={form.nama_desa || ''}
              onChange={(e) => onChange('nama_desa', e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Nama akan tampil di header, sidebar, footer, dan dokumen. Default: <span className="font-mono text-primary">SIMDESTA</span>
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="kabupaten">Kabupaten / Kota</Label>
            <Input
              id="kabupaten"
              placeholder="Kab. Bandung Barat"
              value={form.kabupaten || ''}
              onChange={(e) => onChange('kabupaten', e.target.value)}
            />
          </div>
          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="kecamatan">Kecamatan (Opsional)</Label>
            <Input
              id="kecamatan"
              placeholder="Padalarang"
              value={form.kecamatan || ''}
              onChange={(e) => onChange('kecamatan', e.target.value)}
            />
          </div>
        </div>
        <div className="mt-4 p-3 rounded-lg bg-card border border-border">
          <p className="text-sm font-medium text-foreground">Pratinjau Nama:</p>
          <p className="text-lg font-extrabold text-primary mt-1">{getValidNamaDesa(form)}</p>
          {form.kecamatan && form.kabupaten && (
            <p className="text-sm text-muted-foreground mt-0.5">
              {form.kecamatan}, {form.kabupaten}
            </p>
          )}
        </div>
      </div>

      <div>
        <Label>Logo Pemerintah Desa</Label>
        <div className="mt-3 flex flex-wrap items-center gap-5">
          <div className="w-24 h-24 rounded-2xl border border-border bg-muted flex items-center justify-center overflow-hidden">
            {form.logo_url ? (
              <Image src={form.logo_url} alt="Logo website" className="w-full h-full" fittingType="fit" />
            ) : (
              <ImageIcon className="w-8 h-8 text-muted-foreground/40" />
            )}
          </div>
          <div className="space-y-2">
            <FileUpload
              label=""
              accept="image/*"
              onChange={handleUpload}
              value={form.logo_url ? { name: 'logo' } : null}
              disabled={uploading}
              uploading={uploading}
              preview={form.logo_url ? form.logo_url : null}
              onRemove={() => onChange('logo_url', '')}
              buttonText="Unggah Logo"
              showFileName={true}
            />
            <p className="text-xs text-muted-foreground max-w-sm">
              Disarankan PNG berlatar transparan atau kotak. Logo tampil pada header dan footer portal smart desa.
            </p>
          </div>
        </div>
      </div>

      <div className="max-w-xl">
        <Label htmlFor="logo-url">Atau tempel tautan gambar logo</Label>
        <Input
          id="logo-url"
          className="mt-2"
          placeholder="https://..."
          value={form.logo_url || ''}
          onChange={(e) => onChange('logo_url', e.target.value)}
        />
        <p className="text-xs text-muted-foreground mt-2">Kosongkan untuk memakai ikon bawaan.</p>
      </div>
    </div>
  );
}