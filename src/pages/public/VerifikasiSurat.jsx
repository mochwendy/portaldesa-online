import { getValidNamaDesa } from '@/lib/websiteSettings';
import { getCurrentAppId, getTerminologiWilayah } from '@/lib/tenantConfig';
import { getSettingsCache } from '@/lib/websiteSettings';
import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { supabase, isSupabaseConfigured } from '@/lib/supabaseClient';
import { ShieldCheck, Search, Loader2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import VerifikasiSuratHasil from '@/components/surat/VerifikasiSuratHasil';
import { transformRow } from '@/api/supabaseAdapter';
import useWebsiteSettings from '@/hooks/useWebsiteSettings';

export default function VerifikasiSurat() {
  const { settings } = useWebsiteSettings();
  const { kode: kodeParam } = useParams();
  const kodeQuery = new URLSearchParams(window.location.search).get('kode') || '';
  const kodeAwal = kodeParam || kodeQuery;
  const [kode, setKode] = useState(kodeAwal);
  const [loading, setLoading] = useState(false);
  const [hasil, setHasil] = useState(null);
  const [error, setError] = useState('');

  const cek = async (nilai) => {
    const bersih = String(nilai || '').trim().toUpperCase();
    if (!bersih) {
      setError('Masukkan kode verifikasi yang tertera pada QR surat.');
      return;
    }
    setLoading(true);
    setError('');
    setHasil(null);
    try {
      if (!isSupabaseConfigured()) {
        setError('Supabase tidak dikonfigurasi. Silakan hubungi administrator.');
        return;
      }
      
      const { data, error: dbError } = await supabase
        .from('SuratKeterangan')
        .select('*')
        .eq('data->>kode_verifikasi', bersih)
        .single();
      
      if (dbError || !data) {
        setError('Surat dengan kode verifikasi tersebut tidak ditemukan.');
        return;
      }
      
      const surat = transformRow(data);
      
      // Build verification result - include all fields needed by VerifikasiSuratHasil
      const verificationResult = {
        valid: true,
        kode_verifikasi: surat.kode_verifikasi || bersih,
        nomor_surat: surat.nomor_surat || '-',
        jenis_surat: surat.jenis_surat || '-',
        keperluan: surat.keperluan || '-',
        tanggal_surat: surat.tanggal_surat || '-',
        status: surat.status || '-',
        nama_pemohon: surat.nama_pemohon || '-',
        nik_pemohon: surat.nik_pemohon || '-',
        atas_nama: surat.atas_nama || false,
        pejabat_nama: surat.pejabat_nama || '-',
        pejabat_jabatan: surat.pejabat_jabatan || '-',
        tipe_ttd: surat.tipe_ttd || '-',
        pdf_file_uri: surat.pdf_file_uri || '',
        waktu_ttd: surat.waktu_ttd || surat.tanggal_surat || new Date().toISOString(),
        profil: {
          nama_desa: surat.nama_desa || settings?.nama_desa || getTerminologiWilayah(getCurrentAppId(), settings?.nama_desa).jenis,
          kecamatan: surat.kecamatan || '',
          kabupaten: surat.kabupaten || '',
          provinsi: surat.provinsi || ''
        }
      };
      
      setHasil(verificationResult);
    } catch (e) {
      setError(e?.message || 'Gagal memverifikasi surat. Coba beberapa saat lagi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (kodeAwal) cek(kodeAwal);
  }, [kodeAwal]);

  return (
    <div>
      <section className="bg-primary text-primary-foreground py-12">
        <div className="max-w-7xl mx-auto px-4">
          <h1 className="text-3xl md:text-4xl font-extrabold mb-2 flex items-center gap-3">
            <ShieldCheck className="w-8 h-8" /> Verifikasi Keaslian Surat
          </h1>
          <p className="text-primary-foreground/70">
            Pindai QR pada surat atau masukkan kode verifikasi untuk memastikan surat resmi diterbitkan {getTerminologiWilayah(getCurrentAppId(), settings?.nama_desa).instansi.toLowerCase()} melalui {getTerminologiWilayah(getCurrentAppId(), settings?.nama_desa).isKelurahan ? 'KELOLA KELURAHAN' : 'KELOLA DESA'}.
          </p>
        </div>
      </section>

      <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
        <div className="bg-card border border-border rounded-2xl p-5 shadow-sm">
          <Label htmlFor="kode">Kode Verifikasi Surat</Label>
          <form
            className="flex flex-col sm:flex-row gap-2 mt-2"
            onSubmit={(e) => {
              e.preventDefault();
              cek(kode);
            }}
          >
            <Input
              id="kode"
              value={kode}
              onChange={(e) => setKode(e.target.value.toUpperCase())}
              placeholder="Contoh: SMD-A1B2-C3D4"
              className="font-mono tracking-wider"
              disabled={loading}
            />
            <Button type="submit" disabled={loading} className="shrink-0">
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              Verifikasi
            </Button>
          </form>
          {error && <p className="text-sm text-destructive mt-2">{error}</p>}
          <p className="text-xs text-muted-foreground mt-3">
            Kode tercetak di bawah QR pada bagian tanda tangan surat.
          </p>
        </div>

        {loading && (
          <div className="text-center text-muted-foreground py-10">
            <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" /> Memeriksa data surat...
          </div>
        )}

        {!loading && hasil && <VerifikasiSuratHasil hasil={hasil} />}
        {!loading && !hasil && !error && !kodeAwal && (
          <div className="text-center text-muted-foreground py-10">
            <p>Masukkan kode verifikasi untuk memulai verifikasi.</p>
          </div>
        )}
      </div>
    </div>
  );
}