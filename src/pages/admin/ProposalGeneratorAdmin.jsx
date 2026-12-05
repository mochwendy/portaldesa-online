import React, { useState, useEffect } from 'react';
import { Printer, FileText, Building2, CheckCircle2 } from 'lucide-react';
import { DEFAULT_SAAS_CMS, getSaasCmsConfig } from '@/lib/saasCmsConfig';

export default function ProposalGeneratorAdmin() {
  const [cms, setCms] = useState(DEFAULT_SAAS_CMS);
  const [form, setForm] = useState({
    nomor_surat: `014/SP-SMD/CKK/${new Date().getFullYear()}`,
    tanggal: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }),
    tujuan_jabatan: 'Kepala Desa',
    nama_instansi: 'Desa Kertamulya',
    kabupaten: 'Kabupaten Bandung Barat',
    paket_id: 'medium',
    model: 'Cloud Official (portaldesa.online)',
    catatan_khusus: 'Termasuk pendampingan konfigurasi awal, migrasi data kependudukan dasar, dan pelatihan operator desa.',
  });

  useEffect(() => {
    getSaasCmsConfig().then((r) => setCms(r.data));
  }, []);

  const selectedPkg = cms.packages.find((p) => p.id === form.paket_id) || cms.packages[1];

  return (
    <div className="space-y-6">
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
              <option>Cloud Official (portaldesa.online)</option>
              <option>On-Premise (Server Mandiri Desa / Kabupaten)</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Catatan & Fasilitas Tambahan</label>
            <textarea rows={3} value={form.catatan_khusus} onChange={(e) => setForm({ ...form, catatan_khusus: e.target.value })} className="w-full px-3 py-2 border border-slate-200 rounded-xl" />
          </div>
        </div>

        <div className="lg:col-span-8 bg-white p-8 sm:p-10 rounded-2xl border border-slate-200 shadow-sm text-slate-800 text-sm leading-relaxed print:border-none print:shadow-none print:p-0">
          <div className="border-b-2 border-slate-900 pb-4 mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-slate-900">PT CINTA KARYA KITA</h2>
              <p className="text-xs text-slate-600">Pengembang Resmi KELOLA DESA — Sistem Operasi Desa Digital Mandiri</p>
              <p className="text-[11px] text-slate-500">Official Website: portaldesa.online • WhatsApp Layanan: +{cms.whatsapp_number}</p>
            </div>
            <img
              src="/logo-pt-ckk.jpeg"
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

          <div className="flex justify-between text-xs mb-6">
            <div>
              <p>Nomor : <span className="font-mono font-semibold">{form.nomor_surat}</span></p>
              <p>Lampiran : 1 (Satu) Berkas Katalog Modul</p>
              <p>Perihal : <strong className="text-slate-900">Penawaran Implementasi Sistem Informasi Desa (KELOLA DESA)</strong></p>
            </div>
            <div className="text-right">
              <p>{form.tanggal}</p>
            </div>
          </div>

          <div className="mb-5 text-xs">
            <p>Kepada Yth.</p>
            <p className="font-bold text-slate-900">{form.tujuan_jabatan} {form.nama_instansi}</p>
            <p>Di {form.kabupaten}</p>
          </div>

          <p className="mb-4 text-xs">
            Dengan hormat, dalam rangka mendukung percepatan transformasi digital pemerintahan desa, transparansi pengelolaan anggaran, serta peningkatan kualitas pelayanan publik berbasis standar <strong>Kode Wilayah Kemendagri 10 Digit</strong>, bersama ini kami mengajukan penawaran implementasi platform <strong>KELOLA DESA</strong> dengan rincian sebagai berikut:
          </p>

          <div className="my-5 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-2">
            <div className="flex justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500">Paket Layanan Pilihan</span>
              <span className="font-bold text-blue-700">{selectedPkg.name} ({selectedPkg.modulesCount})</span>
            </div>
            <div className="flex justify-between border-b border-slate-200 pb-2">
              <span className="text-slate-500">Model Infrastruktur</span>
              <span className="font-semibold text-slate-900">{form.model}</span>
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
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0" /> {f}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {form.catatan_khusus && (
            <p className="text-xs text-slate-600 mb-6">
              <strong>Keterangan Tambahan:</strong> {form.catatan_khusus}
            </p>
          )}

          <p className="text-xs mb-8">
            Demikian surat penawaran ini kami sampaikan. Kami siap menjadwalkan sesi presentasi dan simulasi langsung bersama jajaran perangkat desa/instansi Bapak/Ibu. Atas perhatian dan kerja samanya, kami ucapkan terima kasih.
          </p>

          <div className="flex justify-end text-xs">
            <div className="text-center w-56">
              <p>Hormat kami,</p>
              <p className="font-bold text-slate-900 mt-1">PT CINTA KARYA KITA</p>
              <div className="h-16" />
              <p className="font-bold underline text-slate-900">Manajemen Pemasaran KELOLA DESA</p>
              <p className="text-[11px] text-slate-500">Official Platform Partner</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
