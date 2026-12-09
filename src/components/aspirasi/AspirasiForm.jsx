import { getCurrentAppId, getTerminologiWilayah } from '@/lib/tenantConfig';
import { getSettingsCache } from '@/lib/websiteSettings';
import React, { useState, useRef, useEffect } from 'react';
import { supabaseSubmitAspirasi, supabaseCekNikPenduduk } from '@/api/supabaseAdapter';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { AlertCircle, CheckCircle, CheckCircle2, Loader2, Send, X, MessageSquare, ExternalLink } from 'lucide-react';
import { buildWaMeLink, sendAspirasiPengajuanNotification } from '@/lib/whatsappService';
import { FileUpload } from '@/components/ui/file-upload';

export const getKategoriOptions = () => {
  const jenis = getTerminologiWilayah(getCurrentAppId(), getSettingsCache()?.nama_desa).jenis.toLowerCase();
  return [
    { value: 'Pengaduan', label: 'Pengaduan', desc: 'Laporkan masalah pelayanan, infrastruktur, atau ketertiban.' },
    { value: 'Aspirasi', label: 'Aspirasi', desc: `Sampaikan ide dan usulan perbaikan untuk ${jenis}.` },
    { value: 'Permintaan Informasi', label: 'Permintaan Informasi', desc: `Minta data atau informasi publik ${jenis}.` },
  ];
};

export const KATEGORI_OPTIONS = getKategoriOptions();

const EMPTY = { nama: '', nik: '', no_telepon: '', kategori: 'Pengaduan', judul: '', isi: '' };
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export default function AspirasiForm() {
  const [form, setForm] = useState(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [ticket, setTicket] = useState(null);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [nikStatus, setNikStatus] = useState('idle'); // idle | checking | valid | invalid
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  useEffect(() => {
    const nik = form.nik.trim();
    if (nik.length !== 16) { setNikStatus('idle'); return undefined; }
    let batal = false;
    setNikStatus('checking');
    const timer = setTimeout(async () => {
      try {
        const data = await supabaseCekNikPenduduk({ nik });
        if (batal) return;
        if (data?.terdaftar) {
          setNikStatus('valid');
          if (!form.nama) onChange('nama', data.nama_lengkap || data.nama || '');
          if (!form.no_telepon) onChange('no_telepon', data.no_wa || '');
        } else {
          setNikStatus('invalid');
        }
      } catch { if (!batal) setNikStatus('idle'); }
    }, 500);
    return () => { batal = true; clearTimeout(timer); };
  }, [form.nik]);

  const onChange = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handlePhotoSelect = (input) => {
    const file = input?.target?.files?.[0] || (Array.isArray(input) ? input[0] : input);
    if (!file) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Format file tidak didukung. Gunakan JPG, PNG, atau WEBP.');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError('Ukuran foto terlalu besar. Maksimal 5 MB.');
      return;
    }

    setError('');
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setPhotoPreview(ev.target.result);
    reader.readAsDataURL(file);
  };

  const clearPhoto = () => {
    setPhotoFile(null);
    setPhotoPreview('');
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  };

  const submit = async (event) => {
    event.preventDefault();
    setError('');

    const nikTrim = form.nik.trim();
    if (!/^\d{16}$/.test(nikTrim)) {
      setError('NIK harus terdiri dari 16 digit angka sesuai KTP.');
      return;
    }

    const namaTrim = (form.nama || '').trim();
    if (!namaTrim || namaTrim.length < 3) {
      setError('Nama lengkap wajib diisi minimal 3 karakter.');
      return;
    }

    setSubmitting(true);
    if (nikStatus !== 'valid') {
      setError('NIK harus terdaftar dalam data penduduk desa.');
      setSubmitting(false);
      return;
    }
    try {
      const payload = { ...form };
      if (photoFile) {
        payload.foto_bukti = photoFile;
      }

      const result = await supabaseSubmitAspirasi(payload);

      if (result.error) {
        setError(result.error);
        return;
      }

      if (!result.success || !result.data) {
        setError('Gagal mengirim aspirasi. Silakan coba lagi.');
        return;
      }

      const ticketData = result.data;

      const targetPhone = ticketData?.no_telepon || ticketData?.no_wa || form.no_telepon;
      if (targetPhone) {
        try {
          await sendAspirasiPengajuanNotification({
            nama: ticketData?.nama || form.nama,
            no_telepon: targetPhone,
            kategori: ticketData?.kategori || form.kategori,
            judul: ticketData?.judul || form.judul,
            nomor_tiket: ticketData?.nomor_tiket || ticketData?.id || "-",
          });
        } catch (waErr) {
          console.error('Gagal mengirim notifikasi WhatsApp:', waErr);
        }
      }

      setTicket({ ...ticketData, nama: ticketData.nama || form.nama });
      setForm(EMPTY);
      clearPhoto();
    } catch (err) {
      setError(err?.response?.data?.error || err?.message || 'Gagal mengirim aspirasi. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  if (ticket) {
    const waMeLink = ticket?.no_telepon ? buildWaMeLink(ticket.no_telepon, `Halo, saya ingin memastikan aspirasi dengan nomor tiket ${ticket.nomor_tiket}.`) : null;
    
    return (
      <div>
        <section className="bg-primary text-primary-foreground py-12">
          <div className="max-w-7xl mx-auto px-4">
            <h1 className="text-3xl md:text-4xl font-extrabold">Aspirasi Warga</h1>
          </div>
        </section>
        <div className="max-w-2xl mx-auto px-4 py-14 text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-5">
            <CheckCircle2 className="w-8 h-8 text-emerald-600" />
          </div>
          <h2 className="text-2xl font-extrabold mb-2">Aspirasi Berhasil Dikirim!</h2>
          <p className="text-muted-foreground mb-5">
            Aspirasi Anda telah diajukan dan akan ditinjau oleh perangkat desa. Anda akan menerima
            notifikasi WhatsApp saat status diperbarui.
          </p>
          {ticket?.nomor_tiket && (
            <div className="bg-card rounded-2xl border border-border p-5 text-left mb-5">
              <h3 className="font-bold mb-2">Nomor Tiket Aspirasi</h3>
              <p className="text-lg font-mono text-primary mb-3">{ticket.nomor_tiket}</p>
              <p className="text-sm text-muted-foreground">
                Simpan nomor tiket ini untuk memantau status aspirasi Anda
              </p>
            </div>
          )}
          <div className="bg-card rounded-2xl border border-border p-5 text-left mb-5">
            <h3 className="font-bold mb-2">Langkah Selanjutnya:</h3>
            <ol className="space-y-2 text-sm text-muted-foreground">
              <li>1. Aspirasi Anda akan ditinjau oleh perangkat desa</li>
              <li>2. Anda akan menerima notifikasi WhatsApp saat status diperbarui</li>
              <li>3. Cek riwayat aspirasi Anda melalui portal warga</li>
            </ol>
          </div>
          {waMeLink && (
            <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4 mb-5 text-left">
              <p className="font-medium text-primary mb-3 flex items-center gap-2">
                <MessageSquare className="w-5 h-5" /> Belum menerima notifikasi WhatsApp?
              </p>
              <p className="text-sm text-muted-foreground mb-3">
                Jika notifikasi otomatis belum tiba, Anda bisa mengirim pesan manual ke admin desa:
              </p>
              <a
                href={waMeLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
              >
                <Send className="w-4 h-4" /> Kirim via WhatsApp (wa.me)
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          )}
          <Button onClick={() => setTicket(null)} className="bg-primary hover:bg-primary/90 w-full">
            Kirim Aspirasi Lain
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="nama">Nama Lengkap (sesuai KTP)</Label>
          <Input
            id="nama"
            value={form.nama}
            onChange={(e) => onChange('nama', e.target.value)}
            placeholder="Contoh: Ahmad Suryana"
            className="mt-1.5"
          />
        </div>
        <div>
          <Label htmlFor="nik">NIK (16 digit)</Label>
          <Input
            id="nik"
            inputMode="numeric"
            maxLength={16}
            value={form.nik}
            onChange={(e) => onChange('nik', e.target.value.replace(/\D/g, ''))}
            placeholder="32xxxxxxxxxxxxxx"
            className="mt-1.5 font-mono"
          />
          {nikStatus === 'checking' && (
            <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
              <Loader2 className="w-3 h-3 animate-spin" /> Memeriksa NIK...
            </p>
          )}
          {nikStatus === 'valid' && (
            <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1">
              <CheckCircle className="w-3 h-3" /> NIK terdaftar
            </p>
          )}
          {nikStatus === 'invalid' && (
            <p className="text-xs text-destructive mt-1 flex items-start gap-1">
              <AlertCircle className="w-3 h-3 mt-0.5 shrink-0" />
              NIK tidak ditemukan.
            </p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="telepon">Nomor WhatsApp</Label>
          <Input
            id="telepon"
            inputMode="tel"
            value={form.no_telepon}
            onChange={(e) => onChange('no_telepon', e.target.value)}
            placeholder="08xxxxxxxxxx"
            className="mt-1.5"
          />
        </div>
        <div>
          <Label htmlFor="judul">Judul / Ringkasan</Label>
          <Input
            id="judul"
            value={form.judul}
            onChange={(e) => onChange('judul', e.target.value)}
            placeholder="Contoh: Lampu jalan RT 03 padam"
            className="mt-1.5"
          />
        </div>
      </div>

      <div>
        <Label>Kategori</Label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-1.5">
          {getKategoriOptions().map((opt) => {
            const active = form.kategori === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => onChange('kategori', opt.value)}
                className={`text-left rounded-xl border p-3 transition-colors ${
                  active ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-border hover:border-primary/40'
                }`}
              >
                <p className="text-sm font-semibold">{opt.label}</p>
                <p className="text-xs text-muted-foreground mt-1 leading-snug">{opt.desc}</p>
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <Label htmlFor="isi">Uraian Lengkap</Label>
        <Textarea
          id="isi"
          rows={6}
          value={form.isi}
          onChange={(e) => onChange('isi', e.target.value)}
          placeholder="Jelaskan laporan, aspirasi, atau informasi yang dibutuhkan secara rinci (waktu, lokasi, dan kronologi)."
          className="mt-1.5"
        />
      </div>

      <div>
        <Label>Foto Bukti Pendukung (opsional)</Label>
        <p className="text-xs text-muted-foreground mt-1 mb-2">
          Unggah foto bukti laporan (JPG, PNG, WEBP, maks. 5 MB) atau ambil langsung dari kamera.
        </p>

        {photoPreview ? (
          <div className="mt-2 relative inline-block">
            <img
              src={photoPreview}
              alt="Preview foto bukti"
              className="max-w-xs max-h-64 rounded-xl border border-border object-cover"
            />
            <button
              type="button"
              onClick={clearPhoto}
              className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-destructive text-white flex items-center justify-center shadow-md hover:bg-destructive/90"
              title="Hapus foto"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row gap-2 mt-1">
            <FileUpload
              label=""
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoSelect}
              value={photoFile}
              disabled={submitting}
              uploading={submitting}
              buttonText="Pilih File Foto"
              showFileName={true}
            />
            <FileUpload
              label=""
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              onChange={handlePhotoSelect}
              value={photoFile}
              disabled={submitting}
              uploading={submitting}
              buttonText="Ambil Foto Kamera"
              showFileName={true}
            />
          </div>
        )}
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 justify-between pt-1">
        <p className="text-xs text-muted-foreground">
          Data Anda hanya digunakan untuk verifikasi kependudukan dan tindak lanjut aspirasi.
        </p>
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/80 p-3 text-xs text-emerald-900 flex items-start gap-2.5">
  <svg
    className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
    />
  </svg>
  <p className="leading-relaxed">
    <strong>Pelindungan Data Pribadi:</strong> Portal ini mematuhi{' '}
    <strong>UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)</strong> — dokumen &amp; statistik publik tidak menampilkan NIK atau data sensitif warga secara terbuka.
  </p>
</div>

        <Button type="submit" disabled={submitting}>
          {submitting ? <Loader2 className="w-4 h-4 mr-1 animate-spin" /> : <Send className="w-4 h-4 mr-1" />}
          Kirim Aspirasi
        </Button>
      </div>
    </form>
  );
}