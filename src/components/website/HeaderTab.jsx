import React, { useRef, useState } from 'react';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Image } from '@/components/ui/image';
import { useToast } from '@/components/ui/use-toast';
import { Upload, Trash2, ImageIcon, Loader2 } from 'lucide-react';
import { supabase } from '@/lib/supabaseClient';
import { FileUpload } from '@/components/ui/file-upload';
import { HERO_OPTIONS } from '@/lib/websiteSettings';

export default function HeaderTab({ form, onChange }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  const handleUpload = async (input) => {
    // Handle different parameter types from FileUpload component
    const file = input?.target?.files?.[0] || (Array.isArray(input) ? input[0] : (input instanceof File ? input : null));
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast({ title: 'Format tidak didukung', description: 'Gunakan JPG, PNG, atau WEBP', variant: 'destructive' });
      return;
    }
    setUploading(true);
    try {
      const filePath = `header/${Date.now()}-${file.name}`;
      const { data, error } = await supabase.storage.from('berita').upload(filePath, file, { cacheControl: '3600' });
      if (error) throw error;
      
      const { data: signedUrlData, error: urlError } = await supabase.storage
        .from('berita')
        .createSignedUrl(data.path, 31536000);
      
      if (urlError) throw urlError;
      
      onChange('header_image_url', signedUrlData?.signedUrl || `/data/files/${data.path}`);
      toast({ title: 'Foto header berhasil diunggah' });
    } catch (err) {
      toast({ title: 'Gagal mengunggah foto', description: err.message, variant: 'destructive' });
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-5 max-w-2xl">
      <div className="space-y-2">
        <Label htmlFor="hero-badge">Sapaan Pembuka</Label>
        <Input
          id="hero-badge"
          placeholder="Selamat Datang di Portal Smart Villages"
          value={form.hero_badge || ''}
          onChange={(e) => onChange('hero_badge', e.target.value)}
        />
        <p className="text-xs text-muted-foreground">Teks kecil di atas judul header.</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="hero-judul">Judul Header</Label>
        <Input
          id="hero-judul"
          placeholder="Desa Tagog Apu"
          value={form.hero_judul || ''}
          onChange={(e) => onChange('hero_judul', e.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="hero-deskripsi">Narasi Selamat Datang</Label>
        <Textarea
          id="hero-deskripsi"
          rows={4}
          placeholder="Mewujudkan desa mandiri, transparan, dan berdaya saing berbasis teknologi digital."
          value={form.hero_deskripsi || ''}
          onChange={(e) => onChange('hero_deskripsi', e.target.value)}
        />
        <p className="text-xs text-muted-foreground">
          Biarkan kosong untuk memakai teks bawaan (judul mengikuti nama desa, narasi mengikuti visi pada Profil Desa).
        </p>
      </div>

      <div className="space-y-2 max-w-md pt-4 border-t border-border">
        <Label>Layout Header Beranda</Label>
        <Select value={form.gaya_hero || 'tengah'} onValueChange={(v) => onChange('gaya_hero', v)}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {HERO_OPTIONS.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          Mengatur posisi teks sambutan pada header portal. Pilihan "polos" menghilangkan foto latar.
        </p>
      </div>

      <div className="space-y-4 pt-4 border-t border-border">
        <Label>Foto Latar Header Beranda</Label>
        <div className="flex flex-wrap items-center gap-4">
          <div className="w-32 h-20 rounded-xl border border-border bg-muted flex items-center justify-center overflow-hidden relative">
            {form.header_image_url ? (
              <>
                <Image src={form.header_image_url} alt="Foto header" className="w-full h-full" fittingType="cover" />
                <button
                  type="button"
                  onClick={() => onChange('header_image_url', '')}
                  className="absolute top-1 right-1 w-6 h-6 rounded-full bg-red-500 text-white flex items-center justify-center text-xs hover:bg-red-600 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            ) : (
              <ImageIcon className="w-6 h-6 text-muted-foreground/40" />
            )}
          </div>
          <div className="space-y-2 flex-1 min-w-[200px]">
            <FileUpload
              label=""
              accept="image/jpeg,image/png,image/webp"
              onChange={handleUpload}
              value={form.header_image_url ? { name: 'header-image' } : null}
              disabled={uploading}
              uploading={uploading}
              preview={form.header_image_url ? form.header_image_url : null}
              onRemove={() => onChange('header_image_url', '')}
              buttonText="Unggah Foto Header"
              showFileName={true}
            />
            <p className="text-xs text-muted-foreground max-w-sm">
              Format: JPG, PNG, WEBP. Disarankan rasio 16:9 atau 4:3. Foto tampil sebagai latar header ketika layout menggunakan foto desa.
            </p>
          </div>
        </div>

        <div className="max-w-xl">
          <Label htmlFor="header-image-url">Atau tempel tautan gambar header</Label>
          <Input
            id="header-image-url"
            className="mt-2"
            placeholder="https://..."
            value={form.header_image_url || ''}
            onChange={(e) => onChange('header_image_url', e.target.value)}
          />
          <p className="text-xs text-muted-foreground mt-2">Kosongkan untuk tidak memakai foto latar.</p>
        </div>
      </div>
    </div>
  );
}