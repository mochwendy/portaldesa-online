import React, { useState, useMemo, useEffect } from 'react';
import { Calendar, Download, Printer } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

const BULAN_OPTIONS = [
  { value: 1, label: 'Januari' },
  { value: 2, label: 'Februari' },
  { value: 3, label: 'Maret' },
  { value: 4, label: 'April' },
  { value: 5, label: 'Mei' },
  { value: 6, label: 'Juni' },
  { value: 7, label: 'Juli' },
  { value: 8, label: 'Agustus' },
  { value: 9, label: 'September' },
  { value: 10, label: 'Oktober' },
  { value: 11, label: 'November' },
  { value: 12, label: 'Desember' },
];

const TAHUN_OPTIONS = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - i);

export default function LaporanMutasiBulananDialog({ open, onOpenChange, settings, rows }) {
  const [selectedBulan, setSelectedBulan] = useState(new Date().getMonth() + 1);
  const [selectedTahun, setSelectedTahun] = useState(new Date().getFullYear());
  const [exporting, setExporting] = useState(false);
  const [pdfOpen, setPdfOpen] = useState(false);
  const loading = false;

  // Filter data berdasarkan bulan dan tahun terpilih
  const filteredRows = useMemo(() => {
    return rows.filter(row => {
      const tglMutasi = new Date(row.tanggal_mutasi || row.tanggal_lahir);
      if (isNaN(tglMutasi.getTime())) return false;
      
      return tglMutasi.getMonth() + 1 === selectedBulan && tglMutasi.getFullYear() === selectedTahun;
    });
  }, [rows, selectedBulan, selectedTahun]);

  // Hitung rekapitulasi mutasi per dusun/rw
  const rekapitulasi = useMemo(() => {
    const grouped = {};

    filteredRows.forEach(row => {
      const wilayah = row.dusun || row.rw || 'Tidak Diketahui';
      if (!grouped[wilayah]) {
        grouped[wilayah] = {
          awal: { L: 0, P: 0, Total: 0 },
          lahir: { L: 0, P: 0, Total: 0 },
          datang: { L: 0, P: 0, Total: 0 },
          meninggal: { L: 0, P: 0, Total: 0 },
          pindah: { L: 0, P: 0, Total: 0 },
          akhir: { L: 0, P: 0, Total: 0 }
        };
      }

      // Inisialisasi pendugan awal bulan (karena data tidak memiliki status awal, 
      // kita asumsikan data terfilter = mutasi bulan ini, dan akhir = awal + mutasi)
      const kelamin = row.jenis_kelamin === 'Laki-laki' ? 'L' : 'P';
      
      // Hitung berdasarkan status_mutasi
      const status = row.status_mutasi || row.status_kependudukan;
      
      switch (status) {
        case 'Lahir':
          grouped[wilayah].lahir[kelamin] += 1;
          grouped[wilayah].lahir.Total += 1;
          break;
        case 'Datang':
          grouped[wilayah].datang[kelamin] += 1;
          grouped[wilayah].datang.Total += 1;
          break;
        case 'Meninggal':
          grouped[wilayah].meninggal[kelamin] += 1;
          grouped[wilayah].meninggal.Total += 1;
          break;
        case 'Pindah':
          grouped[wilayah].pindah[kelamin] += 1;
          grouped[wilayah].pindah.Total += 1;
          break;
        case 'Tetap':
          grouped[wilayah].akhir[kelamin] += 1;
          grouped[wilayah].akhir.Total += 1;
          break;
        default:
          // Default: dianggap sebagai penduduk awal/tetap
          grouped[wilayah].akhir[kelamin] += 1;
          grouped[wilayah].akhir.Total += 1;
          break;
      }
    });

    // Hitung pendugan awal bulan (akhirstand - mutasi bulan ini)
    Object.keys(grouped).forEach(wilayah => {
      const data = grouped[wilayah];
      
      // Awal = Akhir - (Lahir + Datang) + (Meninggal + Pindah)
      data.awal.L = data.akhir.L - (data.lahir.L + data.datang.L) + (data.meninggal.L + data.pindah.L);
      data.awal.P = data.akhir.P - (data.lahir.P + data.datang.P) + (data.meninggal.P + data.pindah.P);
      data.awal.Total = data.awal.L + data.awal.P;

      // Pastikan tidak negatif
      if (data.awal.L < 0) data.awal.L = 0;
      if (data.awal.P < 0) data.awal.P = 0;
      if (data.awal.Total < 0) data.awal.Total = 0;
    });

    // Hitung total desa
    const totalDesa = {
      awal: { L: 0, P: 0, Total: 0 },
      lahir: { L: 0, P: 0, Total: 0 },
      datang: { L: 0, P: 0, Total: 0 },
      meninggal: { L: 0, P: 0, Total: 0 },
      pindah: { L: 0, P: 0, Total: 0 },
      akhir: { L: 0, P: 0, Total: 0 }
    };

    Object.values(grouped).forEach(data => {
      Object.keys(totalDesa).forEach(key => {
        Object.keys(data[key]).forEach(jenis => {
          totalDesa[key][jenis] += data[key][jenis];
        });
      });
    });

    return { grouped, totalDesa };
  }, [filteredRows]);

  // Detail mutasi untuk tabel rincian
  const mutasiDetail = useMemo(() => {
    return filteredRows.map(row => ({
      nama: row.nama_lengkap,
      nik: row.nik,
      no_kk: row.no_kk,
      jenis_kelamin: row.jenis_kelamin,
      status_mutasi: row.status_mutasi || row.status_kependudukan,
      tanggal_mutasi: row.tanggal_mutasi || row.tanggal_lahir,
      dusun: row.dusun || '-',
      rw: row.rw || '-',
      alamat: row.alamat || '-'
    }));
  }, [filteredRows]);

  // Handle Excel export
  const exportExcel = async () => {
    setExporting(true);
    try {
      const wb = XLSX.utils.book_new();

      // Sheet Rekapitulasi
      const rekapData = Object.entries(rekapitulasi.grouped).map(([wilayah, data]) => ({
        'Wilayah': wilayah,
        'Awal L': data.awal.L,
        'Awal P': data.awal.P,
        'Awal Total': data.awal.Total,
        'Lahir L': data.lahir.L,
        'Lahir P': data.lahir.P,
        'Lahir Total': data.lahir.Total,
        'Datang L': data.datang.L,
        'Datang P': data.datang.P,
        'Datang Total': data.datang.Total,
        'Meninggal L': data.meninggal.L,
        'Meninggal P': data.meninggal.P,
        'Meninggal Total': data.meninggal.Total,
        'Pindah L': data.pindah.L,
        'Pindah P': data.pindah.P,
        'Pindah Total': data.pindah.Total,
        'Akhir L': data.akhir.L,
        'Akhir P': data.akhir.P,
        'Akhir Total': data.akhir.Total,
      }));

      // Tambah total desa
      rekapData.push({
        'Wilayah': 'JUMLAH TOTAL DESA',
        'Awal L': rekapitulasi.totalDesa.awal.L,
        'Awal P': rekapitulasi.totalDesa.awal.P,
        'Awal Total': rekapitulasi.totalDesa.awal.Total,
        'Lahir L': rekapitulasi.totalDesa.lahir.L,
        'Lahir P': rekapitulasi.totalDesa.lahir.P,
        'Lahir Total': rekapitulasi.totalDesa.lahir.Total,
        'Datang L': rekapitulasi.totalDesa.datang.L,
        'Datang P': rekapitulasi.totalDesa.datang.P,
        'Datang Total': rekapitulasi.totalDesa.datang.Total,
        'Meninggal L': rekapitulasi.totalDesa.meninggal.L,
        'Meninggal P': rekapitulasi.totalDesa.meninggal.P,
        'Meninggal Total': rekapitulasi.totalDesa.meninggal.Total,
        'Pindah L': rekapitulasi.totalDesa.pindah.L,
        'Pindah P': rekapitulasi.totalDesa.pindah.P,
        'Pindah Total': rekapitulasi.totalDesa.pindah.Total,
        'Akhir L': rekapitulasi.totalDesa.akhir.L,
        'Akhir P': rekapitulasi.totalDesa.akhir.P,
        'Akhir Total': rekapitulasi.totalDesa.akhir.Total,
      });

      const rekapWs = XLSX.utils.json_to_sheet(rekapData);
      XLSX.utils.book_append_sheet(wb, rekapWs, 'Rekapitulasi');

      // Sheet Detail Mutasi
      const detailData = mutasiDetail.map(row => ({
        'Nama': row.nama,
        'NIK': row.nik,
        'No. KK': row.no_kk,
        'Jenis Kelamin': row.jenis_kelamin,
        'Status Mutasi': row.status_mutasi,
        'Tanggal Mutasi': row.tanggal_mutasi,
        'Dusun': row.dusun,
        'RW': row.rw,
        'Alamat': row.alamat
      }));

      const detailWs = XLSX.utils.json_to_sheet(detailData);
      XLSX.utils.book_append_sheet(wb, detailWs, 'Detail Mutasi');

      const stamp = new Date().toISOString().slice(0, 10);
      XLSX.writeFile(wb, `LAPORAN_MUTASI_${selectedBulan}_${selectedTahun}_${stamp}.xlsx`);
    } catch (e) {
      console.error('Export Excel error:', e);
      alert('Gagal mengekspor Excel: ' + e.message);
    } finally {
      setExporting(false);
    }
  };

  // Handle PDF export
  const exportPdf = async () => {
    setPdfOpen(true);
    // PDF generation will be handled in dialog
  };

  // Generate PDF content
  const generatePdf = () => {
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 15;
    let y = margin;

    // Header kop surat
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text(getValidNamaDesa(settings), pageWidth / 2, y, { align: 'center' });
    y += 8;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`${settings?.kecamatan || 'Kecamatan'} - ${settings?.kabupaten || 'Kabupaten'}`, pageWidth / 2, y, { align: 'center' });
    y += 6;

    doc.text('LAPORAN MUTASI PENDUDUK BULANAN', pageWidth / 2, y, { align: 'center' });
    y += 6;

    doc.text(`Bulan ${getNamaBulan(selectedBulan)} Tahun ${selectedTahun}`, pageWidth / 2, y, { align: 'center' });
    y += 12;

    // Tabel Rekapitulasi
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('REKAPITULASI MUTASI PER WILAYAH', margin, y);
    y += 8;

    const tableHeaders = ['Wilayah', 'Awal L', 'Awal P', 'Awal T', 'Lahir L', 'Lahir P', 'Lahir T', 'Datang L', 'Datang P', 'Datang T', 'Meninggal L', 'Meninggal P', 'Meninggal T', 'Pindah L', 'Pindah P', 'Pindah T', 'Akhir L', 'Akhir P', 'Akhir T'];
    const tableData = Object.entries(rekapitulasi.grouped).map(([wilayah, data]) => [
      wilayah,
      data.awal.L, data.awal.P, data.awal.Total,
      data.lahir.L, data.lahir.P, data.lahir.Total,
      data.datang.L, data.datang.P, data.datang.Total,
      data.meninggal.L, data.meninggal.P, data.meninggal.Total,
      data.pindah.L, data.pindah.P, data.pindah.Total,
      data.akhir.L, data.akhir.P, data.akhir.Total
    ]);

    // Tambah total
    tableData.push([
      'JUMLAH TOTAL DESA',
      rekapitulasi.totalDesa.awal.L, rekapitulasi.totalDesa.awal.P, rekapitulasi.totalDesa.awal.Total,
      rekapitulasi.totalDesa.lahir.L, rekapitulasi.totalDesa.lahir.P, rekapitulasi.totalDesa.lahir.Total,
      rekapitulasi.totalDesa.datang.L, rekapitulasi.totalDesa.datang.P, rekapitulasi.totalDesa.datang.Total,
      rekapitulasi.totalDesa.meninggal.L, rekapitulasi.totalDesa.meninggal.P, rekapitulasi.totalDesa.meninggal.Total,
      rekapitulasi.totalDesa.pindah.L, rekapitulasi.totalDesa.pindah.P, rekapitulasi.totalDesa.pindah.Total,
      rekapitulasi.totalDesa.akhir.L, rekapitulasi.totalDesa.akhir.P, rekapitulasi.totalDesa.akhir.Total
    ]);

    doc.autoTable({
      startY: y,
      head: [tableHeaders],
      body: tableData,
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2 },
      headStyles: { fillColor: [41, 128, 185], textColor: 255, fontStyle: 'bold' },
      bodyStyles: { valign: 'middle' },
      margin: { left: margin, right: margin }
    });

    y = doc.lastAutoTable.finalY + 10;

    // Tabel Detail Mutasi
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('DETAIL MUTASI PENDUDUK', margin, y);
    y += 8;

    const detailHeaders = ['Nama', 'NIK', 'No. KK', 'Jenis Kelamin', 'Status Mutasi', 'Tanggal Mutasi', 'Dusun', 'RW', 'Alamat'];
    const detailBody = mutasiDetail.map(row => [
      row.nama, row.nik, row.no_kk, row.jenis_kelamin, row.status_mutasi, row.tanggal_mutasi, row.dusun, row.rw, row.alamat
    ]);

    doc.autoTable({
      startY: y,
      head: [detailHeaders],
      body: detailBody,
      theme: 'grid',
      styles: { fontSize: 7, cellPadding: 2 },
      headStyles: { fillColor: [41, 128, 185], textColor: 255, fontStyle: 'bold' },
      bodyStyles: { valign: 'middle' },
      margin: { left: margin, right: margin }
    });

    // Footer
    const footerY = pageHeight - margin - 20;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Dicetak pada: ${new Date().toLocaleDateString('id-ID')} pukul ${new Date().toLocaleTimeString('id-ID')}`, margin, footerY);
    doc.text('Kepala Desa', pageWidth - margin - 40, footerY, { align: 'right' });
    doc.text(getValidNamaDesa(settings), pageWidth - margin - 40, footerY + 25, { align: 'right' });

    doc.save(`LAPORAN_MUTASI_${selectedBulan}_${selectedTahun}.pdf`);
    setPdfOpen(false);
  };

  useEffect(() => {
    if (pdfOpen) {
      generatePdf();
    }
  }, [pdfOpen]);

  const getValidNamaDesa = (settings) => {
    const nama = settings?.nama_desa;
    if (!nama || nama.trim() === '' || nama.toLowerCase() === 'default') {
      return 'SIMDESTA';
    }
    return nama;
  };

  const getNamaBulan = (bulan) => {
    return BULAN_OPTIONS.find(b => b.value === bulan)?.label || '';
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="w-[900px] max-w-full">
          <DialogHeader>
            <DialogTitle>Laporan Mutasi Penduduk Bulanan</DialogTitle>
            <DialogDescription>
              Rekapitulasi mutasi penduduk berdasarkan Dusun/RW untuk periode {getNamaBulan(selectedBulan)} {selectedTahun}
            </DialogDescription>
          </DialogHeader>

          <div className="p-6 space-y-6">
            {/* Filter */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">Bulan</label>
                <select
                  value={selectedBulan}
                  onChange={(e) => setSelectedBulan(Number(e.target.value))}
                  className="w-full border border-input bg-background rounded-md px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {BULAN_OPTIONS.map(b => (
                    <option key={b.value} value={b.value}>{b.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-1 block">Tahun</label>
                <select
                  value={selectedTahun}
                  onChange={(e) => setSelectedTahun(Number(e.target.value))}
                  className="w-full border border-input bg-background rounded-md px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {TAHUN_OPTIONS.map(t => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-end">
                <Button variant="outline" onClick={exportExcel} disabled={loading || exporting}>
                  {exporting ? <Download className="w-4 h-4 mr-1 animate-spin" /> : <Download className="w-4 h-4 mr-1" />} Ekspor Excel
                </Button>
                <Button variant="outline" onClick={exportPdf} disabled={loading || exporting}>
                  {pdfOpen ? <Calendar className="w-4 h-4 mr-1 animate-spin" /> : <Printer className="w-4 h-4 mr-1" />} Cetak PDF
                </Button>
              </div>
            </div>

            {/* Rekapitulasi Table */}
            <div className="bg-card rounded-xl border border-border p-4">
              <h3 className="font-bold text-lg mb-4">Rekapitulasi Mutasi Per Wilayah</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-muted-foreground">
                    <tr>
                      <th className="text-left px-4 py-3 font-semibold">Wilayah</th>
                      <th className="text-left px-4 py-3 font-semibold">Awal</th>
                      <th className="text-left px-4 py-3 font-semibold">Lahir</th>
                      <th className="text-left px-4 py-3 font-semibold">Datang</th>
                      <th className="text-left px-4 py-3 font-semibold">Meninggal</th>
                      <th className="text-left px-4 py-3 font-semibold">Pindah</th>
                      <th className="text-left px-4 py-3 font-semibold">Akhir</th>
                    </tr>
                    <tr className="bg-muted/30">
                      <th className="text-left px-4 py-2 font-medium text-xs">L / P / Total</th>
                      <th className="text-left px-4 py-2 font-medium text-xs">L / P / Total</th>
                      <th className="text-left px-4 py-2 font-medium text-xs">L / P / Total</th>
                      <th className="text-left px-4 py-2 font-medium text-xs">L / P / Total</th>
                      <th className="text-left px-4 py-2 font-medium text-xs">L / P / Total</th>
                      <th className="text-left px-4 py-2 font-medium text-xs">L / P / Total</th>
                      <th className="text-left px-4 py-2 font-medium text-xs">L / P / Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(rekapitulasi.grouped).map(([wilayah, data]) => (
                      <tr key={wilayah} className="border-t border-border hover:bg-muted/30">
                        <td className="px-4 py-3 font-medium">{wilayah}</td>
                        <td className="px-4 py-3">
                          {data.awal.L} / {data.awal.P} / {data.awal.Total}
                        </td>
                        <td className="px-4 py-3">
                          {data.lahir.L} / {data.lahir.P} / {data.lahir.Total}
                        </td>
                        <td className="px-4 py-3">
                          {data.datang.L} / {data.datang.P} / {data.datang.Total}
                        </td>
                        <td className="px-4 py-3">
                          {data.meninggal.L} / {data.meninggal.P} / {data.meninggal.Total}
                        </td>
                        <td className="px-4 py-3">
                          {data.pindah.L} / {data.pindah.P} / {data.pindah.Total}
                        </td>
                        <td className="px-4 py-3 font-semibold">
                          {data.akhir.L} / {data.akhir.P} / {data.akhir.Total}
                        </td>
                      </tr>
                    ))}
                    <tr className="border-t border-border border-t-2 font-bold bg-muted/50">
                      <td className="px-4 py-3">JUMLAH TOTAL DESA</td>
                      <td className="px-4 py-3">
                        {rekapitulasi.totalDesa.awal.L} / {rekapitulasi.totalDesa.awal.P} / {rekapitulasi.totalDesa.awal.Total}
                      </td>
                      <td className="px-4 py-3">
                        {rekapitulasi.totalDesa.lahir.L} / {rekapitulasi.totalDesa.lahir.P} / {rekapitulasi.totalDesa.lahir.Total}
                      </td>
                      <td className="px-4 py-3">
                        {rekapitulasi.totalDesa.datang.L} / {rekapitulasi.totalDesa.datang.P} / {rekapitulasi.totalDesa.datang.Total}
                      </td>
                      <td className="px-4 py-3">
                        {rekapitulasi.totalDesa.meninggal.L} / {rekapitulasi.totalDesa.meninggal.P} / {rekapitulasi.totalDesa.meninggal.Total}
                      </td>
                      <td className="px-4 py-3">
                        {rekapitulasi.totalDesa.pindah.L} / {rekapitulasi.totalDesa.pindah.P} / {rekapitulasi.totalDesa.pindah.Total}
                      </td>
                      <td className="px-4 py-3 font-semibold">
                        {rekapitulasi.totalDesa.akhir.L} / {rekapitulasi.totalDesa.akhir.P} / {rekapitulasi.totalDesa.akhir.Total}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Detail Mutasi Table */}
            <div className="bg-card rounded-xl border border-border p-4">
              <h3 className="font-bold text-lg mb-4">Detail Warga yang Mengalami Mutasi</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50 text-muted-foreground">
                    <tr>
                      <th className="text-left px-4 py-3 font-semibold">Nama</th>
                      <th className="text-left px-4 py-3 font-semibold">NIK</th>
                      <th className="text-left px-4 py-3 font-semibold">No. KK</th>
                      <th className="text-left px-4 py-3 font-semibold">Jenis Kelamin</th>
                      <th className="text-left px-4 py-3 font-semibold">Status Mutasi</th>
                      <th className="text-left px-4 py-3 font-semibold">Tanggal Mutasi</th>
                      <th className="text-left px-4 py-3 font-semibold">Dusun</th>
                      <th className="text-left px-4 py-3 font-semibold">RW</th>
                      <th className="text-left px-4 py-3 font-semibold">Alamat</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mutasiDetail.length > 0 ? (
                      mutasiDetail.map(row => (
                        <tr key={row.nik} className="border-t border-border hover:bg-muted/30">
                          <td className="px-4 py-3">{row.nama}</td>
                          <td className="px-4 py-3 font-mono">{row.nik}</td>
                          <td className="px-4 py-3 font-mono">{row.no_kk}</td>
                          <td className="px-4 py-3">{row.jenis_kelamin}</td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                              row.status_mutasi === 'Lahir' ? 'bg-green-100 text-green-800' :
                              row.status_mutasi === 'Datang' ? 'bg-blue-100 text-blue-800' :
                              row.status_mutasi === 'Meninggal' ? 'bg-red-100 text-red-800' :
                              row.status_mutasi === 'Pindah' ? 'bg-yellow-100 text-yellow-800' :
                              'bg-muted text-muted-foreground'
                            }`}>
                              {row.status_mutasi}
                            </span>
                          </td>
                          <td className="px-4 py-3">{row.tanggal_mutasi}</td>
                          <td className="px-4 py-3">{row.dusun}</td>
                          <td className="px-4 py-3">{row.rw}</td>
                          <td className="px-4 py-3">{row.alamat}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td className="px-4 py-6 text-center text-muted-foreground" colSpan="9">
                          Tidak ada data mutasi untuk bulan {getNamaBulan(selectedBulan)} {selectedTahun}
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* PDF Progress Dialog */}
      <Dialog open={pdfOpen} onOpenChange={setPdfOpen}>
        <DialogContent className="w-[400px]">
          <DialogHeader>
            <DialogTitle>Membuat PDF...</DialogTitle>
          </DialogHeader>
          <div className="p-6 flex flex-col items-center gap-4">
            <div className="w-12 h-12 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
            <p className="text-center text-sm">
              Mohon tunggu, PDF sedang dibangun...
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setPdfOpen(false)}>
              Batal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}