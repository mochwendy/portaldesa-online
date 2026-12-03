import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableHeader, TableRow, TableCell, TableBody, TableHead } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/components/ui/use-toast';
import { Search, Download, Upload, Copy, Check, BookOpen, FileSpreadsheet, AlertTriangle, CheckCircle2, RefreshCw } from 'lucide-react';
import masterDesaKemendagriData, { 
  validateAndCleanRow 
} from '@/data/masterDesaKemendagri';
import { createSupabaseEntity } from '@/api/supabaseAdapter';
import * as XLSX from 'xlsx';

export default function MasterDesaReferensiDialog({ open, onOpenChange, onSelectDesa }) {
  const [masterList, setMasterList] = useState(masterDesaKemendagriData);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProvinsi, setSelectedProvinsi] = useState('');
  const [selectedKabupaten, setSelectedKabupaten] = useState('');
  const [selectedKecamatan, setSelectedKecamatan] = useState('');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  
  // Copied state
  const [copiedCode, setCopiedCode] = useState(null);
  
  // Import dialog state
  const [showImportDialog, setShowImportDialog] = useState(false);
  const [importResults, setImportResults] = useState(null);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef(null);

  // Load from Supabase on open
  const loadMasterData = async () => {
    setIsLoading(true);
    try {
      if (typeof window !== 'undefined' && window.__SUPABASE_CONFIGURED__) {
        const entity = createSupabaseEntity('master_desa_kemendagri');
        const list = await entity.list('nama_desa', 1000);
        if (list && list.length > 0) {
          setMasterList(list.map(item => item.data || item));
        } else {
          setMasterList(masterDesaKemendagriData);
        }
      } else {
        setMasterList(masterDesaKemendagriData);
      }
    } catch (e) {
      console.error('Failed to load master desa from Supabase, using fallback:', e);
      setMasterList(masterDesaKemendagriData);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      loadMasterData();
    }
  }, [open]);

  // Options for dropdown filters
  const provinsiOptions = useMemo(() => {
    const set = new Set(masterList.map(d => d.provinsi).filter(Boolean));
    return Array.from(set).sort();
  }, [masterList]);

  const kabupatenOptions = useMemo(() => {
    let list = masterList;
    if (selectedProvinsi) {
      list = list.filter(d => d.provinsi === selectedProvinsi);
    }
    const set = new Set(list.map(d => d.kabupaten_kota).filter(Boolean));
    return Array.from(set).sort();
  }, [masterList, selectedProvinsi]);

  const kecamatanOptions = useMemo(() => {
    let list = masterList;
    if (selectedProvinsi) list = list.filter(d => d.provinsi === selectedProvinsi);
    if (selectedKabupaten) list = list.filter(d => d.kabupaten_kota === selectedKabupaten);
    const set = new Set(list.map(d => d.kecamatan).filter(Boolean));
    return Array.from(set).sort();
  }, [masterList, selectedProvinsi, selectedKabupaten]);

  // Filtered list
  const filteredList = useMemo(() => {
    return masterList.filter(d => {
      const matchSearch = !searchQuery || (
        d.kode_desa?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.kode_format?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.nama_desa?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.kecamatan?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.kabupaten_kota?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        d.provinsi?.toLowerCase().includes(searchQuery.toLowerCase())
      );
      const matchProv = !selectedProvinsi || d.provinsi === selectedProvinsi;
      const matchKab = !selectedKabupaten || d.kabupaten_kota === selectedKabupaten;
      const matchKec = !selectedKecamatan || d.kecamatan === selectedKecamatan;

      return matchSearch && matchProv && matchKab && matchKec;
    });
  }, [masterList, searchQuery, selectedProvinsi, selectedKabupaten, selectedKecamatan]);

  // Paginated list
  const totalPages = Math.ceil(filteredList.length / pageSize) || 1;
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredList.slice(start, start + pageSize);
  }, [filteredList, currentPage]);

  const handleCopy = (kode) => {
    navigator.clipboard.writeText(kode);
    setCopiedCode(kode);
    toast({
      title: 'Berhasil Disalin',
      description: `Kode desa ${kode} disalin ke clipboard.`,
    });
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const handleSelect = (desa) => {
    if (onSelectDesa) {
      onSelectDesa(desa);
    }
    onOpenChange(false);
  };

  // Export CSV template
  const handleDownloadTemplate = () => {
    const headers = ['kode_desa', 'nama_desa', 'kecamatan', 'kabupaten_kota', 'provinsi'];
    const sampleRow = ['3217082005', 'Tagog Apu', 'Padalarang', 'Bandung Barat', 'Jawa Barat'];
    const csvContent = [headers.join(','), sampleRow.join(',')].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'template_master_desa_kemendagri.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export Master Data (CSV)
  const handleExportData = () => {
    const headers = ['kode_desa', 'kode_format', 'nama_desa', 'kecamatan', 'kabupaten_kota', 'provinsi', 'slug'];
    const rows = filteredList.map(d => [
      d.kode_desa,
      d.kode_format,
      `"${d.nama_desa}"`,
      `"${d.kecamatan}"`,
      `"${d.kabupaten_kota}"`,
      `"${d.provinsi}"`,
      `"${d.slug || ''}"`
    ]);
    const csvContent = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `master_desa_kemendagri_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast({
      title: 'Export Berhasil',
      description: `${filteredList.length} data master desa berhasil diexport ke CSV.`,
    });
  };

  // Handle File Import (CSV or XLSX)
  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const firstSheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[firstSheetName];
      const json = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

      const validRows = [];
      const invalidRows = [];

      json.forEach((row, index) => {
        // Normalize keys (lowercase, trim)
        const normalizedRow = {};
        Object.keys(row).forEach(k => {
          const cleanKey = k.toLowerCase().trim().replace(/\s+/g, '_');
          normalizedRow[cleanKey] = row[k];
        });

        const validation = validateAndCleanRow(normalizedRow);
        if (validation.isValid) {
          validRows.push(validation.data);
        } else {
          invalidRows.push({
            rowNumber: index + 2,
            data: row,
            errors: validation.errors
          });
        }
      });

      setImportResults({
        total: json.length,
        validRows,
        invalidRows
      });
      setShowImportDialog(true);
    } catch (err) {
      console.error('Import parse error:', err);
      toast({
        title: 'Gagal Membaca File',
        description: 'Pastikan format file CSV atau Excel (.xlsx) valid.',
        variant: 'destructive',
      });
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleConfirmImport = async () => {
    if (!importResults || importResults.validRows.length === 0) return;

    setIsImporting(true);
    try {
      if (typeof window !== 'undefined' && window.__SUPABASE_CONFIGURED__) {
        const entity = createSupabaseEntity('master_desa_kemendagri');
        // Upsert valid rows
        for (const row of importResults.validRows) {
          // Check if exists
          const existing = await entity.filter({ kode_desa: row.kode_desa }, { limit: 1 });
          if (existing && existing.items && existing.items.length > 0) {
            await entity.update(existing.items[0].id, row);
          } else {
            await entity.create(row);
          }
        }
      }

      toast({
        title: 'Import Berhasil',
        description: `${importResults.validRows.length} data master desa berhasil diimpor ke database.`,
      });

      setShowImportDialog(false);
      setImportResults(null);
      loadMasterData();
    } catch (e) {
      console.error('Import save error:', e);
      toast({
        title: 'Gagal Menyimpan Import',
        description: 'Terjadi kesalahan saat menyimpan data ke Supabase.',
        variant: 'destructive',
      });
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-5xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <BookOpen className="w-6 h-6 text-primary" />
              Referensi Kode Desa Kemendagri (10 Digit)
            </DialogTitle>
            <DialogDescription>
              Cari, salin, atau gunakan ID resmi 10 digit Kemendagri untuk konfigurasi klien desa baru. Didukung sinkronisasi Super Admin (SU).
            </DialogDescription>
          </DialogHeader>

          {/* Action & Filter Toolbar */}
          <div className="flex flex-col gap-4 py-3 border-y border-border my-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-1 min-w-[280px]">
                <div className="relative flex-1">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Cari kode 10 digit, nama desa, kecamatan, kabupaten..."
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="pl-9"
                  />
                </div>
                <Button variant="outline" size="icon" onClick={loadMasterData} title="Muat Ulang">
                  <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                </Button>
              </div>

              {/* Import / Export / Template Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel"
                  className="hidden"
                />
                <Button variant="outline" size="sm" onClick={handleDownloadTemplate} className="gap-1.5">
                  <Download className="w-4 h-4" />
                  Template CSV
                </Button>
                <Button variant="outline" size="sm" onClick={handleExportData} className="gap-1.5">
                  <FileSpreadsheet className="w-4 h-4" />
                  Export Master
                </Button>
                <Button variant="default" size="sm" onClick={() => fileInputRef.current?.click()} disabled={isImporting} className="gap-1.5">
                  <Upload className="w-4 h-4" />
                  Import Master
                </Button>
              </div>
            </div>

            {/* Dropdown Filters */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <Select value={selectedProvinsi || 'ALL'} onValueChange={(val) => {
                  setSelectedProvinsi(val === 'ALL' ? '' : val);
                  setSelectedKabupaten('');
                  setSelectedKecamatan('');
                  setCurrentPage(1);
                }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Filter Provinsi" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Provinsi</SelectItem>
                    {provinsiOptions.map(p => (
                      <SelectItem key={p} value={p}>{p}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Select value={selectedKabupaten || 'ALL'} onValueChange={(val) => {
                  setSelectedKabupaten(val === 'ALL' ? '' : val);
                  setSelectedKecamatan('');
                  setCurrentPage(1);
                }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Filter Kabupaten/Kota" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Kabupaten/Kota</SelectItem>
                    {kabupatenOptions.map(k => (
                      <SelectItem key={k} value={k}>{k}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Select value={selectedKecamatan || 'ALL'} onValueChange={(val) => {
                  setSelectedKecamatan(val === 'ALL' ? '' : val);
                  setCurrentPage(1);
                }}>
                  <SelectTrigger>
                    <SelectValue placeholder="Filter Kecamatan" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ALL">Semua Kecamatan</SelectItem>
                    {kecamatanOptions.map(k => (
                      <SelectItem key={k} value={k}>{k}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Table Container */}
          <div className="flex-1 overflow-auto border border-border rounded-lg min-h-[350px]">
            <Table>
              <TableHeader className="sticky top-0 bg-muted z-10">
                <TableRow>
                  <TableHead className="w-32">Kode 10 Digit</TableHead>
                  <TableHead className="w-36">Format Resmi</TableHead>
                  <TableHead>Nama Desa</TableHead>
                  <TableHead>Kecamatan</TableHead>
                  <TableHead>Kabupaten/Kota</TableHead>
                  <TableHead>Provinsi</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                      Memuat data master desa...
                    </TableCell>
                  </TableRow>
                ) : paginatedList.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                      Tidak ada data desa yang sesuai dengan filter pencarian.
                    </TableCell>
                  </TableRow>
                ) : (
                  paginatedList.map((desa) => (
                    <TableRow key={desa.kode_desa} className="hover:bg-muted/50">
                      <TableCell className="font-mono font-semibold text-primary">
                        {desa.kode_desa}
                      </TableCell>
                      <TableCell className="font-mono text-muted-foreground">
                        {desa.kode_format}
                      </TableCell>
                      <TableCell className="font-medium text-foreground">
                        {desa.nama_desa}
                      </TableCell>
                      <TableCell>{desa.kecamatan}</TableCell>
                      <TableCell>{desa.kabupaten_kota}</TableCell>
                      <TableCell>{desa.provinsi}</TableCell>
                      <TableCell className="text-right space-x-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleCopy(desa.kode_desa)}
                          title="Salin ID 10 Digit"
                        >
                          {copiedCode === desa.kode_desa ? (
                            <Check className="w-4 h-4 text-green-600" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </Button>
                        {onSelectDesa && (
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => handleSelect(desa)}
                            className="text-xs"
                          >
                            Gunakan
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination Footer */}
          <div className="flex items-center justify-between pt-3">
            <span className="text-sm text-muted-foreground">
              Menampilkan {paginatedList.length} dari total {filteredList.length} desa
            </span>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
              >
                Sebelumnya
              </Button>
              <span className="text-sm font-medium">
                Hal {currentPage} dari {totalPages || 1}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
              >
                Selanjutnya
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Import Validation Summary Dialog */}
      <Dialog open={showImportDialog} onOpenChange={setShowImportDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Ringkasan Validasi Import Master Desa</DialogTitle>
            <DialogDescription>
              Periksa hasil validasi file sebelum data dimasukkan secara massal ke database Supabase.
            </DialogDescription>
          </DialogHeader>

          {importResults && (
            <div className="space-y-4 py-2">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div className="p-3 bg-muted rounded-lg">
                  <p className="text-sm text-muted-foreground">Total Baris</p>
                  <p className="text-2xl font-bold">{importResults.total}</p>
                </div>
                <div className="p-3 bg-green-50 text-green-900 rounded-lg border border-green-200">
                  <p className="text-sm text-green-700">Valid (Siap Impor)</p>
                  <p className="text-2xl font-bold text-green-600">{importResults.validRows.length}</p>
                </div>
                <div className="p-3 bg-red-50 text-red-900 rounded-lg border border-red-200">
                  <p className="text-sm text-red-700">Ditolak / Invalid</p>
                  <p className="text-2xl font-bold text-red-600">{importResults.invalidRows.length}</p>
                </div>
              </div>

              {importResults.invalidRows.length > 0 && (
                <div className="max-h-48 overflow-auto border border-border rounded-lg p-3 bg-card text-xs space-y-2">
                  <p className="font-semibold text-destructive flex items-center gap-1">
                    <AlertTriangle className="w-4 h-4" /> Detail Baris Ditolak:
                  </p>
                  {importResults.invalidRows.map((inv, idx) => (
                    <div key={idx} className="border-b border-border pb-1">
                      <span className="font-medium">Baris {inv.rowNumber}:</span> {inv.errors.join(', ')}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowImportDialog(false)} disabled={isImporting}>
              Batal
            </Button>
            <Button 
              onClick={handleConfirmImport} 
              disabled={isImporting || !importResults || importResults.validRows.length === 0}
              className="gap-2"
            >
              <CheckCircle2 className="w-4 h-4" />
              {isImporting ? 'Menyimpan...' : `Impor ${importResults?.validRows.length || 0} Data`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}