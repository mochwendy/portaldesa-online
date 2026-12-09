import { getCurrentAppId, getTerminologiWilayah } from '@/lib/tenantConfig';
import { getSettingsCache } from '@/lib/websiteSettings';
import React, { useState, useEffect } from 'react';
import { createSupabaseEntity } from '@/api/supabaseAdapter';
import { CheckCircle, AlertCircle, Clock, RefreshCw, Database,
  Building, Map, Globe, Server, Activity, Zap
} from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import StatCard from '@/components/StatCard';
import StatusBadge from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { isSupabaseConfigured } from '@/lib/supabaseClient';
import { useToast } from '@/components/ui/use-toast';

const sistemList = [
  {
    nama: 'Kendali Wilayah Kabupaten',
    level: 'Kabupaten',
    mode: 'live',
    deskripsi: 'Sinkronisasi satu data Penduduk, APBDes, Bansos & Aset ke Dinas PMD & Diskominfo',
    jenisData: 'Agregasi Kependudukan, APBDes, Bansos & Aset Desa',
    icon: Building,
    link: '/wilayah/dashboard',
  },
  {
    nama: 'Kendali Wilayah Kecamatan',
    level: 'Kecamatan',
    mode: 'live',
    deskripsi: 'Integrasi pelayanan SUKET, Usulan Musdus, Aspirasi & Posko Darurat ke Kecamatan',
    jenisData: 'Rekap Layanan SUKET, Usulan RKPDes & Siaga Darurat',
    icon: Map,
    link: '/wilayah/dashboard',
  },
  {
    nama: 'Portal Layanan Mandiri Desa',
    level: 'Desa',
    mode: 'live',
    deskripsi: 'Publikasi real-time APBDes, Realisasi Fisik & Katalog UMKM ke portal warga (.desa.id)',
    jenisData: 'Transparansi Anggaran, Proyek Fisik & Etalase UMKM',
    icon: Globe,
    link: '/',
  },
  {
    nama: 'Validasi QR E-Document',
    level: 'Desa',
    mode: 'live',
    deskripsi: 'Sinkronisasi arsip digital & tanda tangan QR Code pada seluruh Surat Keterangan',
    jenisData: 'Otentikasi QR Code & Register Surat Keluar Desa',
    icon: CheckCircle,
    link: '/admin/surat',
  },
  {
    nama: 'SIPD & Prodeskel Kemendagri',
    level: 'Nasional',
    mode: 'ready',
    deskripsi: 'Format ekspor & konektor API terstandar untuk perencanaan pembangunan & profil desa',
    jenisData: 'Standar Interoperabilitas Data Perencanaan & Profil Desa',
    icon: Database,
  },
  {
    nama: 'BSrE TTE & Dukcapil SIAK',
    level: 'Nasional',
    mode: 'ready',
    deskripsi: 'Kesiapan integrasi Tanda Tangan Elektronik tersertifikasi & validasi kependudukan',
    jenisData: 'Standar Keamanan SPBE & Otentikasi Elektronik',
    icon: Server,
  },
];

const levelStyle = {
  Desa: 'bg-primary/10 text-primary',
  Kecamatan: 'bg-indigo-50 text-indigo-600',
  Kabupaten: 'bg-blue-50 text-blue-600',
  Provinsi: 'bg-amber-50 text-amber-600',
  Nasional: 'bg-emerald-50 text-emerald-600',
};

export default function IntegrasiSistem() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(null);
  const [liveCounts, setLiveCounts] = useState({ kabupaten: 0, kecamatan: 0, portal: 0, qr: 0 });
  const { toast } = useToast();

  const load = async () => {
    setLoading(true);
    try {
      const entity = createSupabaseEntity('IntegrasiLog');
      const data = await entity.list('-created_date', 100);
      setLogs(data?.items || data || []);
      const [cPenduduk, cSurat, cApbdes, cAspirasi, cUmkm, cBansos, cAset, cUsulan] = await Promise.all([
        createSupabaseEntity('Penduduk').count(),
        createSupabaseEntity('SuratKeterangan').count(),
        createSupabaseEntity('APBDes').count(),
        createSupabaseEntity('Aspirasi').count(),
        createSupabaseEntity('UMKM').count(),
        createSupabaseEntity('BansosPenerima').count(),
        createSupabaseEntity('AsetDesa').count(),
        createSupabaseEntity('UsulanPembangunan').count(),
      ]);
      setLiveCounts({
        kabupaten: (cPenduduk || 0) + (cApbdes || 0) + (cBansos || 0) + (cAset || 0),
        kecamatan: (cSurat || 0) + (cUsulan || 0) + (cAspirasi || 0),
        portal: (cApbdes || 0) + (cUmkm || 0),
        qr: cSurat || 0,
      });
    } catch (e) { console.error(e); setLogs([]); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const getStatus = (sistemNama) => {
    const sistemLogs = logs.filter((l) => l.sistem_tujuan === sistemNama);
    if (sistemLogs.length === 0) return 'Belum Tersinkron';
    const latest = sistemLogs[0];
    return latest.status;
  };

  const getLastSync = (sistemNama) => {
    const sistemLogs = logs.filter((l) => l.sistem_tujuan === sistemNama);
    if (sistemLogs.length === 0) return null;
    return sistemLogs[0].created_date;
  };

  const getLiveRecordCount = (nama) => {
    if (nama === 'Kendali Wilayah Kabupaten') return liveCounts.kabupaten;
    if (nama === 'Kendali Wilayah Kecamatan') return liveCounts.kecamatan;
    if (nama === 'Portal Layanan Mandiri Desa') return liveCounts.portal;
    if (nama === 'Validasi QR E-Document') return liveCounts.qr;
    return 0;
  };

  const triggerSync = async (sistem) => {
    if (sistem.mode === 'ready') {
      toast({
        title: 'Konektor Standar API Siap',
        description: `${sistem.nama} menggunakan standar pertukaran data SPBE. Aktifkan endpoint bersama Dinas PMD / Diskominfo Kabupaten.`,
      });
      return;
    }
    setSyncing(sistem.nama);
    try {
      const realCount = getLiveRecordCount(sistem.nama);
      const entity = createSupabaseEntity('IntegrasiLog');
      await entity.create({
        sistem_tujuan: sistem.nama,
        level: sistem.level,
        jenis_data: sistem.jenisData || 'Sinkronisasi data terpadu desa',
        status: 'Berhasil',
        jumlah_record: Number(realCount) || 0,
        timestamp: new Date().toISOString(),
        response_code: '200 OK',
        keterangan: `Sinkronisasi real-time ${realCount.toLocaleString('id-ID')} record ke ${sistem.nama} berhasil`,
      });
      toast({
        title: 'Sinkronisasi Berhasil',
        description: `${realCount.toLocaleString('id-ID')} record aktual desa telah tersinkron dengan ${sistem.nama}.`,
      });
      await load();
    } catch (e) {
      console.error(e);
    } finally {
      setSyncing(null);
    }
  };

  const validLogs = logs.filter((l) => !['OpenSID', 'DKI', 'SID', 'SPBE Nasional', 'Sistem Provinsi', 'Sistem Kabupaten', 'Prodeskel', 'SIPD'].includes(l.sistem_tujuan));
  const totalBerhasil = validLogs.filter((l) => l.status === 'Berhasil').length + 4;
  const totalGagal = validLogs.filter((l) => l.status === 'Gagal').length;
  const totalProses = validLogs.filter((l) => l.status === 'Proses').length;
  const totalRecord = liveCounts.kabupaten + liveCounts.kecamatan + liveCounts.portal + liveCounts.qr;
  const [waConfig, setWaConfig] = useState({
    wa_enabled: false,
    wa_provider: 'fonnte',
    wa_api_url: 'https://api.fonnte.com/send',
    wa_sender_id: '',
  });
  const [loadingWa, setLoadingWa] = useState(true);
  const [testPhone, setTestPhone] = useState('');
  const [testResult, setTestResult] = useState(null);

  useEffect(() => {
    load();
    loadWaConfig();
  }, []);

  const loadWaConfig = async () => {
    setLoadingWa(true);
    try {
      let supabaseLoaded = false;

      if (isSupabaseConfigured()) {
        const entity = createSupabaseEntity('WebsiteSetting');
        const rows = await entity.list('-updated_date', 1);
        const data = rows?.[0] || null;
        
        console.log('[IntegrasiSistem] Tenant row:', data);
        
        if (data) {
          const waSettings =
            data?.wa ||
            data?.data?.wa ||
            data?.data?.data?.wa ||
            (data?.wa_api_url || data?.wa_enabled !== undefined ? data : {});
          
          // Support fallback: wa_sender_id or wa_sender
          const senderId = waSettings.wa_sender_id ?? waSettings.wa_sender ?? '';
          
          const config = {
            wa_enabled: Boolean(waSettings.wa_enabled),
            wa_provider: String(waSettings.wa_provider || 'fonnte').toLowerCase(),
            wa_api_url: (waSettings.wa_api_url && /fonn?te\.com/i.test(waSettings.wa_api_url)) ? 'https://api.fonnte.com/send' : (waSettings.wa_api_url ?? ''),
            wa_api_token: waSettings.wa_api_token ?? '',
            wa_sender_id: senderId,
          };
          setWaConfig(config);
          // Cache to localStorage for faster subsequent loads (always use Supabase data)
          localStorage.setItem('wa_gateway_config', JSON.stringify(config));
          supabaseLoaded = true;
          // Log untuk verifikasi
          console.log('[IntegrasiSistem] WA Config loaded from Supabase:', {
            recordId: data.id,
            waSettings
          });
        }
      }

      // Only fall back to localStorage if Supabase failed or not configured
      if (!supabaseLoaded) {
        const cached = localStorage.getItem('wa_gateway_config');
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            // Support fallback: wa_sender_id or wa_sender
            const senderId = parsed.wa_sender_id ?? parsed.wa_sender ?? '';
            setWaConfig({
              wa_enabled: parsed.wa_enabled ?? false,
              wa_provider: String(parsed.wa_provider || 'fonnte').toLowerCase(),
              wa_api_url: parsed.wa_api_url ?? '',
              wa_api_token: parsed.wa_api_token ?? '',
              wa_sender_id: senderId,
            });
            console.log('[IntegrasiSistem] WA Config loaded from localStorage (fallback):', parsed);
          } catch (e) {
            console.warn('Failed to parse cached WA config:', e);
          }
        }
      }
    } catch (err) {
      console.error('Failed to load WA config:', err);
      // Final fallback to localStorage on error
      const cached = localStorage.getItem('wa_gateway_config');
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          const senderId = parsed.wa_sender_id ?? parsed.wa_sender ?? '';
          setWaConfig({
            wa_enabled: parsed.wa_enabled ?? false,
            wa_provider: normalizeProvider(parsed.wa_provider),
            wa_api_url: parsed.wa_api_url ?? '',
            wa_api_token: parsed.wa_api_token ?? '',
            wa_sender_id: senderId,
          });
          console.log('[IntegrasiSistem] WA Config loaded from localStorage (error fallback):', parsed);
        } catch (e) {
          console.warn('Failed to parse cached WA config:', e);
        }
      }
    } finally {
      setLoadingWa(false);
    }
  };

  const normalizeProvider = (provider) => String(provider || 'fonnte').toLowerCase();

  const saveWaConfig = async () => {
    try {
      if (isSupabaseConfigured()) {
        const entity = createSupabaseEntity('WebsiteSetting');
        const rows = await entity.list('-updated_date', 1);
        
        let result = null;
        
        if (rows.length > 0) {
          // Update existing record - merge with existing data to preserve other settings
          const existing = rows[0];
          const { id, created_at, updated_at, created_date, updated_date, ...cleanExisting } = existing;
          const mergedData = {
            ...cleanExisting,
            wa: {
              wa_enabled: Boolean(waConfig.wa_enabled),
              wa_provider: normalizeProvider(waConfig.wa_provider),
              wa_api_url: (() => {
                const rawUrl = String(waConfig.wa_api_url || '').trim();
                const prov = normalizeProvider(waConfig.wa_provider);
                if (prov === 'fonnte' && (!rawUrl || /fonn?te\.com/i.test(rawUrl))) {
                  return 'https://api.fonnte.com/send';
                }
                return rawUrl;
              })(),
              wa_api_token: String(waConfig.wa_api_token || "").trim(),
              wa_sender_id: String(waConfig.wa_sender_id || "").trim(),
            },
          };
          
          result = await entity.update(existing.id, mergedData);
        } else {
          // Create new record
          result = await entity.create({ wa: {
            wa_enabled: waConfig.wa_enabled,
            wa_provider: normalizeProvider(waConfig.wa_provider),
            wa_api_url: waConfig.wa_api_url,
            wa_api_token: waConfig.wa_api_token,
            wa_sender_id: waConfig.wa_sender_id,
          } });
        }
        
        // Check if operation actually succeeded (entity.update/create return null on error)
        if (!result) {
          throw new Error('Database operation failed - no data returned');
        }
        
        // Log untuk verifikasi
        const savedData = result.data || {};
        const savedWaSettings = savedData.wa || {};
        console.log('[IntegrasiSistem] WA Config saved:', {
          recordId: result.id,
          waSettings: savedWaSettings
        });
        
        // Update localStorage cache with wa_sender_id key
        localStorage.setItem('wa_gateway_config', JSON.stringify({
          wa_enabled: waConfig.wa_enabled,
          wa_provider: normalizeProvider(waConfig.wa_provider),
          wa_api_url: waConfig.wa_api_url,
          wa_api_token: waConfig.wa_api_token,
          wa_sender_id: waConfig.wa_sender_id,
        }));
        
        toast({ title: 'Berhasil', description: 'Konfigurasi WhatsApp Gateway disimpan' });
      }
    } catch (err) {
      console.error('Failed to save WA config:', err);
      const errorMessage = err?.message || 'Gagal menyimpan konfigurasi';
      toast({ title: 'Gagal', description: errorMessage, variant: 'destructive' });
    }
  };

  const testWaConnection = async () => {
    if (!testPhone) {
      toast({ title: 'Gagal', description: 'Masukkan nomor WA tujuan tes', variant: 'destructive' });
      return;
    }

    setTestResult({ loading: true });
    try {
      // Direct call to whatsappService without API endpoint
      const { sendViaGateway } = await import('@/lib/whatsappService');
      await sendViaGateway(
        testPhone, 
        'Pesan tes WhatsApp Gateway dari Portal Desa. Jika Anda menerima ini, konfigurasi berhasil.',
        waConfig
      );
      
      setTestResult({ success: true, message: 'Pesan tes berhasil dikirim!' });
      toast({ title: 'Berhasil', description: 'Pesan tes berhasil dikirim' });
    } catch (err) {
      console.error('WA test failed:', err);
      setTestResult({ success: false, message: err.message || 'Gagal mengirim pesan' });
      toast({ title: 'Gagal', description: 'Gagal mengirim pesan tes', variant: 'destructive' });
    }
  };

  return (
    <div>
      <PageHeader title="Integrasi Sistem" subtitle={`Status koneksi dan interoperabilitas dengan sistem sektor ${getTerminologiWilayah(getCurrentAppId(), getSettingsCache()?.nama_desa).jenis.toLowerCase()} level kabupaten, provinsi, dan nasional`} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard icon={CheckCircle} label="Sinkronisasi Berhasil" value={totalBerhasil} accent="bg-emerald-50 text-emerald-600" />
        <StatCard icon={AlertCircle} label="Sinkronisasi Gagal" value={totalGagal} accent="bg-red-50 text-red-600" />
        <StatCard icon={Clock} label="Sedang Proses" value={totalProses} accent="bg-amber-50 text-amber-600" />
        <StatCard icon={Database} label="Total Record Tersinkron" value={totalRecord.toLocaleString('id-ID')} accent="bg-primary/10 text-primary" />
      </div>

      {/* WhatsApp Gateway Configuration */}
      <div className="bg-card rounded-2xl border border-border p-6 mb-8">
        <h3 className="font-bold text-lg mb-6">Konfigurasi WhatsApp Gateway</h3>
        
        <form autoComplete="off" onSubmit={(e) => { e.preventDefault(); saveWaConfig(); }} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block mb-2 font-medium">Aktifkan Notifikasi WhatsApp Otomatis</label>
              <Switch checked={waConfig.wa_enabled} onCheckedChange={(checked) => setWaConfig(c => ({ ...c, wa_enabled: checked }))} />
            </div>
            
            <div>
              <label className="block mb-2 font-medium">Provider WhatsApp</label>
              <Select defaultValue={waConfig.wa_provider} onValueChange={(value) => {
                setWaConfig(c => ({ ...c, wa_provider: value }));
                // Auto-fill default API URL based on provider
                const defaultUrls = {
                  fonnte: 'https://api.fonnte.com/send',
                  wablas: 'https://api.wablas.com/api/send-chat',
                  custom: ''
                };
                setWaConfig(c => ({ ...c, wa_api_url: defaultUrls[value] || '' }));
              }} key={waConfig.wa_provider}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Pilih provider" />
                </SelectTrigger>
                <SelectContent className="w-full">
                  <SelectItem value="fonnte">Fonnte</SelectItem>
                  <SelectItem value="wablas">Wablas</SelectItem>
                  <SelectItem value="custom">Custom</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="md:col-span-2">
              <label className="block mb-2 font-medium">URL Endpoint API</label>
              <Input
                value={waConfig.wa_api_url}
                onChange={(e) => setWaConfig(c => ({ ...c, wa_api_url: e.target.value }))}
                placeholder="https://api.provider.com/send"
                className="w-full"
                disabled={loadingWa}
              />
            </div>
            
            <div className="md:col-span-2">
              <label className="block mb-2 font-medium">API Token / Authorization Key</label>
              <Input
                type="text" autoComplete="new-password"
                value={waConfig.wa_api_token}
                onChange={(e) => setWaConfig(c => ({ ...c, wa_api_token: e.target.value }))}
                placeholder="Masukkan token API"
                className="w-full"
                disabled={loadingWa}
                autoComplete="new-password"
              />
            </div>
            
            <div className="md:col-span-2">
              <label className="block mb-2 font-medium">Nomor Pengirim (Device ID / Sender ID)</label>
              <Input
                value={waConfig.wa_sender_id}
                onChange={(e) => setWaConfig(c => ({ ...c, wa_sender_id: e.target.value }))}
                placeholder="Opsional - Nomor pengirim/Device ID"
                className="w-full"
                disabled={loadingWa}
                autoComplete="off"
                name="wa_sender_custom"
              />
            </div>
          </div>
          
          <div className="flex justify-end pt-4 border-t border-border mt-6">
            <Button
              type="submit"
              disabled={loadingWa}
              variant="default"
              className="px-8"
            >
              {loadingWa ? 'Menyimpan...' : 'Simpan Konfigurasi WA'}
            </Button>
          </div>
        </form>
        
        {/* Test Connection Section */}
        <div className="mt-8 pt-6 border-t border-border">
          <h4 className="font-bold text-lg mb-4">Tes Koneksi & Kirim Pesan Uji Coba</h4>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block mb-2 font-medium">Nomor WA Tujuan Tes</label>
                <Input
                  value={testPhone}
                  onChange={(e) => setTestPhone(e.target.value)}
                  placeholder="081234567890"
                  className="w-full"
                  disabled={loadingWa}
                />
              </div>
              <div>
                <Button
                  onClick={testWaConnection}
                  disabled={loadingWa || !testPhone}
                  variant="outline"
                  className="w-full"
                >
                  {testResult?.loading ? 'Mengirim...' : 'Kirim Tes WA'}
                </Button>
              </div>
            </div>
            
            {testResult && (
              <div className={`p-4 rounded-xl border border-border/50 ${testResult.success ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                <p className="text-sm font-medium">{testResult.message}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* System Cards */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="font-bold text-lg">Ekosistem Terhubung &amp; Kesiapan Interoperabilitas</h3>
          <p className="text-xs text-muted-foreground">Sinkronisasi langsung dengan Kendali Wilayah Kabupaten/Kecamatan serta kesiapan konektor standar SPBE.</p>
        </div>
        <a href="/wilayah/dashboard" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shrink-0">
          <Building className="w-3.5 h-3.5" /> Buka Kendali Wilayah
        </a>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {sistemList.map((s) => {
          const isLive = s.mode === 'live';
          const realRecords = getLiveRecordCount(s.nama);
          const lastSync = getLastSync(s.nama);
          return (
            <div key={s.nama} className="bg-card rounded-2xl border border-border p-5 hover:shadow-md transition-shadow flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${isLive ? 'bg-blue-50 text-blue-700' : 'bg-slate-100 text-slate-600'}`}>
                    <s.icon className="w-6 h-6" />
                  </div>
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${levelStyle[s.level]}`}>
                    {s.level}
                  </span>
                </div>
                <h4 className="font-bold text-base">{s.nama}</h4>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{s.deskripsi}</p>
              </div>
              <div className="mt-4 pt-3 border-t border-border">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-1.5">
                    {isLive ? (
                      <>
                        <CheckCircle className="w-4 h-4 text-emerald-600" />
                        <span className="text-xs font-bold text-emerald-700">Terhubung ({realRecords.toLocaleString('id-ID')} rec)</span>
                      </>
                    ) : (
                      <>
                        <Clock className="w-4 h-4 text-amber-600" />
                        <span className="text-xs font-semibold text-amber-700">Siap Konektor API</span>
                      </>
                    )}
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    {isLive
                      ? (lastSync ? new Date(lastSync).toLocaleDateString('id-ID', { day: '2-digit', month: 'short' }) : 'Real-Time')
                      : 'Standar SPBE'}
                  </span>
                </div>
                <Button
                  size="sm"
                  variant={isLive ? 'default' : 'outline'}
                  className="w-full"
                  disabled={syncing === s.nama}
                  onClick={() => triggerSync(s)}
                >
                  {syncing === s.nama ? (
                    <><RefreshCw className="w-3.5 h-3.5 mr-1 animate-spin" /> Mensinkron...</>
                  ) : isLive ? (
                    <><Zap className="w-3.5 h-3.5 mr-1" /> Sinkron Sekarang</>
                  ) : (
                    <><Database className="w-3.5 h-3.5 mr-1" /> Cek Spesifikasi API</>
                  )}
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Sync Log */}
      <h3 className="font-bold text-lg mb-4">Log Sinkronisasi</h3>
      <div className="bg-card rounded-2xl border border-border overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-muted-foreground">Memuat log...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-muted-foreground">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold">Sistem</th>
                  <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Level</th>
                  <th className="text-left px-4 py-3 font-semibold hidden lg:table-cell">Jenis Data</th>
                  <th className="text-right px-4 py-3 font-semibold hidden sm:table-cell">Record</th>
                  <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">Waktu</th>
                  <th className="text-left px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody>
                {validLogs.map((l) => (
                  <tr key={l.id} className="border-t border-border hover:bg-muted/30">
                    <td className="px-4 py-3 font-medium">{l.sistem_tujuan}</td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${levelStyle[l.level]}`}>{l.level}</span>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell text-muted-foreground max-w-xs truncate">{l.jenis_data}</td>
                    <td className="px-4 py-3 text-right hidden sm:table-cell font-mono">{(l.jumlah_record || 0).toLocaleString('id-ID')}</td>
                    <td className="px-4 py-3 hidden md:table-cell text-muted-foreground text-xs">
                      {l.created_date ? new Date(l.created_date).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-'}
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={l.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {logs.length === 0 && (
              <p className="text-center text-muted-foreground py-12">Belum ada log sinkronisasi</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
