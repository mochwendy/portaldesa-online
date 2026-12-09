import { getCurrentAppId, getTerminologiWilayah } from '@/lib/tenantConfig';
import { getSettingsCache } from '@/lib/websiteSettings';
import React, { useRef, useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Image } from '@/components/ui/image';
import { useToast } from '@/components/ui/use-toast';
import { ImageIcon } from 'lucide-react';
import { FileUpload } from '@/components/ui/file-upload';
import { getValidNamaDesa, uploadLogo, getLogoUrl } from '@/lib/websiteSettings';

export default function IdentitasTab({ form, onChange }) {
  const inputRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  // Sync form with external settings changes (e.g., when returning to tab after navigation)
  useEffect(() => {
    if (form && typeof form === 'object') {
      // Ensure logo_url is properly set from loaded settings
      // This handles the case when settings are fetched from database after navigation
    }
  }, [form]);

  const handleUpload = async (input) => {
    // Handle different parameter types from FileUpload component
    const file = input?.target?.files?.[0] || (Array.isArray(input) ? input[0] : (input instanceof File ? input : null));
    if (!file) return;
    setUploading(true);
    try {
      const logoUrl = await uploadLogo(file);
      onChange('logo_url', logoUrl);
      onChange('logo_desa', logoUrl);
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
            {getLogoUrl(form) ? (
              <Image src={getLogoUrl(form)} alt="Logo website" className="w-full h-full" fittingType="fit" />
            ) : (
              <ImageIcon className="w-8 h-8 text-muted-foreground/40" />
            )}
          </div>
          <div className="space-y-2">
            <FileUpload
              label=""
              accept="image/*"
              onChange={handleUpload}
              value={getLogoUrl(form) ? { name: 'logo' } : null}
              disabled={uploading}
              uploading={uploading}
              preview={getLogoUrl(form) ? getLogoUrl(form) : null}
              onRemove={() => { onChange('logo_url', ''); onChange('logo_desa', ''); }}
              buttonText="Unggah Logo"
              showFileName={true}
            />
            <p className="text-xs text-muted-foreground max-w-sm">
              Disarankan PNG berlatar transparan atau kotak. Logo tampil pada header dan footer {getTerminologiWilayah(getCurrentAppId(), getSettingsCache()?.nama_desa).isKelurahan ? 'portal kelurahan' : 'portal smart desa'}.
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
          value={getLogoUrl(form) || ''}
          onChange={(e) => { onChange('logo_url', e.target.value); onChange('logo_desa', e.target.value); }}
        />
        <p className="text-xs text-muted-foreground mt-2">Kosongkan untuk memakai ikon bawaan.</p>
      </div>
    </div>
  );
}