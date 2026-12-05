import React, { useState } from 'react';
import { BookOpen, Search, ChevronDown, ChevronUp, CheckCircle2 } from 'lucide-react';

const KB_ARTICLES = [
  {
    id: 'profil-kop',
    category: 'Pengaturan & Akun',
    title: '1. Mengatur Identitas Instansi, Logo Desa & Kop Surat Resmi',
    summary: 'Langkah awal menyesuaikan nama desa, alamat kantor, logo resmi, dan format kop surat.',
    steps: [
      'Buka menu Profil Desa & Pengaturan Aplikasi di sidebar kiri.',
      'Unggah logo resmi desa/kabupaten dan isi alamat lengkap serta kontak kantor desa.',
      'Masuk ke Layanan Surat → tab Pengaturan Kop Surat untuk menyesuaikan penanda tangan.',
    ],
  },
  {
    id: 'surat-qr',
    category: 'Layanan Surat',
    title: '2. Memproses Permohonan Surat Warga & Penerbitan QR Verifikasi',
    summary: 'Cara memverifikasi pengajuan surat online warga hingga terbit PDF ber-QR Code.',
    steps: [
      'Buka menu Layanan Surat untuk melihat permohonan baru dari portal publik warga.',
      'Klik Proses / Verifikasi pada baris permohonan dan periksa kecocokan NIK pemohon.',
      'Pilih status Disetujui / Selesai agar sistem menerbitkan PDF ber-QR dan notifikasi WA.',
    ],
  },
  {
    id: 'penduduk-lampid',
    category: 'Kependudukan',
    title: '3. Mengelola Data Penduduk, Kartu Keluarga & Mutasi LAMPID',
    summary: 'Panduan pencatatan penduduk, pembaruan data keluarga, dan laporan mutasi.',
    steps: [
      'Masuk ke menu Data Penduduk untuk melihat statistik demografi dan daftar Kartu Keluarga.',
      'Gunakan tombol Tambah Penduduk atau Import Data untuk memperbarui database desa.',
      'Catat peristiwa Lahir, Mati, Pindah, dan Datang (LAMPID) agar statistik selalu akurat.',
    ],
  },
  {
    id: 'apbdes',
    category: 'APBDes & Pembangunan',
    title: '4. Input Anggaran & Publikasi Transparansi APBDes Digital',
    summary: 'Menampilkan rincian pendapatan, belanja, dan pembiayaan desa secara transparan.',
    steps: [
      'Buka menu Transparansi APBDes dan pilih tahun anggaran aktif.',
      'Input rincian Pendapatan, Belanja Bidang, dan Pembiayaan desa.',
      'Perbarui realisasi anggaran agar grafik serapan dan Baliho APBDes terbarui otomatis.',
    ],
  },
  {
    id: 'musdus-realisasi',
    category: 'APBDes & Pembangunan',
    title: '5. Mencatat Usulan Musdus & Progres Realisasi Pembangunan',
    summary: 'Dokumentasi perencanaan pembangunan desa hingga unggah foto progres lapangan.',
    steps: [
      'Gunakan menu Usulan Pembangunan untuk merekap usulan hasil Musyawarah Dusun (Musdus).',
      'Buka Realisasi Pembangunan untuk memperbarui progres fisik dan foto dokumentasi lapangan.',
    ],
  },
  {
    id: 'aspirasi-warga',
    category: 'Layanan Surat',
    title: '6. Menindaklanjuti Aspirasi & Pengaduan Warga',
    summary: 'Merespons laporan fasilitas atau usulan warga lengkap dengan bukti foto tindak lanjut.',
    steps: [
      'Buka menu Aspirasi Warga untuk melihat aduan yang masuk beserta foto lampiran.',
      'Ubah status penanganan menjadi Diproses atau Selesai dan tulis tanggapan resmi desa.',
    ],
  },
  {
    id: 'wa-gateway',
    category: 'Pengaturan & Akun',
    title: '7. Menghubungkan WhatsApp Gateway & Akun Perangkat (RBAC)',
    summary: 'Aktivasi notifikasi WA otomatis dan pembagian akun Kades, Sekdes, serta Staf.',
    steps: [
      'Masuk ke menu Integrasi Sistem untuk mengisi token WhatsApp Gateway desa.',
      'Buka Pengaturan Pengguna → Akun Pengguna untuk menambah akun KADES, SEKDES, atau STAF.',
    ],
  },
];

const CATEGORIES = ['Semua', 'Layanan Surat', 'Kependudukan', 'APBDes & Pembangunan', 'Pengaturan & Akun'];

export default function HelpdeskKnowledgeBase() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('Semua');
  const [openId, setOpenId] = useState('profil-kop');

  const filtered = KB_ARTICLES.filter((item) => {
    const matchCat = category === 'Semua' || item.category === category;
    const q = search.toLowerCase();
    return matchCat && (!q || item.title.toLowerCase().includes(q) || item.summary.toLowerCase().includes(q));
  });

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center"><BookOpen className="w-4 h-4" /></div>
          <div>
            <h2 className="font-bold text-sm text-slate-900">Buku Saku & Panduan Operasional Perangkat Desa</h2>
            <p className="text-[11px] text-slate-500">Baca langkah cepat di bawah ini sebelum membuat tiket bantuan teknis.</p>
          </div>
        </div>
        <div className="relative w-full md:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari panduan (surat, QR, APBDes...)" className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl" />
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {CATEGORIES.map((cat) => (
          <button key={cat} type="button" onClick={() => setCategory(cat)} className={`px-3 py-1 rounded-xl text-[11px] font-semibold ${category === cat ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
            {cat}
          </button>
        ))}
      </div>
      <div className="space-y-2">
        {filtered.map((item) => {
          const isOpen = openId === item.id;
          return (
            <div key={item.id} className="border border-slate-200/80 rounded-xl overflow-hidden bg-slate-50/40">
              <button type="button" onClick={() => setOpenId(isOpen ? null : item.id)} className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 hover:bg-slate-50">
                <div>
                  <span className="text-[10px] font-bold uppercase text-blue-600 block">{item.category}</span>
                  <span className="font-bold text-xs text-slate-900">{item.title}</span>
                </div>
                {isOpen ? <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" /> : <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />}
              </button>
              {isOpen && (
                <div className="px-4 pb-3.5 pt-1 border-t border-slate-100 bg-white text-xs space-y-2">
                  <p className="text-slate-500 text-[11px]">{item.summary}</p>
                  <ol className="space-y-1.5 text-slate-700">
                    {item.steps.map((step, idx) => (
                      <li key={idx} className="flex items-start gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" /><span>{step}</span></li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
