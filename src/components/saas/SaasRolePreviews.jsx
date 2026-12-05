import React from 'react';
import {
  FileText, Users, Wallet, MessageSquare, CheckCircle2,
  QrCode, ShoppingBag, Bell, Globe2, Building2, ShieldCheck, Smartphone, Home, UserCircle
} from 'lucide-react';

export function DesktopBackofficePreview() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-md overflow-hidden text-xs">
      <div className="bg-slate-100 px-3.5 py-2 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
        </div>
        <span className="text-[11px] font-mono text-slate-500 bg-white px-2.5 py-0.5 rounded border border-slate-200">
          backoffice.portaldesa.online/admin
        </span>
        <span className="text-[10px] font-semibold text-blue-600">ADM Desa</span>
      </div>
      <div className="grid grid-cols-12 bg-[#F8FAFC]">
        <div className="col-span-4 bg-white border-r border-slate-200 p-3 space-y-1.5">
          <div className="font-bold text-slate-900 text-[11px] pb-2 border-b border-slate-100">SIMDESTA Backoffice</div>
          {['Dashboard Eksekutif', 'Data Penduduk & KK', 'Layanan Surat (QR)', 'Transparansi APBDes', 'Aspirasi Warga', 'UMKM & BUMDes'].map((m, idx) => (
            <div key={m} className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium ${idx === 0 ? 'bg-blue-600 text-white' : 'text-slate-600'}`}>
              {m}
            </div>
          ))}
        </div>
        <div className="col-span-8 p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-800">Ringkasan Tupoksi Harian</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold">Live Sync</span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-white p-2.5 rounded-xl border border-slate-200/80">
              <span className="text-[10px] text-slate-500 block">Surat Diproses Hari Ini</span>
              <span className="text-sm font-bold text-slate-900">14 Dokumen</span>
            </div>
            <div className="bg-white p-2.5 rounded-xl border border-slate-200/80">
              <span className="text-[10px] text-slate-500 block">Serapan APBDes</span>
              <span className="text-sm font-bold text-blue-600">84.5% Terpublikasi</span>
            </div>
          </div>
          <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 space-y-2">
            <div className="text-[11px] font-semibold text-slate-800 flex items-center justify-between">
              <span>Antrean Verifikasi Surat</span>
              <QrCode className="w-3.5 h-3.5 text-blue-600" />
            </div>
            <div className="flex items-center justify-between text-[11px] bg-slate-50 p-2 rounded-lg">
              <span>SKU-2026/089 • Ahmad Fauzi</span>
              <span className="px-2 py-0.5 rounded bg-blue-600 text-white text-[10px] font-semibold">Setujui & Kirim WA</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function MobilePortalPreview() {
  return (
    <div className="flex justify-center">
      <div className="w-72 rounded-[2rem] border-4 border-slate-800 bg-white shadow-lg overflow-hidden text-xs">
        <div className="bg-blue-600 text-white px-4 pt-3 pb-4">
          <div className="flex items-center justify-between text-[10px] opacity-80 mb-2">
            <span>Portal Warga Digital</span>
            <span className="inline-flex items-center gap-1"><Smartphone className="w-3 h-3" /> Mobile App</span>
          </div>
          <div className="font-bold text-sm">Halo, Warga Desa Digital!</div>
          <p className="text-[11px] text-blue-100 mt-0.5">Urus surat, pantau anggaran & dukung UMKM dari rumah.</p>
        </div>
        <div className="p-3.5 bg-[#F8FAFC] space-y-3">
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'Ajukan Surat', icon: FileText, color: 'text-blue-600 bg-blue-50' },
              { label: 'Aspirasi Foto', icon: MessageSquare, color: 'text-amber-600 bg-amber-50' },
              { label: 'Pasar UMKM', icon: ShoppingBag, color: 'text-emerald-600 bg-emerald-50' },
              { label: 'Info APBDes', icon: Wallet, color: 'text-purple-600 bg-purple-50' },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.label} className="bg-white p-2.5 rounded-xl border border-slate-200/80 flex items-center gap-2">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${item.color}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <span className="font-semibold text-[11px] text-slate-800">{item.label}</span>
                </div>
              );
            })}
          </div>
          <div className="bg-white p-3 rounded-xl border border-slate-200/80 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-blue-600 flex items-center gap-1"><Bell className="w-3 h-3" /> Notifikasi WhatsApp</span>
              <span className="text-[10px] text-slate-400">Baru saja</span>
            </div>
            <p className="text-[11px] text-slate-700 leading-snug">
              Surat Keterangan Usaha Anda telah terbit. Klik tautan QR untuk mengunduh PDF resmi.
            </p>
          </div>
          <div className="bg-white p-2.5 rounded-xl border border-slate-200/80 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-slate-800">Kopi Lokal BUMDes</span>
            <span className="text-blue-600 font-bold">Rp 35.000</span>
          </div>
        </div>
        <div className="bg-white border-t border-slate-200 px-2 pt-2 pb-1.5">
          <div className="grid grid-cols-5 items-center text-center text-[9px] font-medium text-slate-500">
            <div className="flex flex-col items-center gap-0.5 text-blue-600 font-bold">
              <div className="px-2.5 py-0.5 rounded-full bg-blue-50"><Home className="w-3.5 h-3.5" /></div>
              <span>Beranda</span>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <FileText className="w-3.5 h-3.5" />
              <span>Surat</span>
            </div>
            <div className="flex flex-col items-center -mt-4">
              <div className="w-9 h-9 rounded-full bg-blue-600 text-white shadow-md flex items-center justify-center border-2 border-white">
                <MessageSquare className="w-4 h-4" />
              </div>
              <span className="text-blue-600 font-semibold mt-0.5">Aspirasi</span>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>UMKM</span>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <UserCircle className="w-3.5 h-3.5" />
              <span>Akun</span>
            </div>
          </div>
          <div className="w-20 h-1 bg-slate-800/80 rounded-full mx-auto mt-1.5" />
        </div>
      </div>
    </div>
  );
}

export function MitraStrategisPreview() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-md overflow-hidden text-xs">
      <div className="bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between">
        <span className="font-bold flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-blue-400" /> Dashboard Mitra Strategis Wilayah</span>
        <span className="text-[10px] px-2 py-0.5 rounded bg-blue-600 font-semibold">Partner Portal • Co-Branding</span>
      </div>
      <div className="p-4 bg-[#F8FAFC] space-y-3">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-white p-2.5 rounded-xl border border-slate-200/80">
            <span className="text-[10px] text-slate-500 block">Desa Binaan Aktif</span>
            <span className="font-bold text-blue-600">24 Desa</span>
            <span className="text-[10px] text-blue-600 font-medium block">+6 Bulan Ini</span>
          </div>
          <div className="bg-white p-2.5 rounded-xl border border-slate-200/80">
            <span className="text-[10px] text-slate-500 block">Skema Lisensi</span>
            <span className="font-bold text-slate-900">SaaS & On-Premise</span>
            <span className="text-[10px] text-blue-600 font-medium block">Opsi White-Label</span>
          </div>
          <div className="bg-white p-2.5 rounded-xl border border-slate-200/80">
            <span className="text-[10px] text-slate-500 block">Dukungan Mitra</span>
            <span className="font-bold text-slate-900">Dedicated PIC</span>
            <span className="text-[10px] text-blue-600 font-medium block">Kit & Helpdesk 24/7</span>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200/80 divide-y text-[11px]">
          {[
            { nama: 'Kab. Bandung Barat — Desa Tagog Apu', badge: 'Live • 18 Modul' },
            { nama: 'Kab. Bandung Barat — Desa Kertamulya', badge: 'Aktif • 12 Modul' },
            { nama: 'Kab. Cianjur — Klaster 5 Desa Binaan', badge: 'Tahap Onboarding' },
          ].map((row) => (
            <div key={row.nama} className="px-3 py-2 flex items-center justify-between">
              <span className="font-semibold text-slate-800">{row.nama}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold">{row.badge}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function KabupatenControlPreview() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-md overflow-hidden text-xs">
      <div className="bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between">
        <span className="font-bold flex items-center gap-2"><Globe2 className="w-4 h-4 text-blue-400" /> Kendali Multi-Tenant Kabupaten</span>
        <span className="text-[10px] px-2 py-0.5 rounded bg-blue-600 font-semibold">SaaS / On-Premise</span>
      </div>
      <div className="p-4 bg-[#F8FAFC] space-y-3">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-white p-2.5 rounded-xl border border-slate-200/80">
            <span className="text-[10px] text-slate-500 block">Standar Tata Kelola</span>
            <span className="font-bold text-slate-900">Patuh Regulasi</span>
          </div>
          <div className="bg-white p-2.5 rounded-xl border border-slate-200/80">
            <span className="text-[10px] text-slate-500 block">Isolasi Data</span>
            <span className="font-bold text-blue-600">100% Terpisah</span>
          </div>
          <div className="bg-white p-2.5 rounded-xl border border-slate-200/80">
            <span className="text-[10px] text-slate-500 block">Custom Domain</span>
            <span className="font-bold text-slate-900">*.desa.id</span>
          </div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200/80 divide-y text-[11px]">
          {[
            { nama: 'Desa Tagog Apu', paket: 'Premium (18 Modul)', status: 'Aktif' },
            { nama: 'Desa Kertamulya', paket: 'Medium (12 Modul)', status: 'Aktif' },
            { nama: 'Desa Cempakamekar', paket: 'Siap Aktivasi', status: 'Standby' },
          ].map((row) => (
            <div key={row.nama} className="px-3 py-2 flex items-center justify-between">
              <span className="font-semibold text-slate-800">{row.nama}</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-semibold">{row.paket}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
