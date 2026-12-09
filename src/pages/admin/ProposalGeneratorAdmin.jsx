import React, { useState, useEffect } from 'react';
import { Printer, FileText, Building2, CheckCircle2, Handshake } from 'lucide-react';
import QRCode from 'qrcode';
import { computeDocSignature } from '@/pages/VerifyDocPage';
import { DEFAULT_SAAS_CMS, getSaasCmsConfig } from '@/lib/saasCmsConfig';

function QrVerifikasiCkk({ nomorSurat, tujuan, penandatangan, jenis = 'Dokumen Resmi PT CKK', tanggal = '' }) {
  const [qrDataUrl, setQrDataUrl] = useState('');

  const verifyUrl = React.useMemo(() => {
    const sig = computeDocSignature({ nomorSurat, jenis, tujuan, tanggal, penandatangan });
    const params = new URLSearchParams({
      no: nomorSurat || '',
      jenis,
      tujuan: tujuan || '',
      tgl: tanggal || '',
      ttd: penandatangan || '',
      sig,
    });
    const origin = typeof window !== 'undefined' && window.location.hostname === 'localhost'
      ? window.location.origin
      : 'https://kelola-desa.id';
    return `${origin}/verify-doc?${params.toString()}`;
  }, [nomorSurat, jenis, tujuan, tanggal, penandatangan]);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(verifyUrl, { width: 220, margin: 1, errorCorrectionLevel: 'M' })
      .then((url) => { if (active) setQrDataUrl(url); })
      .catch(() => {});
    return () => { active = false; };
  }, [verifyUrl]);

  return (
    <div className="pt-3 print:pt-1 flex justify-end break-inside-avoid">
      <div className="ttd-box w-72 text-center space-y-1.5 flex flex-col items-center">
        <div>
          <p>Hormat kami,</p>
          <p className="font-bold text-slate-900">PT CINTA KARYA KITA (PT CKK)</p>
        </div>
        <div className="py-1 flex flex-col items-center justify-center">
          <a
            href={verifyUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Klik atau pindai QR Code untuk membuka halaman verifikasi publik"
            className="relative w-24 h-24 p-1.5 rounded-xl border border-slate-300 bg-white flex items-center justify-center hover:border-blue-500 transition-colors"
          >
            {qrDataUrl && <img src={qrDataUrl} alt="QR Verifikasi E-Document" className="w-full h-full object-contain" />}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="w-7 h-7 rounded-md bg-white p-0.5 border border-slate-200 flex items-center justify-center shadow-2xs">
                <img src="/logo-pt-ckk.png" alt="PT CKK" className="w-full h-full object-contain" />
              </div>
            </div>
          </a>
          <span className="mt-1 text-[9px] font-mono text-slate-500">E-Document Verified • {nomorSurat}</span>
        </div>
        <div>
          <p className="font-bold text-slate-900 underline">{penandatangan}</p>
          <p className="text-[11px] text-slate-600">PT Cinta Karya Kita — Pengembang KELOLA DESA ID</p>
        </div>
      </div>
    </div>
  );
}

export default function ProposalGeneratorAdmin() {
  const [mode, setMode] = useState('desa');
  const [cms, setCms] = useState(DEFAULT_SAAS_CMS);
  const [pengantarForm, setPengantarForm] = useState({
    nomor_surat: `014/SP-CKK/XII/${new Date().getFullYear()}`,
    tanggal: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
    tujuan_1: 'Kepala Dinas Pemberdayaan Masyarakat dan Desa (Dinas PMD)',
    tujuan_2: 'Kepala Dinas Komunikasi dan Informatika (Diskominfo)',
    kabupaten: 'Kabupaten Bolaang Mongondow Timur',
    nama_penandatangan: 'Direktur / Koordinator Pengembangan Wilayah',
    kontak_pic: '0813-1376-8569 / moch.wendy@gmail.com',
  });
  const [form, setForm] = useState({
    nomor_surat: `014/SP-SMD/CKK/${new Date().getFullYear()}`,
    tanggal: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
    tujuan_jabatan: 'Kepala Desa',
    nama_instansi: 'Desa Kertamulya',
    kabupaten: 'Kabupaten Bandung Barat',
    paket_id: 'medium',
    model: 'On-Premise (Server Mandiri Desa / Kabupaten)',
    catatan_khusus: 'Termasuk pendampingan konfigurasi awal, migrasi data kependudukan dasar, dan pelatihan operator desa.',
  });
  const [partnerForm, setPartnerForm] = useState({
    nomor_surat: `001/SP-KMT/CKK/${new Date().getFullYear()}`,
    tanggal: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
    tujuan_jabatan: 'Ketua / Pimpinan',
    nama_organisasi: 'Asosiasi Pendamping Desa Indonesia',
    wilayah_cakupan: 'Kabupaten Bandung Barat, Provinsi Jawa Barat',
    skema_kemitraan: 'Mitra Strategis Wilayah Kabupaten',
    persen_komisi: '15% dari nilai lisensi setiap desa binaan aktif',
    fasilitas: 'Akun Demo Khusus, Kode Referral Wilayah, Pendampingan Teknis Pusat',
  });

  useEffect(() => {
    getSaasCmsConfig().then((r) => setCms(r.data));
  }, []);

  const selectedPkg = cms.packages.find((p) => p.id === form.paket_id) || cms.packages[1];

  return (
    <div className="space-y-6">
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 12mm 15mm; }
          html, body { background: #ffffff !important; height: auto !important; overflow: visible !important; }
          body * { visibility: hidden !important; }
          #proposal-print-area p, #proposal-print-area li { text-align: justify !important; }
          #proposal-print-area .ttd-box p, #proposal-print-area .ttd-box span { text-align: center !important; }
          #proposal-print-area, #proposal-print-area * { visibility: visible !important; }
          #proposal-print-area {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            border: none !important;
            box-shadow: none !important;
            font-size: 11px !important;
            line-height: 1.42 !important;
          }
        }
      `}</style>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Generator Penawaran Resmi (PDF)</h1>
          <p className="text-sm text-slate-500 mt-0.5">Buat dan cetak surat penawaran resmi ber-kop PT Cinta Karya Kita untuk Pemerintah Desa maupun Kabupaten.</p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 shadow-sm"
        >
          <Printer className="w-4 h-4" /> Cetak / Simpan sebagai PDF
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3 text-xs print:hidden">
          <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-600" /> Parameter Surat Penawaran
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Jenis Dokumen Resmi *</label>
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value)}
              className="w-full px-3 py-2.5 border border-blue-200 rounded-xl bg-blue-50/40 font-bold text-slate-800"
            >
              <option value="desa">1. Surat Penawaran Implementasi (Desa / Daerah)</option>
              <option value="pengantar">2. Surat Pengantar Audiensi (Dinas PMD / Diskominfo)</option>
              <option value="mitra">3. Surat Penawaran Kemitraan Wilayah</option>
            </select>
          </div>

          {mode === 'desa' ? (
            <>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nomor Surat Resmi</label>
                <input type="text" value={form.nomor_surat} onChange={(e) => setForm({ ...form, nomor_surat: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tanggal Surat</label>
                <input type="text" value={form.tanggal} onChange={(e) => setForm({ ...form, tanggal: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Jabatan Tujuan</label>
                <input type="text" value={form.tujuan_jabatan} onChange={(e) => setForm({ ...form, tujuan_jabatan: e.target.value })} placeholder="Kepala Desa / Kepala Diskominfo" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Desa / Instansi Tujuan</label>
                <input type="text" value={form.nama_instansi} onChange={(e) => setForm({ ...form, nama_instansi: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Kabupaten / Kota</label>
                <input type="text" value={form.kabupaten} onChange={(e) => setForm({ ...form, kabupaten: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Pilihan Paket Penawaran</label>
                <select value={form.paket_id} onChange={(e) => setForm({ ...form, paket_id: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                  {cms.packages.map((p) => (
                    <option key={p.id} value={p.id}>{p.name} ({p.modulesCount})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Model Implementasi</label>
                <select value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white">
                  <option>Cloud Official (kelola-desa.id)</option>
                  <option>On-Premise (Server Mandiri Desa / Kabupaten)</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Catatan & Fasilitas Tambahan</label>
                <textarea rows={3} value={form.catatan_khusus} onChange={(e) => setForm({ ...form, catatan_khusus: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
            </>
          ) : mode === 'pengantar' ? (
            <>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nomor Surat Pengantar</label>
                <input type="text" value={pengantarForm.nomor_surat} onChange={(e) => setPengantarForm({ ...pengantarForm, nomor_surat: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tanggal Surat</label>
                <input type="text" value={pengantarForm.tanggal} onChange={(e) => setPengantarForm({ ...pengantarForm, tanggal: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tujuan Instansi 1</label>
                <input type="text" value={pengantarForm.tujuan_1} onChange={(e) => setPengantarForm({ ...pengantarForm, tujuan_1: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tujuan Instansi 2 (Opsional)</label>
                <input type="text" value={pengantarForm.tujuan_2} onChange={(e) => setPengantarForm({ ...pengantarForm, tujuan_2: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Kabupaten / Kota Tujuan</label>
                <input type="text" value={pengantarForm.kabupaten} onChange={(e) => setPengantarForm({ ...pengantarForm, kabupaten: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Penandatangan PT CKK</label>
                <input type="text" value={pengantarForm.nama_penandatangan} onChange={(e) => setPengantarForm({ ...pengantarForm, nama_penandatangan: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Kontak Narahubung (PIC)</label>
                <input type="text" value={pengantarForm.kontak_pic} onChange={(e) => setPengantarForm({ ...pengantarForm, kontak_pic: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nomor Surat Resmi</label>
                <input type="text" value={partnerForm.nomor_surat} onChange={(e) => setPartnerForm({ ...partnerForm, nomor_surat: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tanggal Surat</label>
                <input type="text" value={partnerForm.tanggal} onChange={(e) => setPartnerForm({ ...partnerForm, tanggal: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Jabatan Tujuan</label>
                <input type="text" value={partnerForm.tujuan_jabatan} onChange={(e) => setPartnerForm({ ...partnerForm, tujuan_jabatan: e.target.value })} placeholder="Ketua / Pimpinan" className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nama Lembaga / Organisasi Mitra</label>
                <input type="text" value={partnerForm.nama_organisasi} onChange={(e) => setPartnerForm({ ...partnerForm, nama_organisasi: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Wilayah Cakupan (Kabupaten/Provinsi)</label>
                <input type="text" value={partnerForm.wilayah_cakupan} onChange={(e) => setPartnerForm({ ...partnerForm, wilayah_cakupan: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Skema Kemitraan</label>
                <input type="text" value={partnerForm.skema_kemitraan} onChange={(e) => setPartnerForm({ ...partnerForm, skema_kemitraan: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Persentase Bagi Hasil / Komisi</label>
                <input type="text" value={partnerForm.persen_komisi} onChange={(e) => setPartnerForm({ ...partnerForm, persen_komisi: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Fasilitas Mitra</label>
                <textarea rows={3} value={partnerForm.fasilitas} onChange={(e) => setPartnerForm({ ...partnerForm, fasilitas: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
              </div>
            </>
          )}
        </div>

        <div id="proposal-print-area" className="lg:col-span-8 bg-white p-8 sm:p-10 rounded-2xl border border-slate-200 shadow-sm text-slate-800 text-sm leading-relaxed">
          <div className="border-b-2 border-slate-900 pb-3 mb-4 print:pb-2 print:mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-slate-900">PT CINTA KARYA KITA</h2>
              <p className="text-xs text-slate-600">Mitra Solusi Transformasi Digital Desa & Kabupaten di Indonesia • KELOLA DESA ID</p>
              <p className="text-[11px] text-slate-500">Official Website: kelola-desa.id • Kontak Kemitraan: kemitraan@kelola-desa.id</p>
            </div>
            <img
              src="/logo-pt-ckk.png"
              alt="Logo PT Cinta Karya Kita"
              className="h-12 w-auto object-contain"
              onError={(e) => {
                if (!e.currentTarget.dataset.step) {
                  e.currentTarget.dataset.step = "jpg";
                  e.currentTarget.src = "/logo-pt-ckk.jpg";
                } else if (e.currentTarget.dataset.step === "jpg") {
                  e.currentTarget.dataset.step = "webp";
                  e.currentTarget.src = "/logo-pt-ckk.webp";
                } else {
                  e.currentTarget.style.display = "none";
                }
              }}
            />
          </div>

          {mode === 'pengantar' ? (
            <div className="space-y-3 print:space-y-2 text-xs sm:text-[13px] print:text-[11px] leading-relaxed print:leading-[1.4] text-slate-800">
              <div className="mb-4 space-y-0.5">
                <div className="flex justify-between">
                  <div>
                    <p>Nomor : <span className="font-mono font-semibold">{pengantarForm.nomor_surat}</span></p>
                    <p>Lampiran : 1 (Satu) Berkas Proposal Teknis &amp; Ringkasan Eksekutif</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p>{pengantarForm.tanggal}</p>
                  </div>
                </div>
                <p className="w-full">Perihal : <strong className="text-slate-900">Permohonan Audiensi &amp; Presentasi Tata Kelola Digital Desa (KELOLA DESA ID)</strong></p>
              </div>

              <div className="mb-4">
                <p>Kepada Yth.</p>
                <p className="font-bold text-slate-900">1. {pengantarForm.tujuan_1}</p>
                {pengantarForm.tujuan_2 && <p className="font-bold text-slate-900">2. {pengantarForm.tujuan_2}</p>}
                <p className="font-bold text-slate-900">{pengantarForm.kabupaten}</p>
                <p>Di – Tempat</p>
              </div>

              <p>Dengan hormat,</p>
              <p className="text-justify leading-relaxed">
                Dalam rangka mendukung percepatan transformasi digital pemerintahan desa, peningkatan kualitas pelayanan publik di tingkat desa, serta terwujudnya satu data pembangunan desa yang terstandar di lingkungan Pemerintah <strong>{pengantarForm.kabupaten}</strong>, bersama ini kami dari <strong>PT Cinta Karya Kita (PT CKK)</strong> selaku pengembang resmi platform <strong>KELOLA DESA ID</strong> (<code>https://kelola-desa.id</code>) mengajukan permohonan waktu untuk melaksanakan audiensi dan paparan teknis (<em>demonstrasi langsung</em>).
              </p>
              <p className="text-justify leading-relaxed">
                <strong>KELOLA DESA ID</strong> merupakan <em>One-Stop Solution</em> Tata Kelola Pemerintahan Desa &amp; Interoperabilitas Wilayah yang dirancang selaras dengan prinsip <strong>Otonomi Digital Desa (Amanat UU Desa)</strong> dengan keunggulan utama:
              </p>
              <ol className="list-decimal pl-5 space-y-1.5 text-justify">
                <li><strong>Penguat Ekosistem Aset &amp; Infrastruktur Digital Desa (.desa.id):</strong> Bekerja melengkapi dan memperkaya fungsi website resmi <code>.desa.id</code> yang dimiliki desa tanpa menggantikannya, sekaligus memperkuatnya dengan portal layanan interaktif warga.</li>
                <li><strong>Meja Kerja Digital 20 Modul dalam 5 Pilar:</strong> Mendukung tupoksi seluruh perangkat desa mencakup administrasi kependudukan, layanan surat keterangan mandiri ber-QR, transparansi APBDes, realisasi pembangunan, bansos, aset desa, hingga etalase UMKM.</li>
                <li><strong>Kendali Eksekutif Wilayah Kabupaten &amp; Kecamatan (Kode Kemendagri):</strong> Dilengkapi <em>Early Warning System</em> pembinaan desa, konsolidasi Satu Data Penduduk, Bansos (KPM), APBDes &amp; proyek fisik, Inventarisasi Aset Desa, Direktori Siaga Darurat lintas desa, Rekap Per Kecamatan, serta Cetak Laporan Eksekutif PDF siap Rakor tanpa input ulang manual.</li>
                <li><strong>Kesiapan Kepatuhan, Keamanan &amp; Payung Hukum:</strong> Mendukung skema <em>On-Premise</em> pusat data daerah, Jejak Audit (<em>Audit Trail</em>), kesiapan integrasi TTE BSrE, serta pendampingan penyusunan draf regulasi <strong>PERDES</strong> dan <strong>PERKADES (Juklak/Juknis)</strong>.</li>
              </ol>
              <p className="text-justify leading-relaxed">
                Besar harapan kami Bapak/Ibu berkenan menjadwalkan waktu paparan (baik secara luring maupun daring) pada waktu yang Bapak/Ibu tentukan. Untuk koordinasi teknis dan penjadwalan, tim kami dapat dihubungi melalui <strong>{pengantarForm.kontak_pic}</strong>.
              </p>
              <p className="text-justify leading-relaxed">Demikian permohonan ini kami sampaikan. Atas perhatian, dukungan, dan kerja sama Bapak/Ibu, kami ucapkan terima kasih.</p>

              <QrVerifikasiCkk nomorSurat={pengantarForm.nomor_surat} tujuan={pengantarForm.kabupaten} penandatangan={pengantarForm.nama_penandatangan} jenis="Permohonan Audiensi & Presentasi Tata Kelola Digital Desa (KELOLA DESA ID)" tanggal={pengantarForm.tanggal} />
            </div>
          ) : mode === 'desa' ? (
            <>
              <div className="text-xs mb-6 space-y-0.5">
                <div className="flex justify-between">
                  <div>
                    <p>Nomor : <span className="font-mono font-semibold">{form.nomor_surat}</span></p>
                    <p>Lampiran : 1 (Satu) Berkas Katalog Modul</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p>{form.tanggal}</p>
                  </div>
                </div>
                <p className="w-full">Perihal : <strong className="text-slate-900">Penawaran Implementasi Sistem Informasi Desa (KELOLA DESA ID)</strong></p>
              </div>

              <div className="mb-5 text-xs">
                <p>Kepada Yth.</p>
                <p className="font-bold text-slate-900">{form.tujuan_jabatan} {form.nama_instansi}</p>
                <p>Di {form.kabupaten}</p>
              </div>

              <p className="mb-4 text-xs text-justify leading-relaxed">
                Dengan hormat, dalam rangka mendukung percepatan transformasi digital pemerintahan desa sebagai <strong>One-Stop Solution Tata Kelola Pemerintahan Desa</strong>, bersama ini kami mengajukan penawaran implementasi platform <strong>KELOLA DESA ID</strong> yang dirancang sebagai mesin kerja digital harian bagi seluruh perangkat desa (Kades, Sekdes, Kaur, Kasi, dan Kadus), penguat fungsi website resmi desa (<strong>.desa.id</strong>), penyelenggara <strong>Layanan SUKET</strong> mandiri ber-QR, serta didukung kanal <strong>Helpdesk terpadu</strong> dengan rincian sebagai berikut:
              </p>

              <div className="my-5 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                <div className="flex justify-between border-b border-slate-200 pb-2">
                  <span className="text-slate-500">Model Infrastruktur &amp; Pengadaan</span>
                  <span className="font-bold text-blue-700">{form.model}</span>
                </div>
                {!form.model.toLowerCase().includes('on-premise') ? (
                  <>
                    <div className="flex justify-between border-b border-slate-200 pb-2">
                      <span className="text-slate-500">Paket Layanan Pilihan</span>
                      <span className="font-semibold text-slate-900">{selectedPkg.name} ({selectedPkg.modulesCount})</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-200 pb-2">
                      <span className="text-slate-500">Estimasi Investasi / Biaya</span>
                      <span className="font-extrabold text-slate-900">{selectedPkg.price} <span className="font-normal text-slate-500">{selectedPkg.period}</span></span>
                    </div>
                    <div className="pt-1">
                      <span className="text-slate-500 block mb-1.5">Cakupan Fitur Utama:</span>
                      <ul className="space-y-1">
                        {selectedPkg.features.map((f) => (
                          <li key={f} className="flex items-center gap-1.5 text-slate-700">
                            <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" /> {f.replace(/Layanan Surat/gi, 'Layanan SUKET')}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </>
                ) : (
                  <div className="pt-1 text-slate-700 leading-relaxed">
                    Implementasi mandiri pada server atau pusat data resmi instansi dengan prinsip <strong>Otonomi Digital Desa</strong> (kedaulatan penuh desa atas domain resmi <strong>.desa.id</strong> dan basis datanya) sekaligus dukungan <strong>Interoperabilitas Data Lintas Instansi</strong> ke Kecamatan, Dinas PMD, dan Diskominfo, dilengkapi dukungan <strong>Jejak Audit (Audit Trail)</strong>, <strong>Kesiapan Integrasi TTE (BSrE)</strong>, <strong>Indikator Kematangan Digitalisasi Desa</strong>, fasilitasi draf regulasi <strong>PERDES</strong> &amp; <strong>PERKADES (Juklak/Juknis)</strong>, Bimbingan Teknis perangkat desa, serta kanal <strong>Helpdesk terpadu</strong> hingga Berita Acara Serah Terima (BAST).
                  </div>
                )}
              </div>

              <div className="my-4 p-4 rounded-xl bg-slate-900 text-white border border-slate-800 text-xs space-y-2">
                <div className="flex items-center justify-between border-b border-slate-700/80 pb-2">
                  <span className="font-extrabold text-amber-300 uppercase tracking-wider text-[10px]">
                    Komitmen Implementasi: KELOLA DESA ID — &ldquo;DIGITALISASI TIDAK SETENGAH HATI&rdquo;
                  </span>
                  <span className="text-[10px] text-blue-300 font-bold">Satu Ekosistem Utuh</span>
                </div>
                <p className="text-[11px] text-slate-200 leading-relaxed">
                  <strong>Kendali Eksekutif Wilayah (Kecamatan &amp; Kabupaten):</strong> Seluruh data operasional desa (Kependudukan, SUKET ber-QR, APBDes, Proyek Fisik, Bansos KPM, UMKM, Inventarisasi Aset Desa, serta Direktori Siaga Darurat) teragregasi otomatis per kode wilayah Kemendagri lengkap dengan <em>Early Warning System</em> dan Cetak Laporan Eksekutif PDF siap Rakor.
                </p>
              </div>

              {form.catatan_khusus && (
                <p className="text-xs text-slate-600 mb-6">
                  <strong>Keterangan Tambahan:</strong> {form.catatan_khusus}
                </p>
              )}

              <p className="text-xs mb-8 text-justify leading-relaxed">
                Demikian surat penawaran ini kami sampaikan. Kami siap menjadwalkan sesi presentasi dan simulasi langsung bersama jajaran perangkat desa/instansi Bapak/Ibu. Atas perhatian dan kerja samanya, kami ucapkan terima kasih.
              </p>

              <QrVerifikasiCkk nomorSurat={form.nomor_surat} tujuan={form.nama_instansi} penandatangan="Direktur / Koordinator Pengembangan Wilayah" jenis="Penawaran Implementasi Sistem Informasi Desa (KELOLA DESA ID)" tanggal={form.tanggal} />
            </>
          ) : (
            <>
              <div className="text-xs mb-6 space-y-0.5">
                <div className="flex justify-between">
                  <div>
                    <p>Nomor : <span className="font-mono font-semibold">{partnerForm.nomor_surat}</span></p>
                    <p>Lampiran : 1 (Satu) Berkas Skema Kemitraan</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p>{partnerForm.tanggal}</p>
                  </div>
                </div>
                <p className="w-full">Perihal : <strong className="text-slate-900">Penawaran Kemitraan Wilayah — Program Implementasi Desa Digital KELOLA DESA ID</strong></p>
              </div>

              <div className="mb-5 text-xs">
                <p>Kepada Yth.</p>
                <p className="font-bold text-slate-900">{partnerForm.tujuan_jabatan} {partnerForm.nama_organisasi}</p>
                <p>Wilayah Cakupan: {partnerForm.wilayah_cakupan}</p>
              </div>

              <p className="mb-4 text-xs text-justify leading-relaxed">
                Dengan hormat, dalam rangka memperluas percepatan digitalisasi pemerintahan desa di seluruh wilayah Indonesia, PT Cinta Karya Kita mengajukan penawaran <strong>Kemitraan Strategis Wilayah</strong> kepada lembaga/organisasi Bapak/Ibu sebagai mitra implementasi dan pendampingan desa pada cakupan wilayah tersebut. Skema kerja sama terstruktur sebagai berikut:
              </p>

              <div className="my-5 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
                <div className="flex justify-between border-b border-slate-200 pb-2">
                  <span className="text-slate-500">Skema Kemitraan</span>
                  <span className="font-bold text-blue-700">{partnerForm.skema_kemitraan}</span>
                </div>
                <div className="flex justify-between border-b border-slate-200 pb-2">
                  <span className="text-slate-500">Wilayah Cakupan</span>
                  <span className="font-semibold text-slate-900">{partnerForm.wilayah_cakupan}</span>
                </div>
                <div className="flex justify-between border-b border-slate-200 pb-2">
                  <span className="text-slate-500">Persentase Bagi Hasil / Komisi Mitra</span>
                  <span className="font-extrabold text-slate-900">{partnerForm.persen_komisi}</span>
                </div>
                <div className="pt-1">
                  <span className="text-slate-500 block mb-1.5">Fasilitas & Keuntungan Mitra:</span>
                  <ul className="space-y-1">
                    {partnerForm.fasilitas.split(',').map((f) => (
                      <li key={f} className="flex items-center gap-1.5 text-slate-700">
                        <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" /> {f.trim()}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <table className="w-full text-xs mb-6 border border-slate-200 rounded-lg overflow-hidden">
                <thead className="bg-slate-100">
                  <tr>
                    <th className="p-2 text-left">No</th>
                    <th className="p-2 text-left">Skema Kemitraan Mitra Wilayah</th>
                    <th className="p-2 text-left">Keterangan</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-slate-200">
                    <td className="p-2">1</td>
                    <td className="p-2">Kode Referral Wilayah</td>
                    <td className="p-2">Setiap mitra mendapatkan kode referral unik per wilayah cakupan.</td>
                  </tr>
                  <tr className="border-t border-slate-200">
                    <td className="p-2">2</td>
                    <td className="p-2">Komisi Implementasi</td>
                    <td className="p-2">{partnerForm.persen_komisi}</td>
                  </tr>
                  <tr className="border-t border-slate-200">
                    <td className="p-2">3</td>
                    <td className="p-2">Pendampingan Pusat</td>
                    <td className="p-2">Dukungan teknis dan onboarding dari PT Cinta Karya Kita.</td>
                  </tr>
                </tbody>
              </table>

              <p className="text-xs mb-8 text-justify leading-relaxed">
                Demikian penawaran kemitraan ini kami sampaikan. Kami siap menjadwalkan sesi presentasi dan penjelasan skema kemitraan bersama jajaran pimpinan lembaga/organisasi Bapak/Ibu. Atas perhatian dan kerja samanya, kami ucapkan terima kasih.
              </p>

              <QrVerifikasiCkk nomorSurat={partnerForm.nomor_surat} tujuan={partnerForm.nama_organisasi} penandatangan="Divisi Kemitraan Wilayah KELOLA DESA" />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
