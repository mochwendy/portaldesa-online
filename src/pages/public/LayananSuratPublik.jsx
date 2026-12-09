import { getCurrentAppId, getTerminologiWilayah } from '@/lib/tenantConfig';
import { getSettingsCache } from '@/lib/websiteSettings';
import React, { useState, useEffect } from 'react';
import { supabaseCekNikPenduduk } from '@/api/supabaseAdapter';
import { FileText, CheckCircle, ArrowRight, Phone, Loader2, AlertCircle, MessageSquare, Send, ExternalLink } from 'lucide-react';
import PengajuanDitolak from '@/components/public/PengajuanDitolak';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import { Link } from 'react-router-dom';
import { SURAT_NAMES } from '@/lib/suratTemplates';
import { getSuratFields } from '@/lib/suratFieldConfig';
import { toast } from '@/components/ui/use-toast';
import { sendPengajuanNotification, updatePendudukWhatsApp, buildWaMeLink } from '@/lib/whatsappService';
import { createSupabaseEntity } from '@/api/supabaseAdapter';

const jenisSurat = SURAT_NAMES;

const today = new Date().toISOString().split('T')[0];

const EMPTY_FORM = {
  nomor_surat: '',
  nik_pemohon: '',
  nama_pemohon: '',
  no_telepon: '',
  jenis_surat: jenisSurat[0],
  keperluan: '',
  tanggal_pengajuan: today,
  catatan: '',
  extras: {},
  // Additional fields for auto-fill
  tempat_lahir: '',
  tanggal_lahir: '',
  jenis_kelamin: '',
  alamat: '',
  rt: '',
  rw: '',
  kelurahan: '',
  kecamatan: '',
  kabupaten: '',
  provinsi: '',
  kode_pos: '',
  pekerjaan: '',
  status_perkawinan: '',
  no_kk: '',
  agama: '',
  pendidikan: '',
  gol_darah: '',
  email: '',
};

export default function LayananSuratPublik() {
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [successData, setSuccessData] = useState(null);
  const [nikStatus, setNikStatus] = useState('idle'); // idle | checking | valid | invalid
  const [nikNama, setNikNama] = useState('');
  const [ditolak, setDitolak] = useState(null);

  const kosongkan = () => setForm({ ...EMPTY_FORM, jenis_surat: form.jenis_surat, tanggal_pengajuan: today });

  // Validasi NIK otomatis: berjalan sendiri begitu 16 digit terisi.
  useEffect(() => {
    const nik = form.nik_pemohon.replace(/\D/g, '');
    setNikNama('');
    if (nik.length !== 16) { setNikStatus('idle'); return undefined; }
    let batal = false;
    setNikStatus('checking');
    const timer = setTimeout(async () => {
      try {
        const data = await supabaseCekNikPenduduk({ nik });
        if (batal) return;
        if (data?.terdaftar) {
          setNikStatus('valid');
          setNikNama(data.nama_lengkap || data.nama || '');
          
          // Auto-fill all biodata fields from the lookup result
          const updatedForm = { ...form };
          
          // Always auto-fill nama_pemohon if empty
          if (!updatedForm.nama_pemohon) {
            updatedForm.nama_pemohon = data.nama_lengkap || data.nama || '';
          }
          
          // Auto-fill other fields if they exist in the response
          if (data.tempat_lahir) updatedForm.tempat_lahir = data.tempat_lahir;
          if (data.tanggal_lahir) updatedForm.tanggal_lahir = data.tanggal_lahir;
          if (data.jenis_kelamin) updatedForm.jenis_kelamin = data.jenis_kelamin;
          if (data.alamat) updatedForm.alamat = data.alamat;
          if (data.rt) updatedForm.rt = data.rt;
          if (data.rw) updatedForm.rw = data.rw;
          if (data.kelurahan) updatedForm.kelurahan = data.kelurahan;
          if (data.kecamatan) updatedForm.kecamatan = data.kecamatan;
          if (data.kabupaten) updatedForm.kabupaten = data.kabupaten;
          if (data.provinsi) updatedForm.provinsi = data.provinsi;
          if (data.kode_pos) updatedForm.kode_pos = data.kode_pos;
          if (data.pekerjaan) updatedForm.pekerjaan = data.pekerjaan;
          if (data.status_perkawinan) updatedForm.status_perkawinan = data.status_perkawinan;
          if (data.no_kk) updatedForm.no_kk = data.no_kk;
          if (data.agama) updatedForm.agama = data.agama;
          if (data.pendidikan) updatedForm.pendidikan = data.pendidikan;
          if (data.gol_darah) updatedForm.gol_darah = data.gol_darah;
          if (data.email) updatedForm.email = data.email;
          
          // Auto-fill WhatsApp/Telepon from Penduduk data (no_wa, no_hp, or telepon)
          if (!updatedForm.no_telepon) {
            const waFromPenduduk = data.no_wa || data.no_hp || data.telepon;
            if (waFromPenduduk) {
              updatedForm.no_telepon = waFromPenduduk;
            }
          }
          
          setForm(updatedForm);
        } else {
          setNikStatus('invalid');
        }
      } catch { if (!batal) setNikStatus('idle'); }
    }, 500);
    return () => { batal = true; clearTimeout(timer); };
  }, [form.nik_pemohon]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (nikStatus === 'checking') {
      toast({ title: 'Gagal', description: 'Harap tunggu hingga validasi NIK selesai.', variant: 'destructive' });
      return;
    }
    if (nikStatus !== 'valid') {
      toast({ title: 'Gagal', description: 'NIK harus valid terlebih dahulu.', variant: 'destructive' });
      return;
    }
    setSubmitting(true);
    try {
      // Map form data to SuratKeterangan structure
      const {
        nik_pemohon,
        nama_pemohon,
        no_telepon,
        jenis_surat,
        keperluan,
        tanggal_pengajuan,
        alamat,
        rt,
        rw,
        kelurahan,
        kecamatan,
        kabupaten,
        provinsi,
        kode_pos,
        pekerjaan,
        status_perkawinan,
        no_kk,
        agama,
        pendidikan,
        gol_darah,
        email,
        tempat_lahir,
        tanggal_lahir,
        jenis_kelamin,
        status_kependudukan,
        // Additional fields from auto-fill
      } = form;
      
      // Create SuratKeterangan record via Supabase
      const suratEntity = createSupabaseEntity('SuratKeterangan');
      const nowDate = new Date();
      const now = nowDate.toISOString();
      
      // Generate nomor_tiket for tracking
      const stamp = `${nowDate.getFullYear()}${String(nowDate.getMonth() + 1).padStart(2, '0')}${String(nowDate.getDate()).padStart(2, '0')}`;
      const nomorTiket = `SRT-${stamp}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      
      // Payload data untuk kolom JSONB 'data' (tanpa wrapper id/created_at/updated_at - ditangani oleh create())
      const recordData = {
        nomor_surat: nomorTiket,
        nik_pemohon,
        nama_pemohon,
        no_telepon,
        jenis_surat,
        keperluan,
        tanggal_pengajuan,
        alamat,
        rt,
        rw,
        kelurahan,
        kecamatan,
        kabupaten,
        provinsi,
        kode_pos,
        pekerjaan,
        status_perkawinan,
        no_kk,
        agama,
        pendidikan,
        gol_darah,
        email,
        tempat_lahir,
        tanggal_lahir,
        jenis_kelamin,
        status_kependudukan,
        status: 'Diajukan',
        channel: 'Portal Warga',
        tanggal_diterima: now,
        created_date: now,
        updated_date: now
      };
      
      const { data, error } = await suratEntity.create(recordData);
      
      if (error) throw error;
      
      // WhatsApp notification is now handled by LayananSuratPublik.jsx via whatsappService.js
      
      if (data) {
        const successSurat = { ...form, nomor_surat: nomorTiket };
        
        // Trigger WhatsApp notification (non-blocking)
        sendPengajuanNotification(successSurat).catch(err => 
          console.warn('[LayananSuratPublik] WA notification failed:', err)
        );
        
        // Update Penduduk WA number if provided (non-blocking, separate try/catch)
        try {
          if (form.nik_pemohon && form.no_telepon) {
            await updatePendudukWhatsApp(form.nik_pemohon, form.no_telepon);
          }
        } catch (waUpdateErr) {
          console.warn('[LayananSuratPublik] Failed to update Penduduk WA:', waUpdateErr);
        }
        
        setSuccess(true); 
        setSuccessData(successSurat); 
        kosongkan(); 
        setNikStatus('idle'); 
        toast({ title: 'Berhasil', description: 'Pengajuan surat berhasil dikirim.', variant: 'default' });
      }
    } catch (err) {
      console.error(err);
      toast({ title: 'Gagal', description: err?.response?.data?.error || 'Gagal mengajukan surat. Silakan coba lagi.', variant: 'destructive' });
    } finally { setSubmitting(false); }
  };

  if (ditolak) {
    return (
      <PengajuanDitolak
        nomor_surat={ditolak.nomor_surat}
        alasan={ditolak.alasan}
        onReset={() => { setDitolak(null); kosongkan(); setNikStatus('idle'); }}
      />
    );
  }

  if (success) {
    const waMeLink = successData?.no_telepon ? buildWaMeLink(successData.no_telepon, `Halo, saya ingin memastikan pengajuan surat dengan kode ${successData.nomor_surat}.`) : null;
    
    return (
      <div>
        <section className="bg-primary text-primary-foreground py-12">
          <div className="max-w-7xl mx-auto px-4">
            <h1 className="text-3xl md:text-4xl font-extrabold">Layanan Surat Online</h1>
          </div>
        </section>
        <div className="max-w-2xl mx-auto px-4 py-14 text-center">
          <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-5">
            <CheckCircle className="w-8 h-8 text-emerald-600" />
          </div>
          <h2 className="text-2xl font-extrabold mb-2">Pengajuan Berhasil!</h2>
          <p className="text-muted-foreground mb-5">
            Surat Anda telah diajukan dan akan diproses oleh perangkat {getTerminologiWilayah(getCurrentAppId(), getSettingsCache()?.nama_desa).jenis.toLowerCase()}. Anda akan menerima
            notifikasi WhatsApp saat surat selesai diproses.
          </p>
          {successData?.nomor_surat && (
            <div className="bg-card rounded-2xl border border-border p-5 text-left mb-5">
              <h3 className="font-bold mb-2">Nomor Tiket Pengajuan</h3>
              <p className="text-lg font-mono text-primary mb-3">{successData.nomor_surat}</p>
              <p className="text-sm text-muted-foreground">
                Simpan nomor tiket ini untuk memantau status surat Anda
              </p>
            </div>
          )}
          <div className="bg-card rounded-2xl border border-border p-5 text-left mb-5">
            <h3 className="font-bold mb-2">Langkah Selanjutnya:</h3>
            <ol className="space-y-2 text-sm text-muted-foreground">
              <li>1. Pengajuan Anda akan ditinjau oleh perangkat {getTerminologiWilayah(getCurrentAppId(), getSettingsCache()?.nama_desa).jenis.toLowerCase()}</li>
              <li>2. Anda akan menerima notifikasi WhatsApp saat status diperbarui</li>
              <li>3. Ambil surat di Kantor {getTerminologiWilayah(getCurrentAppId(), getSettingsCache()?.nama_desa).jenis} atau dapatkan link unduhan surat dengan TTE melalui WA setelah selesai diproses</li>
            </ol>
          </div>
          {waMeLink && (
            <div className="bg-primary/5 border border-primary/20 rounded-2xl p-4 mb-5 text-left">
              <p className="font-medium text-primary mb-3 flex items-center gap-2">
                <MessageSquare className="w-5 h-5" /> Belum menerima notifikasi WhatsApp?
              </p>
              <p className="text-sm text-muted-foreground mb-3">
                Jika notifikasi otomatis belum tiba, Anda bisa mengirim pesan manual ke admin {getTerminologiWilayah(getCurrentAppId(), getSettingsCache()?.nama_desa).jenis.toLowerCase()}:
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
          <Button onClick={() => setSuccess(false)} className="bg-primary hover:bg-primary/90 w-full">
            Ajukan Surat Lain
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <section className="bg-primary text-primary-foreground py-12">
        <div className="max-w-7xl mx-auto px-4">
          <h1 className="text-3xl md:text-4xl font-extrabold mb-2">Layanan Surat Online</h1>
          <p className="text-primary-foreground/70">Ajukan surat keterangan tanpa datang ke kantor {getTerminologiWilayah(getCurrentAppId(), getSettingsCache()?.nama_desa).jenis.toLowerCase()} — cukup isi formulir di bawah</p>
        </div>
      </section>

      <div className="max-w-2xl mx-auto px-4 py-8">
        <div className="bg-card rounded-2xl border border-border p-5 md:p-7">
          <div className="flex items-center gap-3 mb-5 pb-5 border-b border-border">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-lg">Formulir Pengajuan Surat</h2>
              <p className="text-sm text-muted-foreground">Lengkapi data berikut dengan benar</p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>NIK <span className="text-destructive">*</span></Label>
                <Input
                  required
                  value={form.nik_pemohon}
                  onChange={(e) => setForm({ ...form, nik_pemohon: e.target.value.replace(/\D/g, '') })}
                  placeholder="16 digit NIK"
                  maxLength={16}
                  inputMode="numeric"
                />
                {nikStatus === 'checking' && (
                  <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    <Loader2 className="w-3 h-3 animate-spin" /> Memeriksa NIK...
                  </p>
                )}
                {nikStatus === 'valid' && (
                  <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" /> NIK terdaftar{nikNama ? `: ${nikNama}` : ''}
                  </p>
                )}
                {nikStatus === 'invalid' && (
                  <p className="text-xs text-destructive mt-1 flex items-start gap-1">
                    <AlertCircle className="w-3 h-3 mt-0.5 shrink-0" />
                    NIK tidak terdaftar. Pengajuan akan ditolak — hubungi Kantor {getTerminologiWilayah(getCurrentAppId(), getSettingsCache()?.nama_desa).jenis} pada jam layanan untuk verifikasi atau registrasi ulang data penduduk.
                  </p>
                )}
              </div>
              <div>
                <Label>Nama Lengkap <span className="text-destructive">*</span></Label>
                <Input
                  required
                  value={form.nama_pemohon}
                  onChange={(e) => setForm({ ...form, nama_pemohon: e.target.value })}
                  placeholder="Sesuai KTP"
                />
              </div>
            </div>

            <div>
              <Label>Nomor WhatsApp <span className="text-destructive">*</span></Label>
              <Input
                required
                value={form.no_telepon}
                onChange={(e) => setForm({ ...form, no_telepon: e.target.value })}
                placeholder="08xx-xxxx-xxxx (untuk notifikasi)"
              />
              <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                <Phone className="w-3 h-3" /> Notifikasi status akan dikirim ke nomor ini
              </p>
            </div>

            <div>
              <Label>Jenis Surat <span className="text-destructive">*</span></Label>
              <Select value={form.jenis_surat} onValueChange={(v) => setForm({ ...form, jenis_surat: v, extras: {} })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {jenisSurat.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            {getSuratFields(form.jenis_surat).map((field) => (
              <div key={field.name}>
                <Label>{field.label} {field.required && <span className="text-destructive">*</span>}</Label>
                {field.type === 'textarea' ? (
                  <Textarea
                    required={field.required}
                    value={form.extras[field.name] || ''}
                    onChange={(e) => setForm({ ...form, extras: { ...form.extras, [field.name]: e.target.value } })}
                    placeholder={field.placeholder}
                    rows={3}
                  />
                ) : field.type === 'select' ? (
                  <Select value={form.extras[field.name] || ''} onValueChange={(v) => setForm({ ...form, extras: { ...form.extras, [field.name]: v } })}>
                    <SelectTrigger><SelectValue placeholder={field.placeholder} /></SelectTrigger>
                    <SelectContent>
                      {field.options?.map((opt) => <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                ) : (
                  <Input
                    required={field.required}
                    type={field.type}
                    value={form.extras[field.name] || ''}
                    onChange={(e) => setForm({ ...form, extras: { ...form.extras, [field.name]: e.target.value } })}
                    placeholder={field.placeholder}
                  />
                )}
              </div>
            ))}

            <div>
              <Label>Keperluan <span className="text-destructive">*</span></Label>
              <Textarea
                required
                value={form.keperluan}
                onChange={(e) => setForm({ ...form, keperluan: e.target.value })}
                placeholder="Jelaskan keperluan pengajuan surat..."
                rows={3}
              />
            </div>

            <div>
              <Label>Tanggal Pengajuan</Label>
              <Input type="date" value={form.tanggal_pengajuan} onChange={(e) => setForm({ ...form, tanggal_pengajuan: e.target.value })} />
            </div>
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

            <Button type="submit" disabled={submitting} className="w-full bg-primary hover:bg-primary/90">
              {submitting ? 'Mengajukan...' : 'Ajukan Surat'}
              {!submitting && <ArrowRight className="w-4 h-4" />}
            </Button>
          </form>
        </div>

        <p className="text-center text-sm text-muted-foreground mt-5">
          Sudah mengajukan? Cek status di{' '}
          <Link to="/admin/surat" className="text-primary font-medium hover:underline">Dashboard Admin</Link>
          {' '}atau hubungi kantor {getTerminologiWilayah(getCurrentAppId(), getSettingsCache()?.nama_desa).jenis.toLowerCase()}.
        </p>
      </div>
    </div>
  );
}