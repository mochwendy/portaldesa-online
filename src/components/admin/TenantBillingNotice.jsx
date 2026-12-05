import React, { useState, useEffect } from 'react';
import { FileCheck2, AlertTriangle, CheckCircle2, ExternalLink, Calendar } from 'lucide-react';
import { listSaasLicenses } from '@/lib/saasLicenses';
import { getCurrentAppId } from '@/lib/tenantConfig';
import useWebsiteSettings from '@/hooks/useWebsiteSettings';
import { getValidNamaDesa } from '@/lib/websiteSettings';
import { useAuth } from '@/lib/AuthContext';
import { DEFAULT_SAAS_CMS, getSaasCmsConfig } from '@/lib/saasCmsConfig';

export default function TenantBillingNotice({ alwaysShow = false }) {
  const { settings } = useWebsiteSettings();
  const { user } = useAuth();
  const resolvedAppId = getCurrentAppId();
  const effectiveAppId =
    (resolvedAppId && resolvedAppId !== 'default' ? resolvedAppId : '') ||
    settings?.app_id ||
    user?.app_id ||
    '';
  const namaDesa = (getValidNamaDesa(settings) || '').toLowerCase();

  const [records, setRecords] = useState([]);
  const [waAdmin, setWaAdmin] = useState(DEFAULT_SAAS_CMS.whatsapp_number);

  useEffect(() => {
    listSaasLicenses().then((res) => {
      const all = res.data || [];
      const matched = all.filter((r) => {
        const kode = String(r.kode_wilayah || '').trim();
        const inst = String(r.nama_instansi || '').toLowerCase().trim();
        if (effectiveAppId && kode === String(effectiveAppId).trim()) return true;
        if (namaDesa && inst && (inst.includes(namaDesa) || namaDesa.includes(inst))) return true;
        return false;
      });
      setRecords(matched);
    });
    getSaasCmsConfig().then((c) => {
      if (c?.data?.whatsapp_number) setWaAdmin(c.data.whatsapp_number);
    });
  }, [effectiveAppId, namaDesa]);

  if (!records.length) return null;

  const unpaid = records.find((r) => r.status_bayar !== 'Lunas');
  const active = records.find((r) => r.status_bayar === 'Lunas') || records[0];
  const target = unpaid || active;

  const daysLeft = target?.tgl_jatuh_tempo
    ? Math.ceil((new Date(target.tgl_jatuh_tempo).getTime() - Date.now()) / 86400000)
    : null;

  const isWarning = Boolean(unpaid) || (daysLeft !== null && daysLeft <= 45);
  if (!alwaysShow && !isWarning) return null;

  const isOnPremHost = target.model === 'On-Premise (Hosting PT CKK)';

  const prepItems = unpaid
    ? [
        ...(Array.isArray(unpaid.custom_items) && unpaid.custom_items.length > 0
          ? unpaid.custom_items.map((c) => `${c.nama}${c.harga ? ` (${c.harga})` : ''}`)
          : isOnPremHost
          ? [
              'Perpanjangan Layanan Server Hosting Tahunan',
              'Perpanjangan Nama Domain Resmi Desa (*.desa.id)',
              'Pembaruan Sertifikat Keamanan SSL / HTTPS',
            ]
          : [`Perpanjangan Layanan Tahunan KELOLA DESA Paket ${unpaid.paket}`]),
      ]
    : isOnPremHost
    ? [
        'Lisensi Aplikasi On-Premise: Aktif Permanen (Tidak perlu beli ulang aplikasi)',
        'Persiapan Anggaran Tahun Berikutnya: Perpanjangan Server Hosting, Domain (*.desa.id) & SSL',
      ]
    : [`Paket ${target.paket} (${target.model}) — Seluruh Modul & SSL Aktif`];

  const waText = encodeURIComponent(
    `Halo Tim Keuangan PT Cinta Karya Kita, kami dari ${target.nama_instansi} (${target.kode_wilayah}) ingin konfirmasi status lisensi/tagihan ${target.nomor_invoice || target.nomor_lisensi || ''}.`
  );

  return (
    <div className={`mb-6 rounded-2xl border p-4 sm:p-5 shadow-sm text-xs ${
      isWarning
        ? 'bg-amber-50/90 border-amber-300 text-amber-950'
        : 'bg-white border-slate-200/80 text-slate-800'
    }`}>
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
        <div className="space-y-2 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
              isWarning ? 'bg-amber-600 text-white' : 'bg-blue-50 text-blue-700 border border-blue-200'
            }`}>
              {isWarning ? <AlertTriangle className="w-3.5 h-3.5" /> : <FileCheck2 className="w-3.5 h-3.5" />}
              {unpaid ? `Tagihan Perpanjangan (${unpaid.status_bayar})` : 'Status Lisensi & Layanan Resmi'}
            </span>
            <span className="font-mono font-bold text-slate-700">{target.nomor_lisensi || target.kode_wilayah}</span>
            {target.nomor_invoice && <span className="font-mono text-slate-600">• Invoice: {target.nomor_invoice}</span>}
          </div>

          <div className="font-bold text-sm text-slate-900">
            {target.nama_instansi} — {target.model} (Paket {target.paket})
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" />
              Masa Berlaku: <strong>{target.tgl_mulai}</strong> s/d <strong>{target.tgl_jatuh_tempo}</strong>
            </span>
            {daysLeft !== null && (
              <span className={`font-semibold ${daysLeft <= 45 ? 'text-amber-700' : 'text-blue-600'}`}>
                ({daysLeft >= 0 ? `Sisa ${daysLeft} hari` : `Lewat ${Math.abs(daysLeft)} hari`})
              </span>
            )}
            {target.nilai_kontrak && <span>• Nilai: <strong>{target.nilai_kontrak}</strong></span>}
          </div>

          <div className="pt-1">
            <span className="text-[11px] font-bold text-slate-700 block mb-1">
              {unpaid ? 'Rincian Item yang Perlu Dipersiapkan untuk Perpanjangan:' : 'Keterangan Skema Layanan & Persiapan Tahunan:'}
            </span>
            <ul className="space-y-1">
              {prepItems.map((item) => (
                <li key={item} className="flex items-start gap-1.5 text-[11px]">
                  <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${isWarning ? 'text-amber-700' : 'text-blue-600'}`} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="shrink-0 flex sm:flex-col gap-2 justify-end">
          <a
            href={`https://wa.me{waAdmin}?text=${waText}`}
            target="_blank"
            rel="noopener noreferrer"
            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl font-semibold text-white shadow-sm ${
              isWarning ? 'bg-amber-600 hover:bg-amber-700' : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {unpaid ? 'Konfirmasi Pembayaran' : 'Hubungi Tim Resmi'} <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
