import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2, Users, Globe2, CheckCircle2, ArrowRight,
  MessageSquare, ShieldCheck, Layers, Sparkles, PhoneCall,
  LayoutDashboard, ExternalLink, Check, X, Home, LayoutGrid, Package, Handshake
} from 'lucide-react';
import LicenseVerifyWidget from '../components/saas/LicenseVerifyWidget';
import { DesktopBackofficePreview, MobilePortalPreview, KabupatenControlPreview, MitraStrategisPreview } from '../components/saas/SaasRolePreviews';
import { createSaasLead } from '../lib/saasLeads';
import { DEFAULT_SAAS_CMS, getSaasCmsConfig } from '../lib/saasCmsConfig';
import { SAAS_MODULE_GROUPS } from '../data/saasLandingData';
import * as masterDesaMod from '../data/masterDesaKemendagri';

const MASTER_DESA_KEMENDAGRI =
  masterDesaMod.MASTER_DESA_KEMENDAGRI ||
  masterDesaMod.default ||
  Object.values(masterDesaMod).find(Array.isArray) ||
  [];

export default function SaasLandingPage() {
  const [activeTab, setActiveTab] = useState('warga');
  const [cms, setCms] = useState(DEFAULT_SAAS_CMS);
  useEffect(() => { getSaasCmsConfig().then((r) => setCms(r.data)); }, []);
  const [formMode, setFormMode] = useState('demo');
  const [searchDesa, setSearchDesa] = useState('');
  const [selectedDesa, setSelectedDesa] = useState(null);
  const [formData, setFormData] = useState({ nama: '', whatsapp: '', wilayah: '', paket: 'medium', catatan: '' });
  const [submitting, setSubmitting] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [submittedSummary, setSubmittedSummary] = useState(null);

  const filteredDesa = searchDesa.trim().length >= 2
    ? MASTER_DESA_KEMENDAGRI.filter(
        (d) =>
          d.nama_desa?.toLowerCase().includes(searchDesa.toLowerCase()) ||
          d.kode_desa?.includes(searchDesa)
      ).slice(0, 5)
    : [];

  const handleSubmitWa = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    const wilayahText = selectedDesa ? `${selectedDesa.nama_desa} (${selectedDesa.kode_desa})` : formData.wilayah;
    await createSaasLead({
      jenis: formMode,
      nama: formData.nama,
      whatsapp: formData.whatsapp,
      wilayah: wilayahText,
      kode_desa: selectedDesa?.kode_desa || '',
      nama_desa: selectedDesa?.nama_desa || '',
      paket: formData.paket,
      catatan: formData.catatan,
    });
    setSubmitting(false);
    setSubmittedSuccess(true);
    setSubmittedSummary({ nama: formData.nama, jenis: formMode === 'demo' ? 'Demo Desa' : 'Mitra Wilayah', wilayah: formData.wilayah, status: 'Menunggu Verifikasi' });
    setFormData({ nama: '', whatsapp: '', wilayah: '', paket: 'medium', catatan: '' });
    setSelectedDesa(null);
    setSearchDesa('');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 pb-24 md:pb-0" style={{ fontFamily: "'Plus Jakarta Sans', 'Inter', system-ui, sans-serif" }}>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3 shrink-0">
            <img src="/logo-kelola-desa.png" alt="KELOLA DESA" className="w-9 h-9 rounded-full object-contain bg-white border border-blue-200/70 shrink-0" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold text-slate-900 tracking-tight text-base whitespace-nowrap">KELOLA DESA</span>
                <span className="hidden md:inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap">Official Platform</span>
              </div>
              <span className="text-[11px] text-slate-500 block whitespace-nowrap">Sistem Operasi Desa Digital Mandiri</span>
            </div>
          </div>
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a href="#solusi" className="hover:text-blue-600 transition-colors">Ekosistem</a>
            <a href="#perbandingan" className="hover:text-blue-600 transition-colors">Keunggulan</a>
            <a href="#modul" className="hover:text-blue-600 transition-colors">18 Modul</a>
            <a href="#paket" className="hover:text-blue-600 transition-colors">Paket Layanan</a>
            <a href="#daftar" className="hover:text-blue-600 transition-colors">Demo & Mitra</a>
          </nav>
          <div className="flex items-center gap-2.5 md:flex">
            <Link to="/login" className="md:block hidden px-3.5 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-xl transition-colors">
              Masuk Backoffice
            </Link>
            <a href="#daftar" className="hidden md:inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold bg-blue-600 text-white rounded-xl hover:bg-blue-700 shadow-sm transition-colors">
              Ajukan Demo
            </a>
            <Link to="/login" className="md:hidden px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl">
              Masuk
            </Link>
          </div>
        </div>
      </header>

      <section className="pt-14 pb-16 px-4 sm:px-6 border-b border-slate-200/70 bg-gradient-to-b from-white via-blue-50/30 to-[#F8FAFC]">
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold mb-5">
            <Sparkles className="w-3.5 h-3.5" /> {cms.hero_badge}
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight leading-tight">
            Ekosistem Digital Terpadu untuk Kemandirian Administrasi dan Pelayanan Desa Modern.
          </h1>
          <p className="mt-4 text-base md:text-lg text-slate-600 max-w-3xl mx-auto leading-relaxed">
            Permudah tugas pokok dan fungsi perangkat desa setiap hari, hadirkan portal layanan mandiri yang interaktif bagi warga, serta bangun tata kelola data wilayah yang terintegrasi penuh dalam satu platform.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a href="#daftar" onClick={(e) => { e.preventDefault(); document.getElementById('daftar')?.scrollIntoView({ behavior: 'smooth' }); }} className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700 shadow-sm transition-all">
              Ajukan Jadwal Demo <ArrowRight className="w-4 h-4" />
            </a>
            <a href="#daftar" className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white border border-slate-200 text-slate-800 font-semibold text-sm hover:bg-slate-50 shadow-sm transition-all">
              Ajukan Aktivasi / Kemitraan
            </a>
          </div>
          <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-3 max-w-4xl mx-auto text-left">
            {[
              { label: 'Total Modul Terpadu', val: '18 Modul', sub: 'Back Office & Portal Publik' },
              { label: 'Kontrol Akses Perangkat', val: '7 Grup RBAC', sub: 'Tanpa hierarki berlapis' },
              { label: 'Dukungan Operasional Desa', val: 'Helpdesk 24/7', sub: 'Backoffice & Panduan Aplikasi' },
              { label: 'Model Implementasi', val: 'SaaS / On-Prem', sub: 'Desa, Pemkab & Mitra' },
            ].map((stat) => (
              <div key={stat.label} className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm">
                <span className="text-[11px] font-medium text-slate-500 block">{stat.label}</span>
                <span className="text-lg font-bold text-slate-900 mt-0.5 block">{stat.val}</span>
                <span className="text-[11px] text-blue-600 font-medium">{stat.sub}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section id="solusi" className="py-14 px-4 sm:px-6 max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Arsitektur Multi-Peran</span>
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mt-1">Dirancang untuk Empat Pemangku Kepentingan Utama</h2>
        </div>
        <div className="flex flex-wrap justify-center gap-2.5 mb-6">
          {[
            { id: 'warga', label: 'Warga (Smart-Society)', icon: Users },
            { id: 'desa', label: 'Pemerintah Desa', icon: Building2 },
            { id: 'kabupaten', label: 'Pemerintah Kabupaten', icon: Globe2 },
            { id: 'mitra', label: 'Mitra Strategis', icon: ShieldCheck },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-all ${
                  active ? 'bg-blue-600 text-white border-blue-600 shadow-sm' : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4" /> {tab.label}
              </button>
            );
          })}
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 md:p-8 shadow-sm text-sm text-slate-700">
          {activeTab === 'desa' && (
            <div className="grid md:grid-cols-2 gap-6 items-center">
              <div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">Back Office Perangkat Desa</span>
                <h3 className="text-xl font-bold text-slate-900 mt-3">Eksekusi Tupoksi Harian Tanpa Pekerjaan Berulang</h3>
                <p className="text-slate-600 mt-2 leading-relaxed">Kades, Sekdes, Kaur, Kasi, dan Kadus bekerja dalam satu kendali terpadu dengan pembagian izin 7 grup resmi tanpa hierarki berlapis.</p>
                <ul className="mt-4 space-y-2">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" /> Administrasi kependudukan berbasis KK & generate otomatis laporan penduduk terfilterisasi demografi</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" /> Pelayanan SUKET end-to-end tervalidasi NIK penduduk, tanda tangan elektronik (TTE), dan verifikasi QR</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" /> Auto-generate baliho APBDesa & papan kegiatan realisasi pembangunan siap cetak dalam satu klik</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" /> Manajemen tugas pokok perangkat desa dengan pembagian hak akses grup yang presisi</li>
                </ul>
              </div>
              <DesktopBackofficePreview />
            </div>
          )}
          {activeTab === 'warga' && (
            <div className="grid md:grid-cols-2 gap-6 items-center">
              <div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">Front Office Portal Publik</span>
                <h3 className="text-xl font-bold text-slate-900 mt-3">Portal Layanan & Interaksi Warga Modern Social</h3>
                <p className="text-slate-600 mt-2 leading-relaxed">Menghadirkan kanal komunikasi dua arah yang responsif di ponsel warga—bukan sekadar website profil statis.</p>
                <ul className="mt-4 space-y-2">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" /> Pengajuan SUKET mandiri dengan verifikasi NIK & unduh dokumen sah ber-TTE via WhatsApp</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" /> Laporan aspirasi warga berfoto dengan tiket tindak lanjut</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" /> Etalase UMKM, BUMDes, berita & agenda kegiatan desa</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" /> Pantauan real-time RKPDesa, realisasi proyek pembangunan, dan transparansi APBDesa</li>
                </ul>
              </div>
              <MobilePortalPreview />
            </div>
          )}
          {activeTab === 'kabupaten' && (
            <div className="grid md:grid-cols-2 gap-6 items-center">
              <div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">Skala Pemkab</span>
                <h3 className="text-xl font-bold text-slate-900 mt-3">Standarisasi Tata Kelola Data Desa Se-Kabupaten</h3>
                <p className="text-slate-600 mt-2 leading-relaxed">Arsitektur Multi-Perdesa memungkinkan aktivasi puluhan hingga ratusan desa dalam satu kabupaten secara cepat, terukur, dan terintegrasi untuk percepatan Smart Village daerah.</p>
                <ul className="mt-4 space-y-2">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" /> Identitas unik berbasis Kode Desa</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" /> Dashboard pemantauan lintas desa yang seragam</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" /> Pilihan Layanan Cloud Resmi atau Server On-Premise Diskominfo</li>
                </ul>
              </div>
              <KabupatenControlPreview />
            </div>
          )}
          {activeTab === 'mitra' && (
            <div className="grid md:grid-cols-2 gap-6 items-center">
              <div>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">Ekspansi Regional</span>
                <h3 className="text-xl font-bold text-slate-900 mt-3">Kolaborasi Digitalisasi Desa di Seluruh Indonesia</h3>
                <p className="text-slate-600 mt-2 leading-relaxed">Mitra Strategis & Implementator dapat memperluas cakupan digitalisasi desa melalui skema kemitraan pemasaran dan pendampingan di berbagai wilayah.</p>
                <ul className="mt-4 space-y-2">
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" /> Skema kemitraan pengadaan & pendampingan di berbagai daerah</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" /> Paket on-premise & lisensi resmi untuk kabupaten/kota</li>
                  <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0" /> Dukungan materi onboarding & dokumentasi implementasi</li>
                </ul>
              </div>
              <MitraStrategisPreview />
            </div>
          )}
        </div>
      </section>

      <section id="perbandingan" className="py-12 px-4 sm:px-6 max-w-6xl mx-auto">
        <div className="grid md:grid-cols-2 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-sm">
            <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2"><X className="w-4 h-4 text-rose-600" /> Pengelolaan Manual & Web Statis Lama</h3>
            <ul className="space-y-2 text-xs text-slate-600">
              <li>• Website desa hanya profil statis tanpa layanan surat maupun aspirasi</li>
              <li>• Data penduduk, surat, dan APBDes terpisah di banyak berkas</li>
              <li>• Sulit diintegrasikan serentak di tingkat kabupaten</li>
              <li>• Infrastruktur, domain, dan data dikuasai penuh pihak ketiga (ketergantungan vendor tinggi)</li>
            </ul>
          </div>
          <div className="bg-white p-6 rounded-2xl border-2 border-blue-600/30 shadow-sm">
            <h3 className="font-bold text-blue-800 mb-3 flex items-center gap-2"><Check className="w-4 h-4 text-blue-600" /> Ekosistem Terpadu & Platform Penguat KELOLA DESA</h3>
            <ul className="space-y-2 text-xs text-slate-700">
              <li>• Integrasi Single-Click ke website desa eksisting tanpa merubah struktur lama (Non-Disruptive)</li>
              <li>• Berfungsi sebagai Complementary Service Layer yang menghubungkan Back-Office & Portal Warga secara real-time</li>
              <li>• Multi-Desa SaaS & On-Premise patuh regulasi dengan SUKET ber-TTE & WhatsApp Gateway otomatis</li>
              <li>• Kedaulatan penuh aset digital: infrastruktur, domain desa.id, dan database dikelola mandiri oleh desa tanpa ketergantungan vendor</li>
            </ul>
          </div>
        </div>
      </section>
      <section id="modul" className="py-14 px-4 sm:px-6 bg-white border-y border-slate-200/80">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Katalog Sistem</span>
            <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mt-1">18 Modul Operasional & Portal Desa</h2>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
            {SAAS_MODULE_GROUPS.map((grp) => (
              <div key={grp.category} className="p-5 rounded-2xl border border-slate-200/80 bg-[#F8FAFC]">
                <Layers className="w-5 h-5 text-blue-600 mb-3" />
                <h3 className="font-bold text-slate-900 text-sm mb-3">{grp.category}</h3>
                <ul className="space-y-2 text-xs text-slate-600">
                  {grp.items.map((item) => (
                    <li key={item} className="flex items-start gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" /><span>{item}</span></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="paket" className="py-14 px-4 sm:px-6 max-w-6xl mx-auto">
        <div className="text-center mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600">Paket Layanan & Lisensi Resmi</span>
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mt-1">Pilihan Paket Layanan & Implementasi On-Premise</h2>
        </div>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {cms.packages.map((pkg) => {
            const isSelected = formData.paket === pkg.id;
            return (
            <div key={pkg.id} onClick={() => setFormData((prev) => ({ ...prev, paket: pkg.id }))} className={`cursor-pointer transition-all rounded-2xl p-5 bg-white border flex flex-col justify-between shadow-sm ${isSelected ? 'border-blue-600 ring-2 ring-blue-600/20' : 'border-slate-200/80 hover:border-blue-300'}`}>
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200/70">{pkg.badge}</span>
                  <span className="text-[11px] font-medium text-slate-500">{pkg.modulesCount}</span>
                </div>
                <h3 className="text-lg font-bold text-slate-900">{pkg.name}</h3>
                {pkg.id === 'onpremise' ? (
                  <>
                    <div className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900">Penyesuaian Khusus</div>
                    <div className="text-xs font-medium text-slate-500">Sesuai spesifikasi server desa atau skala konsorsium kabupaten</div>
                  </>
                ) : (
                  <>
                    <div className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900">
                      {pkg.id === 'basic' ? 'Rp 291.000' : pkg.id === 'medium' ? 'Rp 625.000' : 'Rp 1.200.000'}
                    </div>
                    <div className="text-xs font-medium text-slate-500">/bulan</div>
                    <div className="text-xs font-medium text-slate-500 mt-0.5">
                      Ditagih Rp {pkg.id === 'basic' ? '3.500.000' : pkg.id === 'medium' ? '7.500.000' : '14.500.000'} / tahun
                    </div>
                  </>
                )}
                <ul className="space-y-2 text-xs text-slate-700 mb-5">
                  {pkg.features.map((f) => (
                    <li key={f} className="flex items-start gap-2"><CheckCircle2 className="w-3.5 h-3.5 text-blue-600 shrink-0 mt-0.5" /><span>{f}</span></li>
                  ))}
                </ul>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFormMode('demo');
                  setFormData((prev) => ({ ...prev, paket: pkg.id }));
                  document.getElementById('daftar')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className={`w-full text-center py-2.5 rounded-xl text-xs font-semibold transition-colors ${isSelected ? 'bg-blue-600 text-white hover:bg-blue-700' : 'bg-slate-100 text-slate-800 hover:bg-slate-200'}`}
              >
                {pkg.id === 'onpremise' ? 'Konsultasi Kebutuhan On-Premise' : (isSelected ? `Terpilih: ${pkg.name}` : `Pilih ${pkg.name}`)}
              </button>
            </div>
            );
          })}
        </div>
      </section>

      <section className="py-10 px-4 sm:px-6 max-w-6xl mx-auto">
        <LicenseVerifyWidget />
      </section>

      <section id="daftar" className="py-14 px-4 sm:px-6 bg-white border-t border-slate-200/80">
        <div className="max-w-5xl mx-auto grid md:grid-cols-2 gap-8 items-start">
          <div className="space-y-4">
            <h2 className="text-2xl font-bold text-slate-900">Aktivasi Demo Desa atau Gabung Mitra Wilayah</h2>
            <p className="text-slate-600 text-sm">Ajukan jadwal simulasi sistem untuk pemerintah desa atau daftar sebagai mitra strategis perluasan digitalisasi wilayah di seluruh Indonesia.</p>
            <div className="space-y-2 pt-2">
              {cms.patch_notes.map((n) => (
                <div key={n.version} className="text-xs bg-[#F8FAFC] border border-slate-200/80 p-3 rounded-xl">
                  <span className="font-bold text-blue-700">{n.version}</span> • <span className="text-slate-500">{n.date}</span> — <span className="font-semibold text-slate-800">{n.title}</span>
                </div>
              ))}
            </div>
          </div>
          <form onSubmit={handleSubmitWa} className="bg-[#F8FAFC] border border-slate-200/80 rounded-2xl p-6 shadow-sm space-y-4">
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-200/70 rounded-xl text-xs font-semibold">
              <button type="button" onClick={() => setFormMode('demo')} className={`py-2 rounded-lg ${formMode === 'demo' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'}`}>Demo Desa</button>
              <button type="button" onClick={() => setFormMode('mitra')} className={`py-2 rounded-lg ${formMode === 'mitra' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'}`}>Mitra Wilayah</button>
            </div>
            <input required type="text" value={formData.nama} onChange={(e) => setFormData({ ...formData, nama: e.target.value })} placeholder="Nama Lengkap & Jabatan (Contoh: Sekdes / Staf Pemkab)" className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl" />
            {formMode === 'demo' ? (
              <div>
                <input type="text" value={searchDesa} onChange={(e) => { setSearchDesa(e.target.value); setSelectedDesa(null); setFormData({ ...formData, wilayah: e.target.value }); }} placeholder="Nama Desa & Kabupaten (Contoh: Desa Tagog Apu, Kab. Bandung Barat)" className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl" />
                {filteredDesa.length > 0 && !selectedDesa && (
                  <div className="mt-1.5 border border-slate-200 rounded-xl divide-y bg-white text-xs">
                    {filteredDesa.map((d) => (
                      <button key={d.kode_desa} type="button" onClick={() => { setSelectedDesa(d); setSearchDesa(`${d.kode_desa} - ${d.nama_desa}`); }} className="w-full text-left px-3.5 py-2 hover:bg-blue-50">
                        <span className="font-mono font-bold text-blue-700">{d.kode_desa}</span> — {d.nama_desa}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <input required type="text" value={formData.wilayah} onChange={(e) => setFormData({ ...formData, wilayah: e.target.value })} placeholder="Cakupan Kabupaten / Provinsi" className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl" />
            )}
            {formMode === 'demo' ? (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Pilihan Paket / Model Implementasi</label>
                <select
                  value={formData.paket}
                  onChange={(e) => setFormData({ ...formData, paket: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                >
                  <option value="basic">Paket Starter (7 Modul Inti)</option>
                  <option value="medium">Paket Reguler (13 Modul Terpadu)</option>
                  <option value="premium">Paket Premium (18 Modul Lengkap)</option>
                  <option value="onpremise">Paket On-Premise (Server Mandiri Desa / Kabupaten)</option>
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori Organisasi / Instansi</label>
                <select
                  value={formData.paket}
                  onChange={(e) => setFormData({ ...formData, paket: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                >
                  <option value="pemerintah-daerah">Pemerintah Daerah (Pemkab / Pemkot / Kecamatan)</option>
                  <option value="bumn">Badan Usaha Milik Daerah (BUMD / BLUD)</option>
                  <option value="perusahaan-it">Perusahaan IT / System Integrator / Konsultan</option>
                  <option value="lsm">Lembaga Swadaya Masyarakat (LSM / NGO / Yayasan)</option>
                  <option value="perguruan-tinggi">Perguruan Tinggi / Lembaga Riset / Akademisi</option>
                  <option value="asosiasi">Asosiasi / Komunitas / Swasta (CSR)</option>
                </select>
              </div>
            )}
            <input required type="tel" value={formData.whatsapp} onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })} placeholder="Nomor WhatsApp Aktif (08xx...)" className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl" />
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan Tambahan</label>
              <textarea rows={3} value={formData.catatan} onChange={(e) => setFormData({ ...formData, catatan: e.target.value })} placeholder="Tuliskan kebutuhan khusus desa/kabupaten, jumlah desa binaan, atau jadwal demo yang diharapkan..." className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500" />
            </div>
            {' '}
            <p className="text-[11px] text-slate-500">Tautan & kredensial demo eksklusif hanya dikirimkan setelah verifikasi identitas instansi.</p>
            <button type="submit" className="w-full py-3 rounded-xl bg-blue-600 text-white font-semibold text-sm hover:bg-blue-700">{submitting ? 'Mengirim Pengajuan...' : 'Kirim Pengajuan'}</button>
          </form>
        </div>
      </section>

      <footer className="py-8 px-4 bg-[#F8FAFC] border-t border-slate-200/80 text-center text-xs text-slate-500">
        <img src="/logo-kelola-desa.png" alt="KELOLA DESA" className="h-10 w-10 rounded-full object-contain mx-auto mb-2" />
        <p className="font-bold text-slate-800">KELOLA DESA — Sistem Operasi Desa Digital Mandiri</p>
        <p className="mt-1">PT Cinta Karya Kita • Transformasi Digital Desa & Kabupaten di Indonesia</p>
      </footer>
      {submittedSuccess && submittedSummary && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 text-center space-y-3">
            <div className="w-14 h-14 rounded-full bg-blue-600 text-white flex items-center justify-center mx-auto text-2xl">✓</div>
            <h2 className="text-lg font-bold text-slate-900">Pengajuan Berhasil Terkirim!</h2>
            <p className="text-sm text-slate-600">Halo {submittedSummary.nama}, pengajuan {submittedSummary.jenis} untuk {submittedSummary.wilayah} status {submittedSummary.status}.</p>
            <div className="flex flex-col gap-2 pt-2">
              <a href={`https://wa.me/${String(cms.whatsapp_number || '').replace(/^0/, '62').replace(/\\D/g, '')}?text=${encodeURIComponent('Halo Admin KELOLA DESA, saya ingin konfirmasi pengajuan demo/kemitraan.')}`} target="_blank" rel="noopener noreferrer" className="px-4 py-2.5 rounded-xl bg-blue-50 text-blue-700 font-semibold text-sm border border-blue-200">Chat Admin via WhatsApp</a>
              <button type="button" onClick={() => { setSubmittedSuccess(false); setSubmittedSummary(null); }} className="px-4 py-2.5 rounded-xl bg-blue-600 text-white font-semibold text-sm">Selesai / Input Pengajuan Baru</button>
            </div>
          </div>
        </div>
      )}
      <nav className="fixed bottom-3 left-3 right-3 z-40 md:hidden grid grid-cols-5 items-center gap-1 px-1.5 py-1.5 bg-white/95 backdrop-blur-md border border-slate-200 shadow-xl rounded-2xl">
        <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="flex flex-col items-center gap-0.5 py-1.5 rounded-xl text-slate-600">
          <Home className="w-5 h-5" />
          <span className="text-[10px] leading-tight truncate">Beranda</span>
        </button>
        <button onClick={() => document.getElementById('modul')?.scrollIntoView({ behavior: 'smooth' })} className="flex flex-col items-center gap-0.5 py-1.5 rounded-xl text-slate-600">
          <LayoutGrid className="w-5 h-5" />
          <span className="text-[10px] leading-tight truncate">Fitur</span>
        </button>
        <button onClick={() => { setFormMode('demo'); document.getElementById('daftar')?.scrollIntoView({ behavior: 'smooth' }); }} className="flex flex-col items-center gap-0.5 py-1.5 bg-blue-600 text-white rounded-xl shadow-sm">
          <Building2 className="w-5 h-5" />
          <span className="text-[10px] leading-tight truncate">Demo</span>
        </button>
        <button onClick={() => document.getElementById('paket')?.scrollIntoView({ behavior: 'smooth' })} className="flex flex-col items-center gap-0.5 py-1.5 rounded-xl text-slate-600">
          <Package className="w-5 h-5" />
          <span className="text-[10px] leading-tight truncate">Paket</span>
        </button>
        <button onClick={() => { setFormMode('mitra'); document.getElementById('daftar')?.scrollIntoView({ behavior: 'smooth' }); }} className="flex flex-col items-center gap-0.5 py-1.5 rounded-xl text-slate-600">
          <Handshake className="w-5 h-5" />
          <span className="text-[10px] leading-tight truncate">Mitra</span>
        </button>
      </nav>
    </div>
  );
}
