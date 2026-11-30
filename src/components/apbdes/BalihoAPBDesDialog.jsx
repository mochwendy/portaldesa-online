import React, { useState, useRef, useEffect, useCallback } from 'react';
import { X, Loader2, Image, FileText, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription
} from '@/components/ui/dialog';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { toast } from 'react-hot-toast';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import useWebsiteSettings from '@/hooks/useWebsiteSettings';
import { createSupabaseEntity, toNumber } from '@/api/supabaseAdapter';

const printStyles = `
  @media print {
    @page { size: A4 landscape; margin: 8mm; }
    body * { visibility: hidden; }
    #baliho-print-area, #baliho-print-area * { visibility: visible; }
    #baliho-print-area { 
      position: fixed; 
      left: 0; 
      top: 0; 
      width: 100%; 
      max-width: 100%; 
      box-shadow: none; 
      border: none; 
      padding: 0; 
      margin: 0; 
      background: white;
    }
    body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  }
`;

if (typeof document !== 'undefined') {
  const styleSheet = document.createElement('style');
  styleSheet.textContent = printStyles;
  document.head.appendChild(styleSheet);
}

const formatRupiah = (n) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n || 0);

const formatJt = (n) => `${(n / 1000000).toFixed(1)} Jt`;

export default function BalihoAPBDesDialog({ 
  open, 
  onOpenChange, 
  defaultTahun = new Date().getFullYear() 
}) {
  const { settings } = useWebsiteSettings();
  const [selectedTahun, setSelectedTahun] = useState(defaultTahun);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState(null);
  const [exporting, setExporting] = useState(false);
  const [exportType, setExportType] = useState(null);
  const previewRef = useRef(null);

  const years = [2024, 2025, 2026, 2027];

  const loadData = useCallback(async (tahun) => {
    setLoading(true);
    try {
      const entity = createSupabaseEntity('APBDes');
      const result = await entity.filter({ tahun_anggaran: tahun });
      const records = Array.isArray(result) ? result : result?.items || [];
      setData(records);
    } catch (e) {
      console.error(e);
      toast.error('Gagal memuat data APBDes');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(selectedTahun);
  }, [selectedTahun, loadData]);

  const computeSummary = (records) => {
    const pendapatan = records.filter(r => r.jenis === 'Pendapatan');
    const belanja = records.filter(r => r.jenis === 'Belanja');
    const pembiayaan = records.filter(r => r.jenis === 'Pembiayaan');

    const totalPendapatan = pendapatan.reduce((s, r) => s + toNumber(r.anggaran), 0);
    const totalBelanja = belanja.reduce((s, r) => s + toNumber(r.anggaran), 0);
    const totalRealisasi = belanja.reduce((s, r) => s + toNumber(r.realisasi), 0);
    const persentaseRealisasi = totalBelanja > 0 ? ((totalRealisasi / totalBelanja) * 100).toFixed(1) : 0;

    const pendapatanByBidang = {};
    pendapatan.forEach(r => {
      const bidang = r.bidang || r.kategori || 'Lainnya';
      pendapatanByBidang[bidang] = (pendapatanByBidang[bidang] || 0) + toNumber(r.anggaran);
    });

    const belanjaByBidang = {};
    belanja.forEach(r => {
      const bidang = r.bidang || r.kategori || 'Lainnya';
      if (!belanjaByBidang[bidang]) belanjaByBidang[bidang] = { anggaran: 0, realisasi: 0 };
      belanjaByBidang[bidang].anggaran += toNumber(r.anggaran);
      belanjaByBidang[bidang].realisasi += toNumber(r.realisasi);
    });

    const pembiayaanByBidang = {};
    pembiayaan.forEach(r => {
      const bidang = r.bidang || r.kategori || 'Lainnya';
      pembiayaanByBidang[bidang] = (pembiayaanByBidang[bidang] || 0) + toNumber(r.anggaran);
    });

    const totalPenerimaanPembiayaan = pembiayaan
      .filter(r => (r.bidang || r.kategori || '').includes('Penerimaan'))
      .reduce((s, r) => s + toNumber(r.anggaran), 0);
    const totalPengeluaranPembiayaan = pembiayaan
      .filter(r => (r.bidang || r.kategori || '').includes('Pengeluaran'))
      .reduce((s, r) => s + toNumber(r.anggaran), 0);
    const silpa = totalPenerimaanPembiayaan - totalPengeluaranPembiayaan;

    const surplusDefisit = totalPendapatan + totalPenerimaanPembiayaan - totalBelanja - totalPengeluaranPembiayaan;

    return {
      totalPendapatan,
      totalBelanja,
      totalRealisasi,
      persentaseRealisasi,
      surplusDefisit,
      silpa,
      pendapatanByBidang,
      belanjaByBidang,
      pembiayaanByBidang,
      totalPenerimaanPembiayaan,
      totalPengeluaranPembiayaan,
    };
  };

  const summary = data ? computeSummary(data) : null;

  const namaDesa = settings?.nama_desa || 'Nama Desa';
  const logoUrl = settings?.logo_url || '/favicon-simdesta.png';

  const handleExportPNG = async () => {
    if (!previewRef.current) return;
    setExporting(true);
    setExportType('png');
    try {
      const canvas = await html2canvas(previewRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
      });
      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = `Baliho_APBDes_${namaDesa}_${selectedTahun}.png`;
      link.click();
      toast.success('Baliho APBDes berhasil diunduh sebagai PNG');
    } catch (e) {
      console.error(e);
      toast.error('Gagal mengekspor PNG');
    } finally {
      setExporting(false);
      setExportType(null);
    }
  };

  const handleExportPDF = async () => {
    if (!previewRef.current) return;
    setExporting(true);
    setExportType('pdf');
    try {
      const canvas = await html2canvas(previewRef.current, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: '#ffffff',
      });
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'landscape',
        unit: 'px',
        format: [canvas.width, canvas.height],
      });
      pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
      pdf.save(`Baliho_APBDes_${namaDesa}_${selectedTahun}.pdf`);
      toast.success('Baliho APBDes berhasil disimpan sebagai PDF Landscape');
    } catch (e) {
      console.error(e);
      toast.error('Gagal mengekspor PDF');
    } finally {
      setExporting(false);
      setExportType(null);
    }
  };

  const renderSummaryCards = () => {
    if (!summary) return null;

    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        <Card className="border-emerald-200 bg-emerald-50/50 min-w-0 overflow-hidden">
          <CardContent className="p-3">
            <p className="text-xs font-medium text-emerald-700 uppercase tracking-wider">PENDAPATAN</p>
            <p className="text-sm lg:text-base font-bold text-emerald-900 mt-1 tabular-nums break-words">{formatRupiah(summary.totalPendapatan)}</p>
          </CardContent>
        </Card>
        <Card className="border-amber-200 bg-amber-50/50 min-w-0 overflow-hidden">
          <CardContent className="p-3">
            <p className="text-xs font-medium text-amber-700 uppercase tracking-wider">BELANJA</p>
            <p className="text-sm lg:text-base font-bold text-amber-900 mt-1 tabular-nums break-words">{formatRupiah(summary.totalBelanja)}</p>
          </CardContent>
        </Card>
        <Card className="border-blue-200 bg-blue-50/50 min-w-0 overflow-hidden">
          <CardContent className="p-3">
            <p className="text-xs font-medium text-blue-700 uppercase tracking-wider">SURPLUS/DEFISIT</p>
            <p className={`text-sm lg:text-base font-bold mt-1 tabular-nums break-words ${summary.surplusDefisit >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
              {summary.surplusDefisit >= 0 ? '+' : ''}{formatRupiah(summary.surplusDefisit)}
            </p>
          </CardContent>
        </Card>
        <Card className="border-purple-200 bg-purple-50/50 min-w-0 overflow-hidden">
          <CardContent className="p-3">
            <p className="text-xs font-medium text-purple-700 uppercase tracking-wider">SiLPA</p>
            <p className="text-sm lg:text-base font-bold text-purple-900 mt-1 tabular-nums break-words">{formatRupiah(summary.silpa)}</p>
          </CardContent>
        </Card>
      </div>
    );
  };

  const renderPendapatanSection = () => {
    if (!summary) return null;

    return (
      <div className="mb-4 print:mb-2 break-inside-avoid">
        <h4 className="font-bold text-emerald-800 mb-2 flex items-center gap-2 print:text-xs print:mb-1">
          <span className="w-3 h-3 rounded-full bg-emerald-500 print:w-2 print:h-2" />
          PENDAPATAN PER BIDANG
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 print:gap-1">
          {Object.entries(summary.pendapatanByBidang).map(([bidang, nilai]) => (
            <div key={bidang} className="flex justify-between items-center bg-emerald-50/50 p-2 rounded border border-emerald-100 print:p-1 print:border-emerald-200">
              <span className="text-sm font-medium text-emerald-900 truncate pr-2 print:text-xs leading-relaxed py-0.5">{bidang}</span>
              <span className="text-sm font-bold text-emerald-700 whitespace-nowrap print:text-xs leading-relaxed py-0.5">{formatRupiah(nilai)}</span>
            </div>
          ))}
          {Object.keys(summary.pendapatanByBidang).length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4 col-span-2 print:py-2 print:text-xs leading-relaxed py-0.5">Tidak ada data pendapatan</p>
          )}
        </div>
        <div className="flex justify-between items-center mt-2 pt-2 border-t border-emerald-200 print:mt-1 print:pt-1">
          <span className="text-sm font-semibold text-emerald-900 print:text-xs leading-relaxed py-0.5">TOTAL</span>
          <span className="text-lg font-bold text-emerald-700 print:text-sm leading-relaxed py-0.5">{formatRupiah(summary.totalPendapatan)}</span>
        </div>
      </div>
    );
  };

  const renderBelanjaSection = () => {
    if (!summary) return null;

    return (
      <div className="mb-4 print:mb-2 break-inside-avoid">
        <h4 className="font-bold text-amber-800 mb-2 flex items-center gap-2 print:text-xs print:mb-1">
          <span className="w-3 h-3 rounded-full bg-amber-500 print:w-2 print:h-2" />
          BELANJA PER BIDANG
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 print:gap-1">
          {Object.entries(summary.belanjaByBidang).map(([bidang, v]) => (
            <div key={bidang} className="bg-amber-50/50 p-2 rounded border border-amber-100 print:p-1 print:border-amber-200 break-inside-avoid">
              <p className="text-sm font-medium text-amber-900 truncate print:text-xs leading-relaxed py-0.5">{bidang}</p>
              <div className="flex flex-wrap justify-between gap-1 text-xs mt-1 print:mt-0.5">
                <span className="text-amber-700 whitespace-nowrap leading-relaxed py-0.5">Anggaran: {formatRupiah(v.anggaran)}</span>
                <span className="text-amber-700 whitespace-nowrap leading-relaxed py-0.5">Realisasi: {formatRupiah(v.realisasi)}</span>
              </div>
              <Progress value={v.anggaran > 0 ? (v.realisasi / v.anggaran) * 100 : 0} className="mt-1 h-1.5 print:mt-0.5 print:h-1" />
            </div>
          ))}
          {Object.keys(summary.belanjaByBidang).length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4 col-span-2 print:py-2 print:text-xs leading-relaxed py-0.5">Tidak ada data belanja</p>
          )}
        </div>
        <div className="flex justify-between items-center mt-2 pt-2 border-t border-amber-200 print:mt-1 print:pt-1">
          <span className="text-sm font-semibold text-amber-900 print:text-xs leading-relaxed py-0.5">TOTAL ANGGARAN</span>
          <span className="text-lg font-bold text-amber-700 print:text-sm leading-relaxed py-0.5">{formatRupiah(summary.totalBelanja)}</span>
        </div>
        <div className="flex justify-between items-center text-sm text-amber-700 print:text-xs leading-relaxed py-0.5">
          <span>Realisasi: {formatRupiah(summary.totalRealisasi)} ({summary.persentaseRealisasi}%)</span>
        </div>
      </div>
    );
  };

  const renderPembiayaanSection = () => {
    if (!summary) return null;

    return (
      <div className="mb-4 print:mb-2 break-inside-avoid">
        <h4 className="font-bold text-purple-800 mb-2 flex items-center gap-2 print:text-xs print:mb-1">
          <span className="w-3 h-3 rounded-full bg-purple-500 print:w-2 print:h-2" />
          PEMBIAYAAN & SiLPA
        </h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 print:gap-1">
          {Object.entries(summary.pembiayaanByBidang).map(([bidang, nilai]) => (
            <div key={bidang} className="flex justify-between items-center bg-purple-50/50 p-2 rounded border border-purple-100 print:p-1 print:border-purple-200">
              <span className="text-sm font-medium text-purple-900 truncate pr-2 print:text-xs leading-relaxed py-0.5">{bidang}</span>
              <span className="text-sm font-bold text-purple-700 whitespace-nowrap print:text-xs leading-relaxed py-0.5">{formatRupiah(nilai)}</span>
            </div>
          ))}
          {Object.keys(summary.pembiayaanByBidang).length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4 col-span-2 print:py-2 print:text-xs leading-relaxed py-0.5">Tidak ada data pembiayaan</p>
          )}
        </div>
        <div className="space-y-1 mt-2 pt-2 border-t border-purple-200 text-sm print:mt-1 print:pt-1 print:text-xs leading-relaxed py-0.5">
          <div className="flex justify-between text-purple-700">
            <span>Penerimaan Pembiayaan</span>
            <span className="font-bold whitespace-nowrap leading-relaxed py-0.5">{formatRupiah(summary.totalPenerimaanPembiayaan)}</span>
          </div>
          <div className="flex justify-between text-purple-700">
            <span>Pengeluaran Pembiayaan</span>
            <span className="font-bold whitespace-nowrap leading-relaxed py-0.5">{formatRupiah(summary.totalPengeluaranPembiayaan)}</span>
          </div>
          <div className="flex justify-between text-purple-900 font-bold pt-1 border-t border-purple-300">
            <span>SiLPA</span>
            <span className="whitespace-nowrap leading-relaxed py-0.5">{formatRupiah(summary.silpa)}</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl w-[95vw] max-h-[92vh] overflow-y-auto p-6 dialog-content-print">
        <DialogHeader className="border-b border-border flex flex-wrap items-center justify-between gap-3 pr-8 no-print">
          <div className="flex items-center gap-4 flex-wrap">
            <div>
              <DialogTitle className="text-lg">Baliho APBDes - Pratinjau Poster Infografis</DialogTitle>
              <DialogDescription>
                Tahun Anggaran: {selectedTahun} • Desa: {namaDesa}
              </DialogDescription>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={selectedTahun}
                onChange={(e) => setSelectedTahun(Number(e.target.value))}
                className="border border-border rounded-lg px-3 py-1.5 text-sm bg-background"
                disabled={loading}
              >
                {years.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          </div>
          <div className="flex items-center gap-2 no-print">
            <Button 
              variant="outline" 
              onClick={handleExportPNG} 
              disabled={exporting || loading || !data}
              className={exportType === 'png' ? 'ring-2 ring-primary' : ''}
            >
              {exportType === 'png' ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Mengekspor...
                </>
              ) : (
                <>
                  <Image className="w-4 h-4 mr-2" /> Unduh PNG
                </>
              )}
            </Button>
            <Button 
              variant="outline" 
              onClick={handleExportPDF} 
              disabled={exporting || loading || !data}
              className={exportType === 'pdf' ? 'ring-2 ring-primary' : ''}
            >
              {exportType === 'pdf' ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Mengekspor...
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4 mr-2" /> Simpan PDF Landscape
                </>
              )}
            </Button>
            <Button variant="outline" onClick={() => window.print()} disabled={exporting || loading || !data}>
              <Printer className="w-4 h-4 mr-2" /> Cetak
            </Button>
          </div>
        </DialogHeader>

        <div id="baliho-print-area" ref={previewRef} className="bg-white p-6 md:p-8 print:p-3 print:text-xs print:space-y-2" style={{ backgroundColor: '#ffffff' }}>
            <div className="max-w-3xl mx-auto break-inside-avoid">
              <div className="text-center mb-6 print:mb-3">
                {logoUrl && (
                  <img 
                    src={logoUrl} 
                    alt="Logo Desa" 
                    className="w-20 h-20 mx-auto mb-3 rounded-full object-cover border-4 border-primary print:w-16 print:h-16 print:mb-2"
                    style={{ width: '80px', height: '80px' }}
                  />
                )}
                <h1 className="text-2xl md:text-3xl font-bold text-slate-900 print:text-xl">{settings?.nama_desa || namaDesa}</h1>
                <p className="text-sm text-slate-500 mt-1 print:text-xs">APBDes Tahun Anggaran {selectedTahun}</p>
                <div className="w-24 h-1 bg-gradient-to-r from-primary to-accent mx-auto mt-3 rounded print:w-20 print:mt-2" />
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4 print:grid-cols-4 print:gap-2 print:mb-2">
                <Card className="border-emerald-200 bg-emerald-50/50 min-w-0 overflow-hidden print:border print:border-emerald-300">
                  <CardContent className="p-3 print:p-2">
                    <p className="text-xs font-medium text-emerald-700 uppercase tracking-wider print:text-[10px]">PENDAPATAN</p>
                    <p className="text-sm lg:text-base font-bold text-emerald-900 mt-1 tabular-nums whitespace-nowrap print:text-sm">{formatRupiah(summary?.totalPendapatan || 0)}</p>
                  </CardContent>
                </Card>
                <Card className="border-amber-200 bg-amber-50/50 min-w-0 overflow-hidden print:border print:border-amber-300">
                  <CardContent className="p-3 print:p-2">
                    <p className="text-xs font-medium text-amber-700 uppercase tracking-wider print:text-[10px]">BELANJA</p>
                    <p className="text-sm lg:text-base font-bold text-amber-900 mt-1 tabular-nums whitespace-nowrap print:text-sm">{formatRupiah(summary?.totalBelanja || 0)}</p>
                  </CardContent>
                </Card>
                <Card className="border-blue-200 bg-blue-50/50 min-w-0 overflow-hidden print:border print:border-blue-300">
                  <CardContent className="p-3 print:p-2">
                    <p className="text-xs font-medium text-blue-700 uppercase tracking-wider print:text-[10px]">SURPLUS/DEFISIT</p>
                    <p className={`text-sm lg:text-base font-bold mt-1 tabular-nums whitespace-nowrap ${summary && summary.surplusDefisit >= 0 ? 'text-emerald-700' : 'text-red-700'} print:text-sm`}>
                      {summary && summary.surplusDefisit >= 0 ? '+' : ''}{formatRupiah(summary?.surplusDefisit || 0)}
                    </p>
                  </CardContent>
                </Card>
                <Card className="border-purple-200 bg-purple-50/50 min-w-0 overflow-hidden print:border print:border-purple-300">
                  <CardContent className="p-3 print:p-2">
                    <p className="text-xs font-medium text-purple-700 uppercase tracking-wider print:text-[10px]">SiLPA</p>
                    <p className="text-sm lg:text-base font-bold text-purple-900 mt-1 tabular-nums whitespace-nowrap print:text-sm">{formatRupiah(summary?.silpa || 0)}</p>
                  </CardContent>
                </Card>
              </div>

              <Card className="border-slate-200 shadow-sm print:border print:border-slate-300 print:shadow-none break-inside-avoid">
                <CardContent className="p-4 space-y-4 print:p-2 print:space-y-2 leading-relaxed">
                  {renderPendapatanSection()}
                  {renderBelanjaSection()}
                  {renderPembiayaanSection()}
                </CardContent>
              </Card>

              <div className="mt-4 text-center text-xs text-slate-400 print:mt-2 print:text-[10px]">
                <p>Sumber: Sistem Informasi Desa (SIMDESTA)</p>
                <p>Dicetak pada: {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              </div>
            </div>
          </div>

        <DialogFooter className="gap-2 border-t border-border no-print">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={exporting}>
            <X className="w-4 h-4 mr-2" /> Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}