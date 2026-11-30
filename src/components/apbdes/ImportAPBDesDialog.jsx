import React, { useState, useCallback } from 'react';
import { Download, Upload, FileText, AlertCircle, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription
} from '@/components/ui/dialog';
import {
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell
} from '@/components/ui/table';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { toast } from 'react-hot-toast';
import { createSupabaseEntity } from '@/api/supabaseAdapter';

const formatRupiah = (n) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n || 0);

const parseRupiah = (val) => {
  if (!val) return 0;
  const str = String(val).trim();
  if (!str || str === '-' || str === '') return 0;
  const cleaned = str.replace(/[Rp\s.]/g, '').replace(',', '.');
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
};

const detectDelimiter = (line) => {
  const semicolonCount = (line.match(/;/g) || []).length;
  const commaCount = (line.match(/,/g) || []).length;
  return semicolonCount >= commaCount ? ';' : ',';
};

const parseCSV = (text) => {
  if (!text || typeof text !== 'string') return { headers: [], rows: [] };
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== '');
  if (lines.length < 2) return { headers: [], rows: [] };
  
  const delimiter = detectDelimiter(lines[0]);
  const headers = lines[0].split(delimiter).map((h) => h.trim().replace(/^"|"$/g, ''));
  const rows = lines.slice(1).map((line) => {
    const values = line.split(delimiter).map((v) => v.trim().replace(/^"|"$/g, ''));
    const row = {};
    headers.forEach((header, idx) => {
      row[header] = values[idx] ?? '';
    });
    return row;
  });
  return { headers, rows };
};

const generateTemplateCSV = () => {
  const headers = ['tahun_anggaran', 'kode_rekening', 'jenis', 'bidang', 'uraian', 'anggaran', 'realisasi'];
  const sampleRows = [
    { tahun_anggaran: 2026, kode_rekening: '4.1.1.01.01', jenis: 'Pendapatan', bidang: 'Pendapatan Transfer', uraian: 'Alokasi Dana Desa (ADD)', anggaran: 1427220000, realisasi: 1027407600 },
    { tahun_anggaran: 2026, kode_rekening: '4.1.2.01.01', jenis: 'Pendapatan', bidang: 'Pendapatan Asli Desa', uraian: 'Hasil Pengelolaan Kekayaan Desa', anggaran: 2000000, realisasi: 2000000 },
    { tahun_anggaran: 2026, kode_rekening: '5.1.1.01.01', jenis: 'Belanja', bidang: 'Penyelenggaraan Pemerintahan', uraian: 'Belanja Pegawai Perangkat Desa', anggaran: 1327720334, realisasi: 1256622479 },
    { tahun_anggaran: 2026, kode_rekening: '5.2.1.01.01', jenis: 'Belanja', bidang: 'Pelaksanaan Pembangunan Desa', uraian: 'Pembangunan Infrastruktur Desa', anggaran: 1171324371, realisasi: 950362931 },
    { tahun_anggaran: 2026, kode_rekening: '6.1.1.01.01', jenis: 'Pembiayaan', bidang: 'Penerimaan Pembiayaan', uraian: 'SiLPA Tahun Sebelumnya', anggaran: 41552000, realisasi: 41552000 },
  ];
  
  const csvRows = [
    headers.join(';'),
    ...sampleRows.map(r => headers.map(h => {
      const val = r[h];
      if (typeof val === 'number') return val.toLocaleString('id-ID');
      return String(val).includes(';') ? `"${val}"` : val;
    }).join(';'))
  ];
  return csvRows.join('\n');
};

const inferJenisFromKode = (kode) => {
  if (!kode) return '';
  const firstChar = String(kode).trim().charAt(0);
  if (firstChar === '4') return 'Pendapatan';
  if (firstChar === '5') return 'Belanja';
  if (firstChar === '6') return 'Pembiayaan';
  return '';
};

export default function ImportAPBDesDialog({ 
  open, 
  onOpenChange, 
  onSuccess, 
  defaultTahun = new Date().getFullYear() 
}) {
  const [step, setStep] = useState(1);
  const [file, setFile] = useState(null);
  const [parsedData, setParsedData] = useState({ headers: [], rows: [] });
  const [validation, setValidation] = useState(null);
  const [previewRows, setPreviewRows] = useState([]);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState([]);

  const downloadTemplate = useCallback(() => {
    const csv = generateTemplateCSV();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'template_apbdes_siskeudes.csv';
    link.click();
    URL.revokeObjectURL(link.href);
    toast.success('Template CSV berhasil diunduh');
  }, []);

  const handleFileChange = useCallback((e) => {
    const f = e.target.files[0];
    if (!f) return;
    if (!f.name.endsWith('.csv')) {
      toast.error('File harus berformat .csv');
      return;
    }
    setFile(f);
    const reader = new FileReader();
    reader.onload = (evt) => {
      const parsed = parseCSV(evt.target.result);
      setParsedData(parsed);
      validateAndPreview(parsed.rows);
      setStep(2);
    };
    reader.readAsText(f);
  }, []);

  const validateAndPreview = useCallback((rows) => {
    const errs = [];
    const validRows = [];
    let totalPendapatan = 0, totalBelanja = 0, totalPembiayaan = 0;
    let pendapatanCount = 0, belanjaCount = 0, pembiayaanCount = 0;

    rows.forEach((row, idx) => {
      const rowNum = idx + 2;
      const rowErrors = [];
      
      const tahun = parseInt(row.tahun_anggaran) || defaultTahun;
      const kode = String(row.kode_rekening || '').trim();
      let jenis = String(row.jenis || '').trim();
      const bidang = String(row.bidang || '').trim();
      const uraian = String(row.uraian || '').trim();
      const anggaran = parseRupiah(row.anggaran);
      const realisasi = parseRupiah(row.realisasi);

      if (!kode) rowErrors.push('Kode rekening wajib diisi');
      if (!uraian) rowErrors.push('Uraian wajib diisi');
      if (anggaran <= 0 && realisasi <= 0) rowErrors.push('Anggaran atau Realisasi harus > 0');
      
      if (!jenis) {
        jenis = inferJenisFromKode(kode);
        if (!jenis) rowErrors.push('Jenis tidak terdeteksi dari kode rekening (harus diawali 4=Pendapatan, 5=Belanja, 6=Pembiayaan)');
      }

      const validJenis = ['Pendapatan', 'Belanja', 'Pembiayaan'];
      if (jenis && !validJenis.includes(jenis)) {
        rowErrors.push(`Jenis tidak valid: ${jenis} (harus: Pendapatan, Belanja, atau Pembiayaan)`);
      }

      if (rowErrors.length > 0) {
        errs.push({ row: rowNum, errors: rowErrors, data: row });
      } else {
        validRows.push({ 
          tahun_anggaran: tahun, 
          kode_rekening: kode, 
          jenis, 
          bidang, 
          uraian, 
          anggaran, 
          realisasi 
        });
        
        if (jenis === 'Pendapatan') { totalPendapatan += anggaran; pendapatanCount++; }
        else if (jenis === 'Belanja') { totalBelanja += anggaran; belanjaCount++; }
        else if (jenis === 'Pembiayaan') { totalPembiayaan += anggaran; pembiayaanCount++; }
      }
    });

    setErrors(errs);
    setPreviewRows(validRows.slice(0, 50));
    setValidation({
      totalRows: rows.length,
      validRows: validRows.length,
      errorRows: errs.length,
      totalPendapatan,
      totalBelanja,
      totalPembiayaan,
      pendapatanCount,
      belanjaCount,
      pembiayaanCount
    });
  }, [defaultTahun]);

  const handleSave = async () => {
    if (!previewRows.length) {
      toast.error('Tidak ada data valid untuk disimpan');
      return;
    }

    setSaving(true);
    try {
      const entity = createSupabaseEntity('APBDes');
      let successCount = 0;
      
      for (const row of previewRows) {
        const payload = {
          ...row,
          sumber_dana: row.jenis === 'Pendapatan' ? 'Dana Desa' : 'Lainnya',
          kategori: row.bidang,
          sub_kategori: '',
          keterangan: `Import dari CSV: ${row.uraian}`
        };
        const result = await entity.create(payload);
        if (result) successCount++;
      }
      
      toast.success(`${successCount} item APBDes berhasil disimpan`);
      onSuccess?.();
      onOpenChange(false);
      resetDialog();
    } catch (err) {
      console.error(err);
      toast.error('Gagal menyimpan data: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const resetDialog = () => {
    setStep(1);
    setFile(null);
    setParsedData({ headers: [], rows: [] });
    setValidation(null);
    setPreviewRows([]);
    setErrors([]);
  };

  const renderStep1 = () => (
    <div className="space-y-6">
      <div className="text-center py-8">
        <FileText className="w-16 h-16 mx-auto text-muted-foreground/50 mb-4" />
        <h3 className="text-lg font-semibold">Import Data APBDes dari CSV / Siskeudes</h3>
        <p className="text-sm text-muted-foreground mt-1">
          Unggah file CSV dengan struktur kolom: <code className="bg-muted px-1.5 py-0.5 rounded text-xs">tahun_anggaran;kode_rekening;jenis;bidang;uraian;anggaran;realisasi</code>
        </p>
      </div>

      <div className="border-2 border-dashed border-border rounded-xl p-6 text-center hover:border-primary/50 transition-colors">
        <Input type="file" accept=".csv" onChange={handleFileChange} className="sr-only" id="csv-upload" />
        <label htmlFor="csv-upload" className="cursor-pointer">
          <Upload className="w-10 h-10 mx-auto text-muted-foreground mb-3" />
          <p className="font-medium">Klik atau tarik file CSV ke sini</p>
          <p className="text-xs text-muted-foreground mt-1">Maksimal 5MB • Format: .csv (pemisah ; atau ,)</p>
        </label>
      </div>

      <Button variant="outline" onClick={downloadTemplate} className="w-full">
        <Download className="w-4 h-4 mr-2" /> Unduh Template CSV (Siskeudes)
      </Button>

      <div className="bg-muted/30 rounded-lg p-4 text-xs text-muted-foreground space-y-1">
        <p><strong>Contoh Kode Rekening:</strong></p>
        <p>• 4.x.x.x.x = Pendapatan</p>
        <p>• 5.x.x.x.x = Belanja</p>
        <p>• 6.x.x.x.x = Pembiayaan</p>
        <p>Kolom <code>jenis</code> akan terdeteksi otomatis dari kode rekening jika kosong.</p>
      </div>
    </div>
  );

  const renderStep2 = () => {
    if (!validation) return null;

    const { totalRows, validRows, errorRows, totalPendapatan, totalBelanja, totalPembiayaan } = validation;

    return (
      <div className="space-y-6 max-h-[70vh] overflow-y-auto">
        <Card className="border-emerald-200 bg-emerald-50/30">
          <CardHeader>
            <CardTitle className="text-emerald-800 flex items-center gap-2">
              <CheckCircle className="w-5 h-5" /> Validasi Berhasil
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div className="bg-white rounded-lg p-3 border">
                <p className="text-2xl font-bold text-slate-900">{totalRows}</p>
                <p className="text-xs text-muted-foreground">Total Baris CSV</p>
              </div>
              <div className="bg-white rounded-lg p-3 border border-emerald-200">
                <p className="text-2xl font-bold text-emerald-700">{validRows}</p>
                <p className="text-xs text-emerald-700">Baris Valid</p>
              </div>
              <div className="bg-white rounded-lg p-3 border border-red-200">
                <p className="text-2xl font-bold text-red-700">{errorRows}</p>
                <p className="text-xs text-red-700">Baris Error</p>
              </div>
              <div className="bg-white rounded-lg p-3 border">
                <p className="text-2xl font-bold text-slate-900">{Math.round((validRows / totalRows) * 100)}%</p>
                <p className="text-xs text-muted-foreground">Tingkat Keberhasilan</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t">
              <div className="bg-white rounded-lg p-3 border border-emerald-200">
                <p className="text-xs text-emerald-700 font-medium">PENDAPATAN</p>
                <p className="text-lg font-bold text-emerald-800">{formatRupiah(totalPendapatan)}</p>
                <p className="text-xs text-muted-foreground">{validation.pendapatanCount} item</p>
              </div>
              <div className="bg-white rounded-lg p-3 border border-amber-200">
                <p className="text-xs text-amber-700 font-medium">BELANJA</p>
                <p className="text-lg font-bold text-amber-800">{formatRupiah(totalBelanja)}</p>
                <p className="text-xs text-muted-foreground">{validation.belanjaCount} item</p>
              </div>
              <div className="bg-white rounded-lg p-3 border border-blue-200">
                <p className="text-xs text-blue-700 font-medium">PEMBIAYAAN</p>
                <p className="text-lg font-bold text-blue-800">{formatRupiah(totalPembiayaan)}</p>
                <p className="text-xs text-muted-foreground">{validation.pembiayaanCount} item</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {errorRows > 0 && (
          <Card className="border-red-200 bg-red-50/30">
            <CardHeader>
              <CardTitle className="text-red-800 flex items-center gap-2">
                <AlertCircle className="w-5 h-5" /> {errorRows} Baris Error
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="max-h-40 overflow-y-auto space-y-2">
                {errors.slice(0, 10).map((e, i) => (
                  <div key={i} className="text-xs text-red-700 bg-white p-2 rounded border border-red-100">
                    <p className="font-medium">Baris {e.row}:</p>
                    <ul className="list-disc list-inside mt-1 space-y-0.5">
                      {e.errors.map((err, ei) => <li key={ei}>{err}</li>)}
                    </ul>
                  </div>
                ))}
                {errors.length > 10 && (
                  <p className="text-xs text-red-600 text-center mt-2">... dan {errors.length - 10} error lainnya</p>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Pratinjau Data ({previewRows.length} dari {validRows} baris valid)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>No</TableHead>
                    <TableHead>Tahun</TableHead>
                    <TableHead>Kode Rekening</TableHead>
                    <TableHead>Jenis</TableHead>
                    <TableHead>Bidang</TableHead>
                    <TableHead>Uraian</TableHead>
                    <TableHead className="text-right">Anggaran</TableHead>
                    <TableHead className="text-right">Realisasi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {previewRows.map((row, i) => (
                    <TableRow key={i}>
                      <TableCell>{i + 1}</TableCell>
                      <TableCell>{row.tahun_anggaran}</TableCell>
                      <TableCell className="font-mono text-xs">{row.kode_rekening}</TableCell>
                      <TableCell>
                        <Badge variant={row.jenis === 'Pendapatan' ? 'default' : row.jenis === 'Belanja' ? 'secondary' : 'outline'}>
                          {row.jenis}
                        </Badge>
                      </TableCell>
                      <TableCell>{row.bidang}</TableCell>
                      <TableCell className="max-w-[200px] truncate">{row.uraian}</TableCell>
                      <TableCell className="text-right font-mono text-sm">{formatRupiah(row.anggaran)}</TableCell>
                      <TableCell className="text-right font-mono text-sm">{formatRupiah(row.realisasi)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle>Import Massal APBDes dari CSV / Siskeudes</DialogTitle>
          <DialogDescription>
            {step === 1 
              ? 'Pilih file CSV untuk diimpor. Sistem akan mendeteksi pemisah kolom (; atau ,) dan format angka rupiah otomatis.'
              : 'Periksa ringkasan validasi dan pratinjau data sebelum menyimpan ke database.'
            }
          </DialogDescription>
        </DialogHeader>
        
        <div className="py-4">
          {step === 1 ? renderStep1() : renderStep2()}
        </div>

        <DialogFooter className="gap-2">
          {step === 2 && (
            <Button variant="outline" onClick={() => setStep(1)}>
              <XCircle className="w-4 h-4 mr-2" /> Kembali
            </Button>
          )}
          <Button 
            variant="outline" 
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            Batal
          </Button>
          {step === 1 ? (
            <Button variant="outline" onClick={downloadTemplate}>
              <Download className="w-4 h-4 mr-2" /> Unduh Template
            </Button>
          ) : (
            <Button 
              onClick={handleSave} 
              disabled={saving || !previewRows.length}
              className="bg-primary hover:bg-primary/90"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Menyimpan...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4 mr-2" /> Simpan Massal ke Database
                </>
              )}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}