import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2, Users, Globe2, CheckCircle2, ArrowRight,
  MessageSquare, ShieldCheck, Layers, PhoneCall,
  Check, X, FileText, Wallet, Landmark, BarChart3,
  TrendingUp, Mail, MapPin, Megaphone, ShoppingBag,
  Briefcase, Shield, Target, Sparkles, BookOpen, Lock
, Globe } from 'lucide-react';
import LicenseVerifyWidget from '../components/saas/LicenseVerifyWidget';
import { createSaasLead } from '../lib/saasLeads';
import { DEFAULT_SAAS_CMS, getSaasCmsConfig } from '../lib/saasCmsConfig';
import masterDesaKemendagri from '../data/masterDesaKemendagri';

const PERANGKAT_ROLES = [
  {
    id: 'kades',
    label: 'Kepala Desa',
    badge: 'KADES',
    title: 'Kendali Eksekutif & Persetujuan Digital Jarak Jauh',
    summary: 'Memantau ringkasan kinerja pemerintahan desa, realisasi APBDes, dan persetujuan dokumen strategis dari satu dashboard.',
    items: [
      { label: 'Dashboard Eksekutif Desa', icon: BarChart3 },
      { label: 'Approval Surat & Dokumen', icon: FileText },
      { label: 'Monitoring Serapan APBDes', icon: TrendingUp },
      { label: 'Pantauan Aspirasi Warga', icon: MessageSquare },
    ]
  },
  {
    id: 'sekdes',
    label: 'Sekretaris Desa',
    badge: 'SEKDES',
    title: 'Koordinator Administrasi & Sinkronisasi Antar-Urusan',
    summary: 'Mengawal tertib administrasi harian, verifikasi draf surat, serta penyelarasan dokumen perencanaan dan pelaporan desa.',
    items: [
      { label: 'Verifikasi Berjenjang Surat', icon: FileText },
      { label: 'Koordinasi Kaur & Kasi', icon: Users },
      { label: 'Penyelarasan RKPDes & APBDes', icon: Target },
      { label: 'Kontrol Pengumuman Resmi', icon: Megaphone },
    ]
  },
  {
    id: 'kaur_keu',
    label: 'Kaur Keuangan & Perencanaan',
    badge: 'KEUANGAN & PERENCANAAN',
    title: 'Perencanaan Pembangunan & Transparansi APBDes Real-Time',
    summary: 'Mencatat usulan musyawarah dusun dan realisasi anggaran yang otomatis terpublikasi sebagai infografis transparan warga.',
    items: [
      { label: 'Transparansi APBDes Otomatis', icon: Wallet },
      { label: 'Usulan Pembangunan (Musdus)', icon: Target },
      { label: 'Realisasi Fisik & Anggaran', icon: TrendingUp },
      { label: 'Baliho Digital APBDes', icon: BarChart3 },
    ]
  },
  {
    id: 'kaur_tu',
    label: 'Kaur Tata Usaha & Umum',
    badge: 'TATA USAHA & UMUM',
    title: 'Tertib Aset Desa, Tanah Kas Desa & Profil SOTK',
    summary: 'Mendigitalkan pencatatan kekayaan milik desa, data struktur perangkat desa, dan tata kelola administrasi perkantoran.',
    items: [
      { label: 'Inventarisasi Aset & Tanah Kas', icon: Briefcase },
      { label: 'Struktur & Profil Perangkat', icon: Building2 },
      { label: 'Identitas & Profil Desa', icon: Globe2 },
      { label: 'Direktori Nomor Darurat', icon: PhoneCall },
    ]
  },
  {
    id: 'kasi_pem',
    label: 'Kasi Pemerintahan, Kesra & Pelayanan',
    badge: 'PELAYANAN & KESRA',
    title: 'Basis Data Penduduk Terpusat & Layanan SUKET Ber-QR',
    summary: 'Memproses permohonan surat warga secara cepat berbasis satu data kependudukan serta penyaluran bansos tepat sasaran.',
    items: [
      { label: 'Data Penduduk Terpusat', icon: Users },
      { label: 'Layanan SUKET & QR Verifikasi', icon: FileText },
      { label: 'Manajemen Bantuan Sosial', icon: Shield },
      { label: 'Tindak Lanjut Aspirasi Warga', icon: MessageSquare },
    ]
  },
  {
    id: 'kadus',
    label: 'Kepala Dusun & Kelembagaan',
    badge: 'KEWILAYAHAN',
    title: 'Usulan Kewilayahan & Pemberdayaan UMKM Lokal',
    summary: 'Menghubungkan aspirasi tingkat dusun/RT/RW dan potensi pelaku usaha desa langsung ke meja kerja pemerintah desa.',
    items: [
      { label: 'Input Usulan Musyawarah Dusun', icon: MapPin },
      { label: 'Laporan Kondisi Lapangan', icon: MessageSquare },
      { label: 'Katalog UMKM & BUMDes', icon: ShoppingBag },
      { label: 'Sinergi Kegiatan Warga', icon: Users },
    ]
  },
  {
    id: 'warga',
    label: 'Masyarakat / Warga Desa',
    badge: 'OUTPUT PORTAL WARGA',
    title: 'Layanan Mandiri 24/7 & Transparansi Informasi Publik',
    summary: 'Warga menikmati langsung hasil kerja perangkat desa melalui kemudahan surat daring, notifikasi WhatsApp, dan keterbukaan anggaran.',
    items: [
      { label: 'Ajukan & Unduh Surat Mandiri', icon: FileText },
      { label: 'Notifikasi Status WhatsApp', icon: PhoneCall },
      { label: 'Cek Realisasi APBDes & Proyek', icon: BarChart3 },
      { label: 'Etalase UMKM & Kirim Aspirasi', icon: ShoppingBag },
    ]
  }
];

const FIVE_PILLARS = [
  {
    code: 'Pilar 01 • Tata Pemerintahan',
    title: 'Pemerintahan & Kependudukan',
    pic: 'Kades, Sekdes, Kaur TU & Kasi Pemerintahan',
    modules: ['Dashboard Eksekutif Desa', 'Data Penduduk Terpusat', 'Profil & Wilayah Desa', 'Struktur Perangkat Desa']
  },
  {
    code: 'Pilar 02 • Pelayanan Publik',
    title: 'Layanan Warga & Partisipasi',
    pic: 'Kasi Pelayanan & Perangkat Kewilayahan',
    modules: ['Layanan SUKET Digital + QR', 'Aspirasi & Pengaduan Warga', 'Direktori Nomor Darurat Desa']
  },
  {
    code: 'Pilar 03 • Perencanaan & Keuangan',
    title: 'APBDes & Pembangunan Desa',
    pic: 'Sekdes, Kaur Keuangan, Kaur Perencanaan & Kadus',
    modules: ['Usulan Pembangunan (Musdus)', 'Realisasi Pembangunan Fisik', 'Transparansi APBDes Real-Time']
  },
  {
    code: 'Pilar 04 • Kesejahteraan & Aset',
    title: 'Bansos, Aset & Ekonomi Desa',
    pic: 'Kasi Kesra, Kaur Umum & Pengurus BUMDes',
    modules: ['Manajemen Bantuan Sosial', 'Inventaris Aset & Tanah Kas', 'Katalog UMKM & BUMDes']
  },
  {
    code: 'Pilar 05 • Portal & Keamanan',
    title: 'Publikasi & Kendali Sistem',
    pic: 'Admin Sistem Desa (ADM) & Operator',
    modules: ['Berita Desa', 'Pengumuman Resmi', 'Integrasi WhatsApp Gateway', 'Pengaturan Menu Portal', 'Pengaturan Aplikasi & Kop', 'Pengaturan Grup Pengguna', 'Pengaturan Akun Pengguna']
  },
  {
    code: 'Dukungan Operasional • Helpdesk Terpadu',
    title: 'Dukungan Teknis & Helpdesk',
    pic: 'Tim Pendamping Pusat & Admin Desa',
    modules: ['Tiket Helpdesk Langsung dari Aplikasi', 'Pelacakan Status & Riwayat Solusi', 'Bimbingan Teknis Perangkat Desa', 'Pemeliharaan & Pembaruan Berkala']
  }
];

function KomitmenStempelMark({ dark = false }) {
  return (
    <div
      className={`flex w-full items-center gap-3.5 px-4 py-3 rounded-2xl border-2 border-dashed shadow-md select-none ${
        dark
          ? 'bg-slate-900/95 border-amber-400/80 text-white'
          : 'bg-gradient-to-r from-amber-50 via-white to-blue-50 border-amber-500/85 text-slate-900'
      }`}
    >
      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-amber-300 via-amber-500 to-amber-600 p-0.5 shrink-0 shadow-sm">
        <div className="w-full h-full rounded-full overflow-hidden bg-white flex items-center justify-center">
          <img
            src="/logo-kelola-desa.png"
            alt="Logo Kelola Desa ID"
            className="w-full h-full object-cover scale-110"
          />
        </div>
      </div>
      <div className="flex-1 text-center leading-snug">
        <div className="flex items-center justify-center gap-1.5">
          <span className={`text-[10px] sm:text-[11px] font-black uppercase tracking-widest ${dark ? 'text-amber-300' : 'text-blue-800'}`}>
            KELOLA DESA ID
          </span>
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
          <span className={`text-[9px] sm:text-[10px] font-bold uppercase tracking-wider ${dark ? 'text-slate-400' : 'text-slate-500'}`}>
            KOMITMEN UTUH
          </span>
        </div>
        <div className={`text-xs sm:text-sm font-black tracking-tight mt-0.5 ${dark ? 'text-white' : 'text-slate-950'}`}>
          &ldquo;DIGITALISASI TIDAK SETENGAH HATI&rdquo;
        </div>
        <div className={`text-[10px] sm:text-[11px] font-semibold mt-0.5 ${dark ? 'text-slate-300' : 'text-slate-600'}`}>
          Satu Ekosistem Utuh: Desa Mandiri, Wilayah Terkendali
        </div>
      </div>
    </div>
  );
}


const KELURAHAN_ROLES = [
  {
    id: 'kades',
    label: 'Lurah',
    badge: 'LURAH',
    title: 'Kendali Eksekutif & Persetujuan Digital Jarak Jauh',
    summary: 'Memantau ringkasan kinerja pelayanan kelurahan, serapan DPA Kelurahan, dan persetujuan dokumen strategis dari satu dashboard.',
    items: [
      { label: 'Dashboard Eksekutif Kelurahan', icon: BarChart3 },
      { label: 'Approval Surat & Dokumen', icon: FileText },
      { label: 'Monitoring Serapan DPA', icon: TrendingUp },
      { label: 'Pantauan Aspirasi Warga', icon: MessageSquare },
    ]
  },
  {
    id: 'sekdes',
    label: 'Sekretaris Lurah',
    badge: 'SEKLUR',
    title: 'Koordinator Administrasi & Sinkronisasi Antar-Seksi',
    summary: 'Mengawal tertib administrasi harian, verifikasi draf surat, serta penyelarasan dokumen perencanaan dan pelaporan kelurahan.',
    items: [
      { label: 'Verifikasi Berjenjang Surat', icon: FileText },
      { label: 'Koordinasi Para Kasi & Staf', icon: Users },
      { label: 'Penyelarasan Renja & DPA', icon: Target },
      { label: 'Kontrol Pengumuman Resmi', icon: Megaphone },
    ]
  },
  {
    id: 'kaur_keu',
    label: 'Kasi Ekonomi & Pembangunan',
    badge: 'EKONOMI & PEMBANGUNAN',
    title: 'Perencanaan Pembangunan & Transparansi DPA Real-Time',
    summary: 'Mencatat usulan musyawarah lingkungan/RW dan realisasi anggaran yang otomatis terpublikasi sebagai infografis transparan warga.',
    items: [
      { label: 'Transparansi DPA Otomatis', icon: Wallet },
      { label: 'Usulan Musrenbang Kelurahan', icon: Target },
      { label: 'Realisasi Fisik & Anggaran', icon: TrendingUp },
      { label: 'Baliho Digital DPA Kelurahan', icon: BarChart3 },
    ]
  },
  {
    id: 'kaur_tu',
    label: 'Tata Usaha & Umum',
    badge: 'TATA USAHA & UMUM',
    title: 'Tertib Inventarisasi Aset Kelurahan & Profil SOTK',
    summary: 'Mendigitalkan pencatatan inventaris barang milik daerah di kelurahan, data struktur pejabat/staf, dan tata kelola perkantoran.',
    items: [
      { label: 'Inventarisasi Aset Kelurahan', icon: Briefcase },
      { label: 'Struktur & Profil Pejabat', icon: Building2 },
      { label: 'Identitas & Profil Kelurahan', icon: Globe2 },
      { label: 'Direktori Nomor Darurat', icon: PhoneCall },
    ]
  },
  {
    id: 'kasi_pem',
    label: 'Kasi Pemerintahan, Kesra & Trantib',
    badge: 'PEMERINTAHAN & KESRA',
    title: 'Basis Data Penduduk Terpusat & Layanan Surat Ber-QR',
    summary: 'Memproses permohonan surat pengantar/keterangan warga secara cepat berbasis satu data kependudukan serta penyaluran bansos.',
    items: [
      { label: 'Data Penduduk Terpusat', icon: Users },
      { label: 'Layanan Surat & QR Verifikasi', icon: FileText },
      { label: 'Manajemen Bantuan Sosial', icon: Shield },
      { label: 'Tindak Lanjut Aspirasi Warga', icon: MessageSquare },
    ]
  },
  {
    id: 'kadus',
    label: 'Kepala Lingkungan / RW & LPMK',
    badge: 'KEWILAYAHAN & LPMK',
    title: 'Usulan Kewilayahan & Pemberdayaan UMKM Perkotaan',
    summary: 'Menghimpun usulan pembangunan tingkat RW/Lingkungan serta mempromosikan produk UMKM warga di marketplace kelurahan.',
    items: [
      { label: 'Usulan Pembangunan per RW', icon: MapPin },
      { label: 'Marketplace UMKM Kelurahan', icon: ShoppingBag },
      { label: 'Statistik Warga per RW/RT', icon: Users },
      { label: 'Pelaporan Lapangan Cepat', icon: Globe2 },
    ]
  },
  {
    id: 'warga',
    label: 'Masyarakat / Warga Kelurahan',
    badge: 'PORTAL WARGA',
    title: 'Layanan Mandiri 24 Jam & Transparansi Anggaran Publik',
    summary: 'Mengajukan surat keterangan dari rumah, memantau realisasi DPA kelurahan, menyampaikan aspirasi, dan belanja produk UMKM lokal.',
    items: [
      { label: 'Pengajuan Surat Online 24/7', icon: FileText },
      { label: 'Notifikasi Status via WhatsApp', icon: Globe2 },
      { label: 'Aspirasi & Aduan Ber-Tiket', icon: MessageSquare },
      { label: 'Akses Transparansi DPA & Renja', icon: CheckCircle2 },
    ]
  },
];

export default function GovLandingPage() {
  const [activeRole, setActiveRole] = useState('kades');
  const [tupoksiMode, setTupoksiMode] = useState('desa');
  const [heroTab, setHeroTab] = useState('perangkat');
  const [cms, setCms] = useState(DEFAULT_SAAS_CMS);
  const [formMode, setFormMode] = useState('demo');
  const [searchDesa, setSearchDesa] = useState('');
  const [selectedDesa, setSelectedDesa] = useState(null);
  const [formData, setFormData] = useState({
    nama: '', jabatan: 'Pemerintah Desa', whatsapp: '', wilayah: '', websiteDesa: '', paket: 'on_premise_desa', kategoriMitra: 'pemerintah-daerah', catatan: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);

  useEffect(() => {
    getSaasCmsConfig().then((r) => setCms(r.data));
  }, []);

  const filteredDesa = searchDesa.trim().length >= 2
    ? masterDesaKemendagri.filter(
        (d) => d.nama_desa?.toLowerCase().includes(searchDesa.toLowerCase())
      ).slice(0, 5)
    : [];

  const currentRoleList = tupoksiMode === 'kelurahan' ? KELURAHAN_ROLES : PERANGKAT_ROLES;
  const activeRoleObj = currentRoleList.find((r) => r.id === activeRole) || currentRoleList[0];

  const [waRedirectUrl, setWaRedirectUrl] = useState('');

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const wilayahText = selectedDesa
      ? `${selectedDesa.nama_desa}${selectedDesa.kecamatan ? `, Kec. ${selectedDesa.kecamatan}` : ''}`
      : formData.wilayah;

    const jenisLabel = formMode === 'mitra' ? 'Pendaftaran Mitra Wilayah' : 'Permohonan Demo & Implementasi KELOLA DESA ID';
    const peranLabel = formMode === 'mitra' ? `Kategori: ${formData.kategoriMitra}` : `Jabatan: ${formData.jabatan}`;
    const webUrl = formData.websiteDesa?.trim();
    const gabunganCatatan = [
      formMode === 'demo' && webUrl ? `Website Desa: ${webUrl}` : '',
      formData.catatan?.trim() || '',
    ].filter(Boolean).join(' | ');

    await createSaasLead({
      jenis: formMode,
      nama: formMode === 'mitra' ? formData.nama : `${formData.nama} (${formData.jabatan})`,
      whatsapp: formData.whatsapp,
      wilayah: wilayahText,
      paket: formMode === 'mitra' ? formData.kategoriMitra : formData.paket,
      catatan: gabunganCatatan,
    });

    const targetWa = (cms.whatsapp_number || '6281313768569').replace(/[^0-9]/g, '');
    const waMessage = [
      `Halo Tim PT Cinta Karya Kita (KELOLA DESA ID),`,
      `Saya mengajukan *${jenisLabel}* melalui portal official:`,
      `• Nama: ${formData.nama}`,
      `• ${peranLabel}`,
      `• Wilayah: ${wilayahText}`,
      formMode === 'demo' && webUrl ? `• Website Desa: ${webUrl}` : '',
      `• No. WhatsApp: ${formData.whatsapp}`,
      formData.catatan ? `• Catatan: ${formData.catatan}` : '',
    ].filter(Boolean).join('\n');

    const url = `https://wa.me/${targetWa}?text=${encodeURIComponent(waMessage)}`;
    setWaRedirectUrl(url);
    setSubmitting(false);
    setSubmittedSuccess(true);
  };

  return (
    <div id="beranda" className="min-h-screen bg-slate-50 text-slate-800">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img src="/logo-kelola-desa.png" alt="Logo Kelola Desa ID" className="w-10 h-10 rounded-full object-cover shadow-sm" />
            <div>
              <div className="font-extrabold text-slate-900 tracking-tight leading-none">KELOLA DESA ID</div>
              <div className="text-[11px] font-medium text-slate-500 mt-0.5">Tata Kelola Digital Desa &amp; Kelurahan</div>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-5 text-xs font-semibold text-slate-600">
            <a href="#sinergi" className="hover:text-blue-700">Sinergi .desa.id / .go.id</a>
            <a href="#kendali-wilayah" className="hover:text-blue-700">Kendali Wilayah</a>
            <a href="#perangkat" className="hover:text-blue-700">Tupoksi Perangkat</a>
            <a href="#modul" className="hover:text-blue-700">20 Modul</a>
            <a href="#implementasi" className="hover:text-blue-700">Alur Kerjasama</a>
            <a href="#sitemap" className="hover:text-blue-700">Sitemap</a>
            <a href="#paket" className="hover:text-blue-700">Paket Layanan</a>
          </nav>

          <div className="flex items-center gap-2">
            <Link to="/login" className="hidden sm:inline-flex px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50">
              Login Operator
            </Link>
            <a href="#kontak" onClick={() => setFormMode('demo')} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-700 text-white text-xs font-semibold hover:bg-blue-800 shadow-sm">
              Ajukan Demo <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section + Live Status Panel */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 text-white border-b border-blue-900/50 py-14 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-10 lg:items-start">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/25 border border-amber-300/50 text-amber-200 text-xs sm:text-[13px] font-bold shadow-sm lg:whitespace-nowrap">
              <ShieldCheck className="w-4 h-4 text-amber-300 shrink-0" />
              <span>One-Stop Solution Tata Kelola Pemerintahan Desa &amp; Kelurahan · Standar Kemendagri</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-[38px] font-extrabold text-white tracking-tight leading-[1.18]">
              <span className="text-amber-300">KELOLA DESA ID:</span> Platform Terpadu Tata Kelola &amp; Layanan Digital Pemerintah Desa &amp; Kelurahan
            </h1>

            <p className="text-base sm:text-lg text-slate-200 leading-relaxed">
              <strong className="text-white">Bukan sekadar website profil instansi.</strong> Platform ini adalah <strong className="text-sky-300">mesin kerja harian</strong> bagi Kepala Desa / Lurah, Sekretaris Desa / Lurah, seluruh Kaur &amp; Kasi, serta Kepala Dusun / RW dalam menjalankan tupoksinya — otomatis menghasilkan <strong className="text-white">Portal Transparansi &amp; Layanan Digital Warga secara real-time</strong> yang dapat <strong className="text-amber-200">terintegrasi ke domain .desa.id maupun subdomain kelurahan (.go.id)</strong>.
            </p>

            <div className="flex flex-wrap items-center gap-2 text-[11px] sm:text-xs font-semibold">
              <span className="px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200">
                ✓ Dual-Mode: Desa (APBDes) &amp; Kelurahan (DPA)
              </span>
              <span className="px-3 py-1 rounded-full bg-sky-500/20 border border-sky-400/40 text-sky-200">
                ✓ Kode Wilayah Kemendagri 10-Digit
              </span>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-1">
              <a href="#kontak" onClick={() => setFormMode('demo')} className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-amber-400 text-slate-950 text-sm font-extrabold hover:bg-amber-300 shadow-lg">
                Ajukan Demo Desa &amp; Kelurahan <ArrowRight className="w-4 h-4" />
              </a>
              <a href="#perangkat" className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 border border-white/20 text-white text-sm font-bold hover:bg-white/15">
                Lihat Alur Kerja Perangkat
              </a>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-5 border-t border-white/15">
              <div>
                <div className="text-xl sm:text-2xl font-extrabold text-amber-300">100%</div>
                <div className="text-xs text-slate-300 mt-0.5">Kemandirian Data &amp; Modul Desa</div>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-extrabold text-sky-300">SSL &amp; MFA</div>
                <div className="text-xs text-slate-300 mt-0.5">Keamanan Berlapis &amp; Privasi NIK</div>
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-extrabold text-white">20 Modul</div>
                <div className="text-xs text-slate-300 mt-0.5">Terpadu Seluruh Tupoksi Perangkat</div>
              </div>
            </div>
          </div>

          {/* Right Live Status Panel with 3 Interactive Tabs */}
          <div className="lg:col-span-5 space-y-4">
            <div className="w-full">
              <KomitmenStempelMark dark={true} />
            </div>
            <div className="bg-slate-900 rounded-3xl border border-slate-800 shadow-2xl overflow-hidden text-white">
              {/* Browser Window Top Bar */}
              <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                </div>
                <div className="px-3 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-300 font-medium truncate">
                  portal.namadesa.desa.id
                </div>
                <span className="px-2 py-0.5 rounded bg-blue-600/30 border border-blue-500/40 text-[10px] font-extrabold text-blue-300">
                  LIVE
                </span>
              </div>

              {/* 3 Interactive Tabs */}
              <div className="p-4 pb-0">
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-950 border border-slate-800 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setHeroTab('perangkat')}
                    className={`py-2 px-2 rounded-xl transition-all ${heroTab === 'perangkat' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                  >
                    Meja Perangkat
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroTab('warga')}
                    className={`py-2 px-2 rounded-xl transition-all ${heroTab === 'warga' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                  >
                    Portal Warga
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroTab('transparansi')}
                    className={`py-2 px-2 rounded-xl transition-all ${heroTab === 'transparansi' ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-white'}`}
                  >
                    Kendali Wilayah
                  </button>
                </div>
              </div>

              {/* Tab Content Box */}
              <div className="p-4 space-y-3.5">
                <div className="p-4 rounded-2xl bg-slate-800/70 border border-slate-700/80 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-blue-300">
                      {heroTab === 'perangkat' && 'Ruang Kerja Tupoksi Perangkat'}
                      {heroTab === 'warga' && 'Output Layanan Mandiri Warga'}
                      {heroTab === 'transparansi' && 'Kendali Eksekutif Wilayah'}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-500/20 border border-blue-400/30 text-[10px] font-bold text-blue-200">
                      {heroTab === 'perangkat' && '7 Grup RBAC'}
                      {heroTab === 'warga' && 'Aktif 24/7'}
                      {heroTab === 'transparansi' && 'KAB / KEC'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    {({
                      perangkat: [
                        { label: 'Alur Disposisi & Surat', value: 'Berjenjang Digital' },
                        { label: 'Basis Data Penduduk', value: 'Satu Data Terpusat' },
                        { label: 'APBDes & Aset Desa', value: 'Tercatat Real-Time' },
                        { label: 'Notifikasi Otomatis', value: 'WhatsApp Gateway' },
                      ],
                      warga: [
                        { label: 'Permohonan Surat Online', value: 'Verifikasi QR Code' },
                        { label: 'Kanal Aspirasi Warga', value: 'Laporan Berfoto' },
                        { label: 'Katalog UMKM & BUMDes', value: 'Etalase Lokal' },
                        { label: 'Berita & Nomor Darurat', value: 'Akses Cepat HP' },
                      ],
                      transparansi: [
                        { label: 'Early Warning System', value: 'Prioritas Pembinaan' },
                        { label: 'Konsolidasi APBDes & Aset', value: 'Real-Time Lintas Desa' },
                        { label: 'Penduduk, Bansos & UMKM', value: 'Satu Data Kemendagri' },
                        { label: 'Direktori Siaga & Rakor', value: 'PDF Resmi Siap Cetak' },
                      ],
                    }[heroTab]).map((card) => (
                      <div key={card.label} className="p-3 rounded-xl bg-slate-900/90 border border-slate-700/70">
                        <div className="text-[10px] text-slate-400">{card.label}</div>
                        <div className="font-extrabold text-white mt-1 text-xs">{card.value}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bottom Bar */}
                <div className="px-4 py-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3">
                  <div className="text-xs">
                    <div className="font-bold text-white">Terintegrasi Domain .desa.id</div>
                    <div className="text-[11px] text-slate-400">Berdampingan tanpa menghapus web lama</div>
                  </div>
                  <a href="#kontak" onClick={() => setFormMode('demo')} className="shrink-0 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold text-white">
                    Ajukan Demo
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sinergi Website Resmi .desa.id / SIDEKA-NG */}
      <section id="sinergi" className="py-16 bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="max-w-3xl mx-auto text-center space-y-3">
            <div className="text-xs font-extrabold uppercase tracking-wider text-blue-700">Arsitektur Terpadu &amp; Mandiri</div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Memperkuat Ekosistem Digital dan Website Desa &amp; Kelurahan Secara Mandiri
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              <strong>Kelola Desa ID</strong> dirancang bukan untuk menggantikan Website Resmi Instansi, melainkan hadir sebagai <strong>mesin kerja digital internal</strong> bagi perangkat desa maupun kelurahan dan sekaligus menghadirkan <strong>portal digital transparansi serta pelayanan warga secara real-time</strong> sebagai penguat (<em>complementary service layer</em>) bagi website resmi milik desa maupun kelurahan Anda.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
              <div className="text-xs font-extrabold text-blue-700">1. Mesin Kerja Kelola Desa ID</div>
              <h3 className="text-base font-bold text-slate-900">Ruang Kerja Digital Perangkat</h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Membantu Kades / Lurah, Sekdes / Seklur, Kaur, Kasi, serta Kadus / RW menjalankan tugas dan fungsi hariannya secara terpadu dengan keamanan MFA &amp; SSL.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-blue-50/60 border border-blue-200 space-y-2">
              <div className="text-xs font-extrabold text-blue-700">2. Output Otomatis Portal Warga</div>
              <h3 className="text-base font-bold text-slate-900">Transparansi &amp; Layanan Mandiri</h3>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                Hasil kerja perangkat langsung tersaji real-time menjadi layanan SUKET online ber-QR, infografis APBDes / DPA Kelurahan, aspirasi warga, dan etalase UMKM.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-slate-900 text-white space-y-2">
              <div className="text-xs font-extrabold text-blue-300">3. Penguat Fungsi Website Resmi</div>
              <h3 className="text-base font-bold">Memperkaya Fitur Web Desa &amp; Kelurahan</h3>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                Website resmi desa (.desa.id) maupun subdomain kelurahan (.go.id) tetap berjalan, sementara portal layanan mandiri Kelola Desa ID hadir sebagai complementary service layer terintegrasi.
              </p>
            </div>
          </div>

          {/* Prinsip Otonomi Digital Desa & Interoperabilitas */}
          <div className="mt-8 grid md:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-blue-50/70 border border-blue-200/80 space-y-2">
              <div className="inline-flex px-2.5 py-0.5 rounded-md bg-blue-700 text-white text-[10px] font-extrabold uppercase tracking-wider">
                Amanat UU Desa
              </div>
              <h3 className="text-base font-extrabold text-slate-900">Kedaulatan &amp; Tata Kelola Digital Mandiri</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Menempatkan Pemerintah Desa &amp; Kelurahan sebagai pengelola utama yang memegang kendali penuh atas domain resmi <strong>.desa.id</strong> maupun <strong>.go.id</strong>, pengaturan grup hak akses, serta data warganya secara mandiri.
              </p>
            </div>
            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-2">
              <div className="inline-flex px-2.5 py-0.5 rounded-md bg-slate-800 text-amber-300 text-[10px] font-extrabold uppercase tracking-wider">
                Sinergi Daerah
              </div>
              <h3 className="text-base font-extrabold text-slate-900">Interoperabilitas Data Lintas Instansi</h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Menyediakan pertukaran dan rekapitulasi data terstandar (kependudukan, kemiskinan/bansos, realisasi APBDes / DPA, dan aset) yang siap disinkronkan dengan Pemerintah Kecamatan, <strong>Dinas PMD</strong>, maupun <strong>Diskominfo</strong> tanpa input ulang manual.
              </p>
            </div>
          </div>

          {/* Standar Tata Kelola, Audit Trail, TTE & Skor Kematangan Digital */}
          <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-1.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">Interoperabilitas</div>
              <h4 className="text-sm font-extrabold text-slate-900">API &amp; Ekspor Terstandar</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Format ekspor terstruktur (Excel/CSV/JSON) dan antarmuka pertukaran data siap pakai untuk sinkronisasi ke Kecamatan, Dinas PMD, Diskominfo, dan BPS.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-1.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">Akuntabilitas</div>
              <h4 className="text-sm font-extrabold text-slate-900">Jejak Audit (Audit Trail)</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Pencatatan otomatis riwayat pembuatan, verifikasi, dan pengesahan surat maupun anggaran oleh perangkat desa sebagai dukungan kesiapan audit Inspektorat &amp; BPK.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-1.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">Otentikasi Resmi</div>
              <h4 className="text-sm font-extrabold text-slate-900">Kesiapan Integrasi TTE</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Arsitektur persuratan siap terhubung dengan Tanda Tangan Elektronik tersertifikasi (BSrE) untuk pengesahan dokumen Kades / Lurah &amp; Sekdes / Seklur mendampingi verifikasi QR.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-white border border-slate-200/90 shadow-sm space-y-1.5">
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-blue-700">Evaluasi Kinerja</div>
              <h4 className="text-sm font-extrabold text-slate-900">Indikator Kematangan Digital</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                Pemantauan skor keterisian data, publikasi APBDes / DPA, respons aspirasi warga, dan keaktifan Layanan SUKET untuk evaluasi kinerja &amp; lomba digitalisasi.
              </p>
            </div>
          </div>

          {/* Blok Unggulan: Kendali Eksekutif Wilayah (Kecamatan & Kabupaten) */}
          <div id="kendali-wilayah" className="mt-10 rounded-3xl bg-slate-950 text-white p-6 sm:p-10 border border-slate-800 shadow-xl space-y-8">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-3xl space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-600/20 border border-blue-500/40 text-blue-300 text-[11px] font-extrabold uppercase tracking-wider">
                    Kendali Eksekutif Wilayah (Kecamatan, Kabupaten &amp; Kota)
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-amber-400/15 border border-amber-400/40 text-amber-300 text-[10px] font-extrabold uppercase tracking-wider">
                    ★ Digitalisasi Tidak Setengah Hati
                  </span>
                </div>
                <h3 className="text-xl sm:text-3xl font-extrabold tracking-tight leading-snug">
                  Satu Layar Pemantauan Tata Kelola Desa &amp; Kelurahan untuk Pimpinan Daerah, Dinas PMD / Tapem, Diskominfo &amp; Camat
                </h3>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Tanpa membebani perangkat desa maupun kelurahan dengan laporan manual berulang. Seluruh data kependudukan, realisasi APBDes / DPA Kelurahan, pelayanan surat, bantuan sosial, aset, hingga kesiapsiagaan darurat teragregasi otomatis berdasarkan kode wilayah Kemendagri.
                </p>
              </div>
              <div className="shrink-0">
                <a
                  href="#kontak"
                  onClick={() => {
                    setFormMode('demo');
                    setFormData((prev) => ({
                      ...prev,
                      jabatan: 'Pemerintah Kabupaten / Kota (Dinas PMD / Diskominfo / Bappeda)',
                      catatan: prev.catatan || 'Permohonan Demo & Presentasi Kendali Eksekutif Wilayah (Kecamatan / Kabupaten / Kota)',
                    }));
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs sm:text-sm shadow-lg transition-colors"
                >
                  Ajukan Demo Kendali Wilayah
                </a>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-400">01 • Early Warning System</div>
                <h4 className="text-sm font-extrabold text-white">Peringatan Dini Pembinaan Wilayah</h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Mendeteksi otomatis desa maupun kelurahan dengan serapan APBDes / DPA rendah, tunggakan aspirasi warga, atau keterisian data yang belum optimal sebagai prioritas pembinaan Camat, Dinas PMD &amp; Diskominfo.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-blue-400">02 • Konsolidasi Sosial &amp; Ekonomi</div>
                <h4 className="text-sm font-extrabold text-white">Satu Data Penduduk, Bansos &amp; UMKM</h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Rekapitulasi jumlah jiwa, KK, piramida usia, mata pencaharian utama, sebaran penerima Bantuan Sosial (KPM per program), serta unit UMKM desa &amp; kelurahan aktif dalam satu dasbor terpadu.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">03 • Keuangan &amp; Kekayaan Wilayah</div>
                <h4 className="text-sm font-extrabold text-white">APBDes / DPA, Proyek Fisik &amp; Aset</h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Memantau pagu vs realisasi belanja APBDes / DPA Kelurahan, progres proyek fisik, usulan Musdus / Musrenbang, hingga inventarisasi Aset Desa &amp; Kelurahan lintas kecamatan.
                </p>
              </div>

              <div className="p-5 rounded-2xl bg-slate-900/90 border border-slate-800 space-y-2">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-rose-400">04 • Siaga Wilayah &amp; Rakor</div>
                <h4 className="text-sm font-extrabold text-white">Direktori Darurat &amp; Laporan PDF</h4>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Menghimpun kontak posko siaga desa &amp; kelurahan (Ambulans, Babinsa, Bhabinkamtibmas, Puskesmas), rekapitulasi per kecamatan, ekspor CSV, serta cetak laporan eksekutif PDF siap tanda tangan Rakor.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[11px] text-slate-400">
              <div>
                <strong className="text-slate-200">Otonomi Penuh di Desa &amp; Kelurahan, Kendali Terstandar di Wilayah:</strong> Desa (<strong className="text-blue-300">.desa.id</strong>) &amp; Kelurahan (<strong className="text-blue-300">.go.id</strong>) memegang kendali penuh operasional, sementara Kecamatan, Kabupaten &amp; Kota memperoleh visibilitas kinerja real-time.
              </div>
              <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-amber-300 font-bold shrink-0">
                Terintegrasi Kode Wilayah Kemendagri
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Matriks Tupoksi 7 Struktur Perangkat Desa */}
      <section id="perangkat" className="py-16 bg-slate-50 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="max-w-3xl mx-auto text-center space-y-3">
            <div className="text-xs font-extrabold uppercase tracking-wider text-blue-700">Sinergi Seluruh Struktur Pemerintahan</div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Ruang Kerja Sesuai Tupoksi Setiap Perangkat {tupoksiMode === 'kelurahan' ? 'Kelurahan' : 'Desa'}
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Pilih mode pemerintahan dan peran di bawah untuk melihat bagaimana Kelola Desa ID mempermudah pekerjaan harian tiap struktur {tupoksiMode === 'kelurahan' ? 'kelurahan' : 'desa'}.
            </p>
            <div className="pt-1 flex justify-center">
              <div className="inline-flex p-1 rounded-2xl bg-slate-200/80 border border-slate-300/70">
                <button
                  type="button"
                  onClick={() => setTupoksiMode('desa')}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all ${
                    tupoksiMode === 'desa'
                      ? 'bg-slate-900 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pemerintahan Desa (Kabupaten)
                </button>
                <button
                  type="button"
                  onClick={() => setTupoksiMode('kelurahan')}
                  className={`px-4 py-2 rounded-xl text-xs font-extrabold transition-all ${
                    tupoksiMode === 'kelurahan'
                      ? 'bg-blue-700 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Pemerintahan Kelurahan (Kota / Kab)
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-2">
            {currentRoleList.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setActiveRole(r.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                  activeRole === r.id
                    ? 'bg-blue-700 text-white border-blue-700 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-100">
              <div>
                <span className="inline-block px-3 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-extrabold">
                  PERAN: {activeRoleObj.badge}
                </span>
                <h3 className="mt-2 text-xl sm:text-2xl font-extrabold text-slate-900">{activeRoleObj.title}</h3>
                <p className="mt-1.5 text-sm text-slate-600 max-w-3xl">{activeRoleObj.summary}</p>
              </div>
              <a href="#kontak" onClick={() => setFormMode('demo')} className="shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800">
                Simulasikan Peran Ini <ArrowRight className="w-4 h-4" />
              </a>
            </div>
            <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {activeRoleObj.items.map((it) => (
                <div key={it.label} className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                    <it.icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs sm:text-sm font-bold text-slate-800">{it.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Katalog 20 Modul dalam 5 Pilar */}
      <section id="modul" className="py-16 bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="max-w-3xl mx-auto text-center space-y-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-blue-700">Arsitektur 20 Modul Terpadu</div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              5 Pilar Tata Kelola &amp; Dukungan Operasional Desa
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Seluruh 20 modul pemerintahan desa terintegrasi dalam satu basis data terpusat, dilengkapi kanal Helpdesk &amp; pendampingan teknis berkelanjutan.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FIVE_PILLARS.map((p, idx) => (
              <div key={idx} className="rounded-2xl border border-slate-200/90 bg-slate-50/70 p-6 flex flex-col justify-between">
                <div>
                  <div className="text-xs font-extrabold text-blue-700">{p.code}</div>
                  <h3 className="mt-1 text-lg font-extrabold text-slate-900">{p.title}</h3>
                  <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-600">
                    <Users className="w-3.5 h-3.5 text-blue-600" /> {p.pic}
                  </div>
                  <ul className="mt-4 pt-4 border-t border-slate-200/80 space-y-2">
                    {p.modules.map((m) => (
                      <li key={m} className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-800">
                        <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" />
                        <span>{m}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Alur Implementasi 4 Tahap */}
      <section id="implementasi" className="py-16 bg-slate-50 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="max-w-3xl mx-auto text-center space-y-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-blue-700">Tahapan Penerapan Mudah</div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Alur Implementasi &amp; Kerjasama Pemerintah Desa &amp; Kelurahan
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Pendampingan terstruktur dari tim teknis <strong>PT Cinta Karya Kita</strong> hingga seluruh perangkat siap beroperasi penuh.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { step: '01', title: 'Konsultasi & Pemetaan', desc: 'Diskusi kebutuhan layanan surat, struktur perangkat desa/kelurahan, APBDes/DPA, dan domain .desa.id / .go.id.' },
              { step: '02', title: 'Kustomisasi Domain & Modul', desc: 'Penyesuaian identitas visual desa/kelurahan, kop surat otomatis, aktivasi 20 modul, serta SSL & MFA.' },
              { step: '03', title: 'Bimbingan Teknis Perangkat', desc: 'Pelatihan praktis bagi Sekdes/Seklur, Kaur, Kasi, dan Operator dalam mengoperasikan ruang kerja.' },
              { step: '04', title: 'Go-Live, BAST & Pendampingan', desc: 'Peluncuran resmi portal layanan warga, Berita Acara Serah Terima (BAST), dan dukungan teknis.' }
            ].map((item) => (
              <div key={item.step} className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm space-y-3">
                <div className="w-9 h-9 rounded-xl bg-blue-700 text-white font-extrabold text-xs flex items-center justify-center">
                  {item.step}
                </div>
                <h3 className="text-base font-extrabold text-slate-900">{item.title}</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-8">
          {/* Pendampingan Regulasi PERDES & PERKADES */}
          <div className="mb-8 p-6 rounded-2xl bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white border border-blue-800/60 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="space-y-1.5 max-w-3xl">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-amber-400/20 border border-amber-400/40 text-amber-300 text-[10px] font-extrabold uppercase tracking-wider">
                Jaminan Kepatuhan &amp; Payung Hukum Instansi
              </div>
              <h3 className="text-base sm:text-lg font-extrabold text-white">
                Pendampingan Penyusunan Regulasi &amp; SOP (PERDES / PERKADES / SK Lurah)
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Kami menyediakan draf dan pendampingan penyusunan <strong>PERDES / PERKADES</strong> (untuk Pemerintah Desa) serta <strong>SK Lurah &amp; SOP Layanan</strong> (untuk Pemerintah Kelurahan) sebagai landasan hukum, Petunjuk Pelaksanaan (Juklak), dan Petunjuk Teknis (Juknis) penggunaan platform.
              </p>
            </div>
            <div className="shrink-0 flex flex-col sm:flex-row lg:flex-col gap-2 text-[11px] font-bold">
              <span className="px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-blue-100 text-center">
                ✓ Draf PERDES / SK Digitalisasi
              </span>
              <span className="px-3.5 py-2 rounded-xl bg-white/10 border border-white/15 text-amber-200 text-center">
                ✓ Draf Juklak &amp; Juknis SOP
              </span>
            </div>
          </div>
          </div>
        </div>
      </section>

      {/* Sitemap Ekosistem 4 Lapis (Tree Hierarchy) */}
      <section id="sitemap" className="py-16 bg-white border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-3xl mx-auto text-center space-y-2">
            <div className="inline-flex px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[11px] font-extrabold uppercase tracking-wider text-blue-700">
              Arsitektur Informasi &amp; Navigasi
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Sitemap Lengkap Ekosistem KELOLA DESA ID
            </h2>
            <p className="text-sm text-slate-600">
              Pemetaan struktur menyeluruh portal informasi resmi, ruang simulasi terverifikasi, serta arsitektur portal desa dan meja kerja perangkat.
            </p>
          </div>

          {/* Root Node */}
          <div className="mt-10 flex justify-center">
            <div className="px-7 py-4 rounded-2xl bg-slate-900 text-white shadow-lg border border-slate-800 text-center">
              <div className="text-[10px] font-extrabold uppercase tracking-widest text-amber-300">
                Root Ekosistem Kelola Desa ID
              </div>
              <div className="text-sm sm:text-base font-extrabold mt-0.5">https://kelola-desa.id</div>
              <div className="text-[11px] text-slate-300 mt-0.5">Sistem Operasi Tata Kelola Pemerintahan Desa</div>
            </div>
          </div>

          {/* Tree Connector Lines (Desktop) */}
          <div className="hidden lg:block max-w-5xl mx-auto">
            <div className="mx-auto w-0.5 h-6 bg-slate-300" />
            <div className="border-t-2 border-slate-300 mx-16" />
            <div className="grid grid-cols-4">
              <div className="flex justify-center"><div className="w-0.5 h-6 bg-slate-300" /></div>
              <div className="flex justify-center"><div className="w-0.5 h-6 bg-slate-300" /></div>
              <div className="flex justify-center"><div className="w-0.5 h-6 bg-slate-300" /></div>
              <div className="flex justify-center"><div className="w-0.5 h-6 bg-slate-300" /></div>
            </div>
          </div>
          <div className="mt-4 lg:mt-0 grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              {
                num: '01',
                title: 'Portal Official',
                sub: 'kelola-desa.id',
                dark: false,
                rows: [
                  ['Beranda Utama', '#beranda'],
                  ['Arsitektur Sinergi', '#sinergi'],
                  ['Tupoksi Perangkat', '#perangkat'],
                  ['20 Modul (5 Pilar)', '#modul'],
                  ['Alur Kerjasama', '#implementasi'],
                  ['Form Pengajuan', '#kontak'],
                ]
              },
              {
                num: '02',
                title: 'Ruang Simulasi',
                sub: 'Akses Demo Terjadwal',
                dark: false,
                rows: [
                  ['Meja Kerja Perangkat', 'Kades–Kadus'],
                  ['Simulasi Layanan SUKET', '/layanan-surat'],
                  ['Simulasi Cek QR Surat', '/verifikasi-surat'],
                  ['Simulasi APBDes', '/transparansi-apbdes'],
                  ['Simulasi Katalog UMKM', '/marketplace-umkm'],
                  ['Login Operator', '/login'],
                ]
              },
              {
                num: '03',
                title: 'Output Portal Warga',
                sub: '[namadesa].desa.id',
                dark: false,
                rows: [
                  ['Profil & Perangkat Desa', '/profil-desa'],
                  ['Berita & Pengumuman', '/berita'],
                  ['Ajukan & Unduh SUKET', '/unduh-surat'],
                  ['APBDes & Realisasi Fisik', '/transparansi-apbdes'],
                  ['Daftar Mandiri UMKM', '/daftar-umkm'],
                  ['Aspirasi & Darurat', '/aspirasi'],
                ]
              },
              {
                num: '04',
                title: 'Panel Admin & Keamanan',
                sub: '/admin & Security',
                dark: true,
                rows: [
                  ['Dashboard Eksekutif', '/admin'],
                  ['Autentikasi Ganda (MFA)', '/mfa'],
                  ['7 Grup Hak Akses', '/admin/pengguna'],
                  ['Verifikasi & QR SUKET', '/admin/surat'],
                  ['Input APBDes & Aset', '/admin/keuangan'],
                  ['Helpdesk & Bantuan', '/admin/helpdesk-klien'],
                ]
              }
            ].map((col) => (
              <div key={col.num} className={`rounded-2xl border p-4 shadow-sm ${col.dark ? 'bg-slate-900 border-slate-800 text-white' : 'bg-slate-50/80 border-slate-200/90 text-slate-800'}`}>
                <div className="flex items-center gap-2.5 pb-3 border-b border-slate-200/60">
                  <span className={`w-7 h-7 rounded-lg text-xs font-extrabold flex items-center justify-center shrink-0 ${col.dark ? 'bg-amber-400 text-slate-950' : 'bg-blue-700 text-white'}`}>{col.num}</span>
                  <div>
                    <div className="text-xs font-extrabold leading-tight">{col.title}</div>
                    <div className={`text-[11px] font-mono ${col.dark ? 'text-sky-300' : 'text-blue-700'}`}>{col.sub}</div>
                  </div>
                </div>
                <div className="mt-3 space-y-2">
                  {col.rows.map(([label, route]) => (
                    <div key={label} className={`px-3 py-2 rounded-xl border text-[11px] flex items-center justify-between gap-2 ${col.dark ? 'bg-slate-950/80 border-slate-800' : 'bg-white border-slate-200/80'}`}>
                      <span className="font-semibold truncate">{label}</span>
                      <code className={`px-1.5 py-0.5 rounded text-[10px] shrink-0 ${col.dark ? 'bg-white/10 text-slate-300' : 'bg-slate-100 text-slate-500'}`}>{route}</code>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Skema Pengadaan On-Premise Pemerintah */}
      <section id="paket" className="py-16 bg-slate-50 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
          <div className="max-w-3xl mx-auto text-center space-y-2">
            <div className="text-xs font-extrabold uppercase tracking-wider text-blue-700">Skema Pengadaan Proyek Pemerintah</div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Implementasi On-Premise Mandiri Instansi Pemerintah
            </h2>
            <p className="text-sm sm:text-base text-slate-600">
              Dirancang khusus untuk kebutuhan pengadaan pemerintah dengan kedaulatan penuh atas infrastruktur server, basis data, dan domain resmi instansi.
            </p>
          </div>

          <div className="grid md:grid-cols-2 gap-6 max-w-5xl mx-auto">
            <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-sm flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <span className="inline-block px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-bold">
                  Tingkat Pemerintah Desa &amp; Kelurahan
                </span>
                <h3 className="text-xl font-extrabold text-slate-900">On-Premise Pemerintah Desa &amp; Kelurahan</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Instalasi sistem tata kelola pada infrastruktur server atau cloud mandiri milik Pemerintah Desa maupun Kelurahan, terintegrasi dengan domain resmi <strong>.desa.id</strong> maupun <strong>.go.id</strong> serta pendampingan Bimbingan Teknis hingga BAST.
                </p>
              </div>
              <a
                href="#kontak"
                onClick={() => { setFormMode('demo'); setFormData({ ...formData, paket: 'on_premise_desa' }); }}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-blue-700 text-white text-xs font-bold hover:bg-blue-800"
              >
                Ajukan Penawaran &amp; Demo <ArrowRight className="w-4 h-4" />
              </a>
            </div>

            <div className="rounded-3xl border border-blue-600 bg-white p-7 shadow-md flex flex-col justify-between space-y-6">
              <div className="space-y-3">
                <span className="inline-block px-3 py-1 rounded-full bg-slate-900 text-white text-xs font-bold">
                  Tingkat Kecamatan / Kabupaten / Kota
                </span>
                <h3 className="text-xl font-extrabold text-slate-900">On-Premise Multi-Wilayah Pemerintah Daerah</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  Implementasi terpadu pada server pusat data (Data Center) Pemerintah Kabupaten / Kota, Diskominfo, Dinas PMD atau Bagian Pemerintahan untuk menyatukan tata kelola seluruh desa &amp; kelurahan dalam satu ekosistem kendali wilayah.
                </p>
              </div>
              <a
                href="#kontak"
                onClick={() => { setFormMode('demo'); setFormData({ ...formData, paket: 'on_premise_kabupaten' }); }}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
              >
                Konsultasi Pengadaan Daerah <ArrowRight className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Kontak, Formulir Pengajuan & Verifikasi Lisensi */}
      <section id="kontak" className="py-16 bg-white">

        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid lg:grid-cols-12 gap-8 items-stretch">

          {/* Kolom Kiri: Info Pengembang Resmi + Verifikasi Lisensi */}
          <div className="lg:col-span-5 space-y-5">
            <div className="space-y-2">
              <div className="inline-flex px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[11px] font-extrabold uppercase tracking-wider text-blue-700">
                Hubungi Tim Pengembang
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Mulai Transformasi Digital di Desa &amp; Kelurahan Anda
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Konsultasikan kebutuhan digitalisasi tata kelola desa maupun kelurahan, permintaan akun demo khusus perangkat, hingga jadwal presentasi bersama tim <strong>PT Cinta Karya Kita</strong>.
              </p>
            </div>

            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center gap-3.5">
                <img src="/logo-pt-ckk.png" alt="Logo PT Cinta Karya Kita" className="w-12 h-10 rounded-xl object-contain bg-white p-1 border border-slate-200 shrink-0" />
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Pengembang Resmi</div>
                  <div className="text-sm font-extrabold text-slate-900">PT Cinta Karya Kita (PT CKK)</div>
                  <div className="text-xs text-slate-500">Mitra Solusi Transformasi Digital Desa, Kelurahan &amp; Kabupaten/Kota di Indonesia</div>
                </div>
              </div>

              <a href={`https://wa.me/${(cms.whatsapp_number || "6281313768569").replace(/[^0-9]/g, "")}?text=${encodeURIComponent('Halo Tim PT Cinta Karya Kita, kami ingin berkonsultasi mengenai sistem Kelola Desa ID.')}`} target="_blank" rel="noreferrer" className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-blue-300 flex items-center gap-3.5 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                  <PhoneCall className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Phone / WhatsApp (Fast Response)</div>
                  <div className="text-sm font-extrabold text-blue-700">081313768569</div>
                  <div className="text-xs text-slate-500">Klik untuk chat langsung via WhatsApp</div>
                </div>
              </a>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div className="truncate">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Email Resmi</div>
                    <div className="text-sm font-extrabold text-slate-900 truncate">moch.wendy@gmail.com</div>
                  </div>
                </div>
                <button type="button" onClick={() => navigator.clipboard?.writeText('moch.wendy@gmail.com')} className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 shrink-0">
                  Salin
                </button>
              </div>
            </div>

            <LicenseVerifyWidget />
          </div>
          {/* Kolom Kanan: Formulir Pengajuan */}
          <div className="lg:col-span-7 bg-slate-50 rounded-3xl border border-slate-200/90 p-6 sm:p-8 shadow-sm">
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-200/70 rounded-xl text-xs font-bold mb-5">
              <button type="button" onClick={() => { setFormMode('demo'); setSubmittedSuccess(false); }} className={`py-2.5 rounded-lg transition-all ${formMode === 'demo' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'}`}>
                Permohonan Demo kelola.desa.id
              </button>
              <button type="button" onClick={() => { setFormMode('mitra'); setSubmittedSuccess(false); }} className={`py-2.5 rounded-lg transition-all ${formMode === 'mitra' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'}`}>
                Pendaftaran Mitra Wilayah
              </button>
            </div>

            <div className="mb-4">
              <KomitmenStempelMark dark={false} />
            </div>
            <h3 className="text-xl font-extrabold text-slate-900">
              {formMode === 'demo' ? 'Formulir Pengajuan Demo & Implementasi KELOLA DESA ID' : 'Formulir Pendaftaran Mitra Wilayah'}
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              Isi data berikut untuk menjadwalkan presentasi daring/luring atau meminta proposal penawaran resmi bagi instansi Anda.
            </p>

            {submittedSuccess ? (
              <div className="mt-6 p-5 rounded-2xl bg-blue-50 border border-blue-200 text-blue-900 text-xs space-y-1">
                <div className="font-bold text-sm flex items-center gap-2"><CheckCircle2 className="w-5 h-5 text-blue-700" /> Pengajuan Berhasil Tercatat</div>
                <p>Data telah tersimpan di sistem dan diteruskan ke WhatsApp resmi <strong>PT Cinta Karya Kita</strong>.</p>{waRedirectUrl && <a href={waRedirectUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 mt-2 px-3.5 py-2 rounded-xl bg-blue-700 text-white font-bold">Buka Chat WhatsApp Sekarang</a>}
              </div>
            ) : (
              <form onSubmit={handleSubmitForm} className="mt-5 space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">Nama Lengkap *</label>
                    <input type="text" required placeholder="Contoh: Bpk. Ahmad Suryana" value={formData.nama} onChange={(e) => setFormData({ ...formData, nama: e.target.value })} className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl" />
                  </div>
                  {formMode === 'demo' ? (
                    <div>
                      <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">Instansi / Lembaga *</label>
                      <select value={formData.jabatan} onChange={(e) => setFormData({ ...formData, jabatan: e.target.value })} className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl">
                        <option value="Pemerintah Desa">Pemerintah Desa</option>
                        <option value="Pemerintah Kelurahan">Pemerintah Kelurahan</option>
                        <option value="Pemerintah Kecamatan">Pemerintah Kecamatan</option>
                        <option value="Pemerintah Kabupaten / Kota (Dinas PMD / Diskominfo / Bappeda)">Pemerintah Kabupaten / Kota (Dinas PMD / Diskominfo / Bappeda)</option>
                        <option value="BUMDes / Lembaga Kemasyarakatan Desa">BUMDes / Lembaga Kemasyarakatan Desa</option>
                        <option value="Perorangan">Perorangan</option>
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">Kategori Organisasi / Instansi *</label>
                      <select value={formData.kategoriMitra} onChange={(e) => setFormData({ ...formData, kategoriMitra: e.target.value })} className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl">
                        <option value="pemerintah-daerah">Pemerintah Daerah (Pemkab / Pemkot / Kecamatan)</option>
                        <option value="bumn">Badan Usaha Milik Daerah (BUMD / BLUD)</option>
                        <option value="perusahaan-it">Perusahaan IT / System Integrator / Konsultan</option>
                        <option value="lsm">Lembaga Swadaya Masyarakat (LSM / NGO / Yayasan)</option>
                        <option value="perguruan-tinggi">Perguruan Tinggi / Lembaga Riset / Akademisi</option>
                        <option value="asosiasi">Asosiasi / Komunitas / Swasta (CSR)</option>
                      </select>
                    </div>
                  )}
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">
                      {formMode === 'demo' ? 'Nama Desa / Kelurahan & Kabupaten / Kota *' : 'Cakupan Kabupaten / Kota / Provinsi *'}
                    </label>
                    <input type="text" required placeholder={formMode === 'demo' ? 'Contoh: Kec. Padalarang / Desa Tagogapu / Kel. Cigugur Tengah' : 'Contoh: Provinsi Jawa Barat'} value={formData.wilayah} onChange={(e) => setFormData({ ...formData, wilayah: e.target.value })} className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">Nomor WhatsApp Aktif *</label>
                    <input type="tel" required placeholder="0812xxxxxxxx" value={formData.whatsapp} onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })} className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl" />
                  </div>
                </div>
                {formMode === 'demo' && (
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">URL Website Instansi Anda (opsional)</label>
                    <input type="text" placeholder="Contoh: https://namadesa.desa.id atau kelurahan.go.id" value={formData.websiteDesa} onChange={(e) => setFormData({ ...formData, websiteDesa: e.target.value })} className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl" />
                  </div>
                )}
                <div>
                  <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-700 mb-1">Catatan Tambahan (Opsional)</label>
                  <textarea rows={5} placeholder="Tuliskan informasi domain .desa.id / .go.id yang dimiliki, kebutuhan khusus desa/kelurahan/daerah, atau jadwal presentasi yang diharapkan..." value={formData.catatan} onChange={(e) => setFormData({ ...formData, catatan: e.target.value })} className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl" />
                </div>
                <button type="submit" disabled={submitting} className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-blue-700 text-white text-sm font-bold hover:bg-blue-800 shadow-sm">
                  <PhoneCall className="w-4 h-4" /> {submitting ? 'Mengirim Pengajuan...' : 'Kirim Pengajuan Terverifikasi'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Footer 3 Kolom */}
      <footer className="bg-slate-950 text-slate-300 pt-14 pb-24 md:pb-8 text-xs border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="grid md:grid-cols-12 gap-8 pb-10 border-b border-slate-800/80">
            <div className="md:col-span-6 space-y-3">
              <div className="flex items-center gap-2.5">
                <img src="/logo-kelola-desa.png" alt="Logo Kelola Desa ID" className="w-9 h-9 rounded-full object-cover" />
                <div>
                  <div className="font-extrabold text-white text-sm">KELOLA DESA ID</div>
                  <div className="text-[11px] text-slate-400">By PT Cinta Karya Kita</div>
                </div>
              </div>
              <p className="text-amber-300 leading-relaxed max-w-md">
                One-Stop Solution Tata Kelola Pemerintahan Desa & Kelurahan serta Interoperabilitas Wilayah. Mewujudkan kemandirian digital instansi, penguatan ekosistem domain resmi (.desa.id & .go.id), serta pelayanan publik yang transparan, akuntabel, dan terintegrasi.
              </p>
              <span className="inline-block px-3 py-1 rounded-lg bg-white/5 border border-white/10 font-mono text-[11px] text-sky-300">kelola-desa.id</span>
            </div>
            <div className="md:col-span-3 space-y-2.5">
              <div className="font-extrabold uppercase tracking-wider text-white text-[11px]">Navigasi Cepat</div>
              <ul className="space-y-2 text-slate-400">
                <li><a href="#beranda" className="hover:text-white">Beranda</a></li>
                <li><a href="#sinergi" className="hover:text-white">Arsitektur Sinergi</a></li>
                <li><a href="#perangkat" className="hover:text-white">Tupoksi Perangkat</a></li>
                <li><a href="#modul" className="hover:text-white">20 Modul &amp; Pilar</a></li>
                <li><a href="#sitemap" className="hover:text-white">Sitemap Ekosistem</a></li>
              </ul>
            </div>
            <div className="md:col-span-3 space-y-2.5">
              <div className="font-extrabold uppercase tracking-wider text-white text-[11px]">Kontak &amp; Dukungan</div>
              <ul className="space-y-2 text-slate-400">
                <li className="text-white font-semibold">PT Cinta Karya Kita (PT CKK)</li>
                <li>081313768569</li>
                <li>moch.wendy@gmail.com</li>
                <li><Link to="/login" className="text-sky-300 hover:underline">Login Operator Desa</Link></li>
              </ul>
            </div>
          </div>
          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slate-500">
            <div>© 2026 <strong className="text-slate-300">PT Cinta Karya Kita</strong>. Hak Cipta Dilindungi Undang-Undang.</div>
            <div>KELOLA DESA ID — Mewujudkan Tata Kelola Pemerintahan Desa & Kelurahan yang Tertib, Transparan, dan Melayani.</div>
          </div>
        </div>
      </footer>
      {/* Floating Bottom Navbar Mobile */}
      <nav aria-label="Navigasi Cepat Mobile" className="md:hidden fixed bottom-3 inset-x-3 z-50 bg-white/95 backdrop-blur-md border border-slate-200/90 shadow-xl rounded-2xl px-2 py-1.5">
        <div className="grid grid-cols-5 gap-1 items-center text-[10px] font-bold">
          <a href="#beranda" className="flex flex-col items-center justify-center py-1.5 rounded-xl text-slate-600 hover:text-blue-700 hover:bg-blue-50/80 transition-colors">
            <Landmark className="w-4 h-4 mb-0.5 text-slate-500" />
            <span>Beranda</span>
          </a>
          <a href="#sinergi" className="flex flex-col items-center justify-center py-1.5 rounded-xl text-slate-600 hover:text-blue-700 hover:bg-blue-50/80 transition-colors">
            <Layers className="w-4 h-4 mb-0.5 text-slate-500" />
            <span>Sinergi</span>
          </a>
          <a
            href="#kontak"
            onClick={() => { setFormMode('demo'); setSubmittedSuccess(false); }}
            className="flex flex-col items-center justify-center -mt-4 py-2 px-1 rounded-2xl bg-gradient-to-br from-blue-700 via-blue-800 to-indigo-900 text-white shadow-lg shadow-blue-900/30 ring-4 ring-white hover:brightness-110 active:scale-95 transition-all"
          >
            <Sparkles className="w-4 h-4 mb-0.5 text-amber-300" />
            <span className="tracking-wide font-extrabold">Demo</span>
          </a>
          <a href="#modul" className="flex flex-col items-center justify-center py-1.5 rounded-xl text-slate-600 hover:text-blue-700 hover:bg-blue-50/80 transition-colors">
            <Building2 className="w-4 h-4 mb-0.5 text-slate-500" />
            <span>20 Modul</span>
          </a>
          <a href="#sitemap" className="flex flex-col items-center justify-center py-1.5 rounded-xl text-slate-600 hover:text-blue-700 hover:bg-blue-50/80 transition-colors">
            <Globe className="w-4 h-4 mb-0.5 text-slate-500" />
            <span>Sitemap</span>
          </a>
        </div>
      </nav>
    </div>
  );
}
