import { getValidNamaDesa } from '@/lib/websiteSettings';
import { getCurrentAppId, getTerminologiWilayah } from '@/lib/tenantConfig';
import { getSettingsCache } from '@/lib/websiteSettings';
import React, { useState, useEffect } from 'react';
import { createSupabaseEntity } from '@/api/supabaseAdapter';
import { Search, Megaphone, Calendar, Tag, FileText, ChevronLeft, ChevronRight } from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import useWebsiteSettings from '@/hooks/useWebsiteSettings';

function normalizePengumumanData(rawList) {
  return (rawList || []).filter(Boolean).map(item => ({ ...item, ...(item.data || {}) }));
}

const kategoriOpts = ['Semua', 'Pengumuman', 'Berita', 'Kegiatan', 'Undangan', 'Peringatan'];

export default function PengumumanPublik() {
  const { settings } = useWebsiteSettings();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [kategori, setKategori] = useState('Semua');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 9;

  useEffect(() => {
    (async () => {
      try {
        const entity = createSupabaseEntity('Pengumuman');
        const data = await entity.filter({ status: 'Dipublikasi' }, { sort: '-tanggal_publikasi', limit: 100 });
        setRecords(normalizePengumumanData(data?.items || data));
      } catch (e) { console.error(e); }
      finally { setLoading(false); }
    })();
  }, []);

  const filtered = records.filter((r) => {
    const matchSearch = !search ||
      r.judul?.toLowerCase().includes(search.toLowerCase()) ||
      r.isi?.toLowerCase().includes(search.toLowerCase()) ||
      r.konten?.toLowerCase().includes(search.toLowerCase());
    const matchKategori = kategori === 'Semua' || (r.kategori || r.data?.kategori) === kategori;
    return matchSearch && matchKategori;
  });

  const totalPages = Math.ceil(filtered.length / itemsPerPage);
  const paginatedRecords = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    try {
      return new Date(dateStr).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  const kategoriStyle = {
    Pengumuman: 'bg-primary/10 text-primary',
    Berita: 'bg-blue-50 text-blue-600',
    Kegiatan: 'bg-emerald-50 text-emerald-600',
    Undangan: 'bg-amber-50 text-amber-600',
    Peringatan: 'bg-red-50 text-red-600',
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <section className="bg-primary text-primary-foreground py-12">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center gap-2 mb-3">
            <Megaphone className="w-8 h-8" />
            <h1 className="text-3xl md:text-4xl font-extrabold">Pengumuman {getTerminologiWilayah(getCurrentAppId(), settings?.nama_desa).jenis}</h1>
          </div>
          <p className="text-primary-foreground/70">Informasi resmi, kegiatan, dan pengumuman terkini dari Pemerintah {getTerminologiWilayah(getCurrentAppId(), settings?.nama_desa).jenis} {getValidNamaDesa(settings)}</p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 py-8">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-8">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input placeholder="Cari pengumuman..." value={search} onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }} className="pl-9" />
          </div>
          <Select value={kategori} onValueChange={(v) => { setKategori(v); setCurrentPage(1); }}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {kategoriOpts.map((k) => <SelectItem key={k} value={k}>{k}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div className="text-center text-muted-foreground py-16">
            <Megaphone className="w-8 h-8 mx-auto mb-3 animate-pulse text-muted-foreground/30" />
            <p>Memuat pengumuman...</p>
          </div>
        ) : paginatedRecords.length === 0 ? (
          <div className="text-center py-16">
            <Megaphone className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground text-lg">Belum ada pengumuman yang dipublikasi.</p>
            {kategori !== 'Semua' && (
              <Button variant="outline" onClick={() => setKategori('Semua')} className="mt-4">
                Tampilkan semua kategori
              </Button>
            )}
          </div>
        ) : (
          <>
            {/* Grid Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
              {paginatedRecords.map((p) => {
                const cat = p.kategori || p.data?.kategori || 'Pengumuman';
                const style = kategoriStyle[cat] || kategoriStyle.Pengumuman;
                const lampiran = p.lampiran_url || p.data?.lampiran_url;
                return (
                  <article key={p.id} className="group bg-card rounded-2xl border border-border overflow-hidden hover:shadow-xl transition-all duration-300 flex flex-col">
                    <div className="p-5 flex-1 flex flex-col">
                      <div className="flex items-center gap-2 mb-3">
                        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${style}`}>
                          {cat}
                        </span>
                        {p.data?.prioritas === 'tinggi' && (
                          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-600">
                            Prioritas Tinggi
                          </span>
                        )}
                      </div>
                      <h3 className="font-bold text-base leading-snug line-clamp-2 group-hover:text-primary transition-colors mb-2">{p.judul}</h3>
                      <p className="text-sm text-muted-foreground line-clamp-3 flex-1">{p.isi || p.konten || p.data?.isi || p.data?.konten || ''}</p>
                    </div>
                    <div className="bg-slate-50/50 border-t border-border p-4 flex flex-col gap-2">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>{formatDate(p.tanggal_publikasi || p.data?.tanggal_publikasi)}</span>
                        {p.penulis && <span className="flex items-center gap-1"><Tag className="w-3.5 h-3.5" /> {p.penulis}</span>}
                      </div>
                      {lampiran && (
                        <a href={lampiran} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary/80 transition-colors">
                          <FileText className="w-4 h-4" /> Lihat Lampiran
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <nav className="flex items-center justify-center gap-2" aria-label="Pagination">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  aria-label="Halaman sebelumnya"
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <Button
                    key={page}
                    variant={currentPage === page ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setCurrentPage(page)}
                    className="min-w-[40px]"
                    aria-label={`Halaman ${page}`}
                    aria-current={currentPage === page ? 'page' : undefined}
                  >
                    {page}
                  </Button>
                ))}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  aria-label="Halaman selanjutnya"
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </nav>
            )}

            <p className="text-center text-sm text-muted-foreground mt-4">
              Menampilkan {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, filtered.length)} dari {filtered.length} pengumuman
            </p>
          </>
        )}
      </div>
    </div>
  );
}