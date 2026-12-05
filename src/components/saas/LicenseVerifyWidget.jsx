import React, { useState } from 'react';
import { ShieldCheck, Search, CheckCircle2, AlertCircle } from 'lucide-react';
import { listSaasLicenses } from '@/lib/saasLicenses';
import { listSaasPartners } from '@/lib/saasPartners';

export default function LicenseVerifyWidget() {
  const [query, setQuery] = useState('');
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState(null);

  const handleCheck = async (e) => {
    e.preventDefault();
    const q = query.trim().toLowerCase();
    if (!q) return;
    setChecking(true);

    const [licRes, partRes] = await Promise.all([listSaasLicenses(), listSaasPartners()]);
    const foundLic = (licRes.data || []).find(
      (i) => (i.nomor_lisensi || '').toLowerCase() === q || (i.kode_wilayah || '').toLowerCase() === q
    );
    const foundPart = (partRes.data || []).find(
      (p) => (p.kode_referral || '').toLowerCase() === q
    );

    if (foundLic) {
      setResult({
        valid: true,
        type: 'Lisensi Instansi Resmi',
        title: `${foundLic.nama_instansi} (${foundLic.kode_wilayah})`,
        detail: `${foundLic.model} • Paket ${foundLic.paket} • Berlaku s/d ${foundLic.tgl_jatuh_tempo}`,
      });
    } else if (foundPart) {
      setResult({
        valid: true,
        type: 'Mitra Wilayah Resmi PT Cinta Karya Kita',
        title: `${foundPart.nama_mitra} (${foundPart.kode_referral})`,
        detail: `PIC: ${foundPart.pic_nama} • Wilayah: ${foundPart.wilayah_cakupan} • Status: ${foundPart.status}`,
      });
    } else {
      setResult({
        valid: false,
        title: 'Nomor Lisensi / Kode Mitra Tidak Ditemukan',
        detail: 'Pastikan penulisan kode sudah benar atau hubungi WhatsApp resmi KELOLA DESA untuk konfirmasi.',
      });
    }
    setChecking(false);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm max-w-3xl mx-auto">
      <div className="flex items-center gap-2.5 mb-2">
        <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
          <ShieldCheck className="w-4 h-4" />
        </div>
        <div>
          <h3 className="font-bold text-slate-900 text-sm">Verifikasi Keaslian Lisensi Desa & Mitra Resmi</h3>
          <p className="text-[11px] text-slate-500">Masukkan Nomor Lisensi, Kode Desa Kemendagri 10 Digit, atau Kode Referral Mitra Wilayah.</p>
        </div>
      </div>
      <form onSubmit={handleCheck} className="mt-3 flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Contoh: SMD-2026-001 atau 3217082005 atau MTR-KBB01"
          className="flex-1 px-3.5 py-2.5 text-xs bg-[#F8FAFC] border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
        />
        <button type="submit" disabled={checking} className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700">
          <Search className="w-3.5 h-3.5" /> {checking ? 'Memeriksa...' : 'Cek Keaslian'}
        </button>
      </form>
      {result && (
        <div className={`mt-3 p-3.5 rounded-xl border text-xs flex items-start gap-2.5 ${result.valid ? 'bg-blue-50/70 border-blue-200 text-blue-950' : 'bg-rose-50 border-rose-200 text-rose-900'}`}>
          {result.valid ? <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" /> : <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />}
          <div>
            {result.type && <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 block">{result.type}</span>}
            <div className="font-bold">{result.title}</div>
            <div className="text-[11px] opacity-85 mt-0.5">{result.detail}</div>
          </div>
        </div>
      )}
    </div>
  );
}
