import React, { useState, useMemo } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import {
  ShieldCheck, AlertTriangle, CheckCircle2, FileText,
  Building2, Calendar, UserCheck, Search, ArrowLeft, Lock
} from 'lucide-react';

export function computeDocSignature({ nomorSurat = '', jenis = '', tujuan = '', tanggal = '', penandatangan = '' }) {
  const raw = `PTCKK-KELOLADESA|${String(nomorSurat).trim()}|${String(jenis).trim()}|${String(tujuan).trim()}|${String(tanggal).trim()}|${String(penandatangan).trim()}`;
  let h1 = 2166136261;
  let h2 = 3735928559;
  for (let i = 0; i < raw.length; i++) {
    const ch = raw.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 16777619);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 2246822519);
  }
  const partA = (h1 >>> 0).toString(16).toUpperCase().padStart(8, '0');
  const partB = (h2 >>> 0).toString(16).toUpperCase().padStart(8, '0');
  return `CKK-${partA}-${partB}`;
}

export default function VerifyDocPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [manualInput, setManualInput] = useState('');

  const no = searchParams.get('no') || '';
  const jenis = searchParams.get('jenis') || 'Dokumen Resmi PT Cinta Karya Kita';
  const tujuan = searchParams.get('tujuan') || '';
  const tgl = searchParams.get('tgl') || '';
  const ttd = searchParams.get('ttd') || 'Direktur / Koordinator Pengembangan Wilayah';
  const sig = searchParams.get('sig') || '';

  const verification = useMemo(() => {
    if (!no && !sig) return { mode: 'empty' };
    const expectedSig = computeDocSignature({
      nomorSurat: no,
      jenis,
      tujuan,
      tanggal: tgl,
      penandatangan: ttd,
    });
    const isValid = Boolean(no && sig && sig.toUpperCase() === expectedSig);
    return {
      mode: isValid ? 'valid' : 'invalid',
      expectedSig,
    };
  }, [no, jenis, tujuan, tgl, ttd, sig]);

  const handleManualCheck = (e) => {
    e.preventDefault();
    const val = manualInput.trim();
    if (!val) return;
    try {
      if (val.includes('verify-doc')) {
        const url = new URL(val.startsWith('http') ? val : `https://kelola-desa.id{val.replace(/^\/+/, '')}`);
        setSearchParams(url.searchParams);
        return;
      }
    } catch {}
    setSearchParams({ no: val, sig: '' });
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between">
      {/* Top Official Header */}
      <header className="bg-slate-950 text-white border-b border-slate-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white p-1.5 flex items-center justify-center shrink-0">
              <img src="/logo-pt-ckk.png" alt="PT CKK" className="w-full h-full object-contain" />
            </div>
            <div>
              <div className="text-[10px] font-extrabold uppercase tracking-widest text-amber-400">
                Sistem Otentikasi E-Document Resmi
              </div>
              <div className="text-sm sm:text-base font-extrabold tracking-tight">
                PT CINTA KARYA KITA (PT CKK)
              </div>
            </div>
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-white transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Beranda KELOLA DESA ID
          </Link>
        </div>
      </header>

      <main className="max-w-3xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-6">
        {verification.mode === 'valid' && (
          <div className="bg-white rounded-3xl border-2 border-emerald-500/40 shadow-xl overflow-hidden">
            <div className="bg-gradient-to-r from-emerald-600 to-teal-700 text-white p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-7 h-7 text-white" />
                </div>
                <div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold uppercase tracking-wider mb-1">
                    <CheckCircle2 className="w-3 h-3" /> Tanda Tangan Digital Valid
                  </span>
                  <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
                    Dokumen Resmi Terverifikasi
                  </h1>
                  <p className="text-xs text-emerald-50 mt-0.5">
                    Dokumen ini diterbitkan secara sah oleh PT Cinta Karya Kita (Pengembang Resmi KELOLA DESA ID).
                  </p>
                </div>
              </div>
              <div className="px-3.5 py-2 rounded-2xl bg-slate-950/30 border border-white/15 text-right shrink-0">
                <div className="text-[9px] uppercase tracking-wider text-emerald-200 font-bold">Sidik Integritas</div>
                <div className="text-xs font-mono font-extrabold text-amber-300">{sig.toUpperCase()}</div>
              </div>
            </div>

            <div className="p-6 sm:p-8 space-y-5 text-xs sm:text-sm">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    <FileText className="w-3.5 h-3.5 text-blue-700" /> Nomor Surat Resmi
                  </div>
                  <div className="font-mono font-extrabold text-slate-900 text-sm">{no}</div>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    <Calendar className="w-3.5 h-3.5 text-blue-700" /> Tanggal Penerbitan
                  </div>
                  <div className="font-bold text-slate-900">{tgl || '-'}</div>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Perihal / Jenis Dokumen</div>
                <div className="font-extrabold text-slate-900">{jenis}</div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    <Building2 className="w-3.5 h-3.5 text-blue-700" /> Instansi / Wilayah Tujuan
                  </div>
                  <div className="font-bold text-slate-900">{tujuan || '-'}</div>
                </div>
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    <UserCheck className="w-3.5 h-3.5 text-blue-700" /> Pejabat Penandatangan
                  </div>
                  <div className="font-bold text-slate-900">{ttd}</div>
                </div>
              </div>

              {/* Stempel Komitmen KELOLA DESA ID */}
              <div className="p-4 rounded-2xl bg-slate-900 text-white border border-slate-800 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full p-0.5 bg-gradient-to-br from-amber-300 via-amber-500 to-amber-600 shrink-0">
                    <div className="w-full h-full rounded-full bg-white overflow-hidden flex items-center justify-center">
                      <img src="/logo-kelola-desa.png" alt="KELOLA DESA ID" className="w-full h-full object-cover scale-110" />
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-widest text-amber-300">
                      KELOLA DESA ID — DIGITALISASI TIDAK SETENGAH HATI
                    </div>
                    <div className="text-xs text-slate-300">
                      Dokumen elektronik sah sesuai ketentuan UU ITE tanpa memerlukan tanda tangan basah.
                    </div>
                  </div>
                </div>
                <Lock className="w-5 h-5 text-emerald-400 shrink-0 hidden sm:block" />
              </div>
            </div>
          </div>
        )}

        {verification.mode === 'invalid' && (
          <div className="bg-white rounded-3xl border-2 border-rose-500/40 shadow-lg p-6 sm:p-8 space-y-4">
            <div className="flex items-start gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6 text-rose-600" />
              </div>
              <div>
                <h1 className="text-lg sm:text-xl font-extrabold text-rose-700">
                  Verifikasi Tidak Valid atau Parameter Diubah
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                  Kode tanda tangan digital pada tautan tidak cocok dengan data surat resmi (<code>{no || 'Nomor Kosong'}</code>). Pastikan Anda memindai QR Code langsung dari dokumen PDF asli yang diterbitkan oleh <strong>PT Cinta Karya Kita</strong>.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Form Pemeriksaan / Paste URL Verifikasi */}
        <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-7 shadow-xs space-y-4">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Search className="w-4 h-4 text-blue-700" /> Periksa Keaslian Dokumen PT Cinta Karya Kita
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pindai QR Code pada pojok kanan bawah surat resmi menggunakan kamera ponsel Anda, atau tempel tautan verifikasi dokumen di bawah ini.
            </p>
          </div>
          <form onSubmit={handleManualCheck} className="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              value={manualInput}
              onChange={(e) => setManualInput(e.target.value)}
              placeholder="Tempel tautan https://kelola-desa.id... di sini"
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 text-xs"
            />
            <button
              type="submit"
              className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-extrabold shrink-0"
            >
              Verifikasi Dokumen
            </button>
          </form>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white py-4 text-center text-[11px] text-slate-500">
        © {new Date().getFullYear()} PT Cinta Karya Kita (PT CKK) • Portal Resmi Verifikasi E-Document <strong>kelola-desa.id</strong>
      </footer>
    </div>
  );
}
