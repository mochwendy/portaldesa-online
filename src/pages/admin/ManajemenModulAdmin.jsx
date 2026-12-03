import React, { useState, useEffect, useCallback } from 'react';
import { useAuth, ROLE_LEVELS, SUPER_ADMIN_CREDENTIALS, GROUP_CODES } from '@/lib/AuthContext';
import useAccessPermissions from '@/hooks/useAccessPermissions';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableRow, TableCell, TableBody, TableHead } from '@/components/ui/table';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/use-toast';
import { Loader2, Save, AlertCircle, CheckCircle2, Package, Plus, Settings, Crown, Sparkles } from 'lucide-react';
import { createSupabaseEntity } from '@/api/supabaseAdapter';
import { getCurrentAppId } from '@/lib/tenantConfig';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

const ALL_MODULES = {
  dashboard: 'Dashboard',
  penduduk: 'Data Penduduk',
  surat: 'Layanan Surat',
  pembangunan: 'Usulan Pembangunan',
  realisasi: 'Realisasi Pembangunan',
  apbdes: 'Transparansi APBDes',
  umkm: 'UMKM & BUMDes',
  berita: 'Berita Desa',
  perangkat: 'Perangkat Desa',
  pengumuman: 'Pengumuman',
  aspirasi: 'Aspirasi Warga',
  integrasi: 'Integrasi Sistem',
  menu_portal: 'Pengaturan Menu Portal',
  profil: 'Profil Desa',
  website: 'Pengaturan Aplikasi',
  pengguna_grup: 'Pengaturan Grup Pengguna',
  pengguna_akun: 'Pengaturan Akun Pengguna',
  kontak_darurat: 'Nomor Darurat',
};

const moduleDescriptions = {
  dashboard: 'Halaman utama dengan ringkasan aktivitas desa',
  penduduk: 'Data dan informasi penduduk desa',
  surat: 'Proses pengelolaan surat desa',
  pembangunan: 'Usulan dan proyek pembangunan desa',
  realisasi: 'Realisasi dan monitoring pembangunan desa',
  apbdes: 'Anggaran Pendapatan dan Belanja Desa',
  umkm: 'Usaha Kecil Menengah Desa',
  berita: 'Berita dan info terkini desa',
  perangkat: 'Data perangkat dan staf desa',
  pengumuman: 'Pengumuman dan informasi resmi desa',
  aspirasi: 'Aspirasi dan masukan warga',
  integrasi: 'Integrasi dengan sistem eksternal',
  menu_portal: 'Pengaturan menu navigasi portal',
  profil: 'Profil dan identitas desa',
  website: 'Konfigurasi tampilan aplikasi',
  pengguna_grup: 'Pengelolaan grup dan hak akses pengguna',
  pengguna_akun: 'Pengelolaan akun pengguna',
  kontak_darurat: 'Nomor darurat desa (Ambulans, Bhabinkamtibmas, ds.)',
};

const PACKAGE_PRESETS = {
  basic: {
    name: 'Paket Basic',
    description: 'Modul dasar untuk kelolaan desa',
    modules: ['dashboard', 'penduduk', 'surat', 'berita', 'profil', 'pengguna_akun', 'website'],
    icon: Package,
    badge: 'Basic',
    badgeColor: 'bg-blue-100 text-blue-800',
  },
  medium: {
    name: 'Paket Medium',
    description: 'Modul dasar + pembangunan & ekonomi',
    modules: ['dashboard', 'penduduk', 'surat', 'apbdes', 'pembangunan', 'umkm', 'berita', 'aspirasi', 'kontak_darurat', 'profil', 'pengguna_akun', 'website'],
    icon: Crown,
    badge: 'Medium',
    badgeColor: 'bg-purple-100 text-purple-800',
  },
  premium: {
    name: 'Paket Premium',
    description: 'Semua 18 modul (100% aktif)',
    modules: Object.keys(ALL_MODULES),
    icon: Sparkles,
    badge: 'Premium',
    badgeColor: 'bg-amber-100 text-amber-800',
  },
};

function getActivePackage(enabledModules) {
  const enabledSet = new Set(enabledModules);
  
  // Check Basic
  const basicModules = new Set(PACKAGE_PRESETS.basic.modules);
  const isBasic = PACKAGE_PRESETS.basic.modules.every(m => enabledSet.has(m)) && 
                  enabledModules.length === PACKAGE_PRESETS.basic.modules.length;
  
  // Check Medium
  const mediumModules = new Set(PACKAGE_PRESETS.medium.modules);
  const isMedium = PACKAGE_PRESETS.medium.modules.every(m => enabledSet.has(m)) && 
                   enabledModules.length === PACKAGE_PRESETS.medium.modules.length;
  
  // Check Premium
  const premiumModules = new Set(PACKAGE_PRESETS.premium.modules);
  const isPremium = PACKAGE_PRESETS.premium.modules.every(m => enabledSet.has(m)) && 
                    enabledModules.length === PACKAGE_PRESETS.premium.modules.length;
  
  if (isPremium) return 'premium';
  if (isMedium) return 'medium';
  if (isBasic) return 'basic';
  return 'custom';
}

function getPackageBadge(enabledModules) {
  const activePackage = getActivePackage(enabledModules);
  if (activePackage === 'custom') {
    return { label: 'Mode Custom', color: 'bg-slate-100 text-slate-800' };
  }
  return { 
    label: PACKAGE_PRESETS[activePackage].badge, 
    color: PACKAGE_PRESETS[activePackage].badgeColor 
  };
}

export default function ManajemenModulAdmin() {
  const { user, isLoadingAuth } = useAuth();
  const { canAccess, group, loading, terdaftar, alasan } = useAccessPermissions();
  const [enabledModules, setEnabledModules] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [saved, setSaved] = useState(false);
  
  // Client management state
  const [clients, setClients] = useState([]);
  const [selectedAppId, setSelectedAppId] = useState(null);
  const [isLoadingClients, setIsLoadingClients] = useState(true);
  const [showAddClientDialog, setShowAddClientDialog] = useState(false);
  const [newClientAppId, setNewClientAppId] = useState('');
  const [newClientNamaDesa, setNewClientNamaDesa] = useState('');
  const [isCreatingClient, setIsCreatingClient] = useState(false);

  // Check if current user is super admin using canonical group code SU - match Layout.jsx logic
  const isSuperAdmin = user?.grup_kode === GROUP_CODES.SU || user?.role_level === ROLE_LEVELS.SUPER_ADMIN || user?.email === SUPER_ADMIN_CREDENTIALS.email;

  // Initialize current app_id on mount
  useEffect(() => {
    const currentAppId = getCurrentAppId();
    setSelectedAppId(currentAppId);
  }, []);

  // Load clients from WebsiteSetting table
  const loadClients = useCallback(async () => {
    setIsLoadingClients(true);
    try {
      if (typeof window !== 'undefined' && window.__SUPABASE_CONFIGURED__) {
        const entity = createSupabaseEntity('WebsiteSetting');
        const list = await entity.list('-updated_date', 100);
        const transformed = list.map(item => ({
          app_id: item.data?.app_id || item.app_id || 'default',
          nama_desa: item.data?.nama_desa || item.nama_desa || 'Default',
          active_modules: item.data?.active_modules || item.active_modules || Object.keys(ALL_MODULES),
          paket: item.data?.paket || item.paket || 'premium',
          id: item.id,
        }));
        
        // Ensure default and tagogapu exist
        const existingAppIds = new Set(transformed.map(c => c.app_id));
        if (!existingAppIds.has('default')) {
          transformed.unshift({
            app_id: 'default',
            nama_desa: 'Default (Semua Klien)',
            active_modules: Object.keys(ALL_MODULES),
            paket: 'premium',
            id: 'default',
          });
        }
        if (!existingAppIds.has('tagogapu')) {
          transformed.push({
            app_id: 'tagogapu',
            nama_desa: 'Desa Tagog Apu',
            active_modules: Object.keys(ALL_MODULES),
            paket: 'premium',
            id: 'tagogapu',
          });
        }
        
        setClients(transformed);
        
        // Auto-select current app_id if in list, otherwise first
        const currentAppId = getCurrentAppId();
        const found = transformed.find(c => c.app_id === currentAppId);
        setSelectedAppId(found ? found.app_id : transformed[0]?.app_id || 'default');
      } else {
        // Fallback for local development
        const defaultClients = [
          { app_id: 'default', nama_desa: 'Default (Semua Klien)', active_modules: Object.keys(ALL_MODULES), paket: 'premium', id: 'default' },
          { app_id: 'tagogapu', nama_desa: 'Desa Tagog Apu', active_modules: Object.keys(ALL_MODULES), paket: 'premium', id: 'tagogapu' },
        ];
        setClients(defaultClients);
        setSelectedAppId(getCurrentAppId());
      }
    } catch (e) {
      console.error('Failed to load clients:', e);
      const defaultClients = [
        { app_id: 'default', nama_desa: 'Default (Semua Klien)', active_modules: Object.keys(ALL_MODULES), paket: 'premium', id: 'default' },
        { app_id: 'tagogapu', nama_desa: 'Desa Tagog Apu', active_modules: Object.keys(ALL_MODULES), paket: 'premium', id: 'tagogapu' },
      ];
      setClients(defaultClients);
      setSelectedAppId(getCurrentAppId());
    } finally {
      setIsLoadingClients(false);
    }
  }, []);

  // Load enabled modules for selected app_id
  const loadEnabledModules = useCallback(async (appId) => {
    setIsLoading(true);
    try {
      if (typeof window !== 'undefined' && window.__SUPABASE_CONFIGURED__) {
        const entity = createSupabaseEntity('WebsiteSetting');
        const list = await entity.filter({ app_id: appId }, { limit: 1 });
        if (list.items.length > 0) {
          const setting = list.items[0];
          const modules = setting.data?.active_modules || setting.active_modules || Object.keys(ALL_MODULES);
          setEnabledModules(modules);
          localStorage.setItem('simdesta_enabled_modules', JSON.stringify(modules));
        } else {
          // Default to all modules
          setEnabledModules(Object.keys(ALL_MODULES));
          localStorage.setItem('simdesta_enabled_modules', JSON.stringify(Object.keys(ALL_MODULES)));
        }
      } else {
        // Fallback to localStorage
        const stored = localStorage.getItem('simdesta_enabled_modules');
        if (stored) {
          try {
            setEnabledModules(JSON.parse(stored));
          } catch {
            setEnabledModules(Object.keys(ALL_MODULES));
          }
        } else {
          setEnabledModules(Object.keys(ALL_MODULES));
        }
      }
    } catch (e) {
      console.error('Failed to load enabled modules:', e);
      const stored = localStorage.getItem('simdesta_enabled_modules');
      if (stored) {
        try {
          setEnabledModules(JSON.parse(stored));
        } catch {
          setEnabledModules(Object.keys(ALL_MODULES));
        }
      } else {
        setEnabledModules(Object.keys(ALL_MODULES));
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Load clients on mount
  useEffect(() => {
    loadClients();
  }, [loadClients]);

  // Load enabled modules when selected app_id changes
  useEffect(() => {
    if (selectedAppId) {
      loadEnabledModules(selectedAppId);
    }
  }, [selectedAppId, loadEnabledModules]);

  const handleToggle = (moduleId) => {
    setEnabledModules(prev => {
      const idx = prev.indexOf(moduleId);
      if (idx === -1) {
        // Add module
        return [...prev, moduleId];
      } else {
        // Remove module - prevent disabling dashboard
        if (moduleId === 'dashboard') {
          toast({
            title: 'Tidak Dapat Menonaktifkan Dashboard',
            description: 'Dashboard adalah modul wajib dan tidak bisa dinonaktifkan.',
            variant: 'destructive',
          });
          return prev;
        }
        return prev.filter(id => id !== moduleId);
      }
    });
  };

  const handleSave = async () => {
    if (!selectedAppId) return;
    
    setSaved(true);
    try {
      if (typeof window !== 'undefined' && window.__SUPABASE_CONFIGURED__) {
        const entity = createSupabaseEntity('WebsiteSetting');
        // Find existing setting for this app_id
        const list = await entity.filter({ app_id: selectedAppId }, { limit: 1 });
        
        const activePackage = getActivePackage(enabledModules);
        const client = clients.find(c => c.app_id === selectedAppId);
        const namaDesa = client?.nama_desa || (selectedAppId === 'default' ? 'Default (Semua Klien)' : selectedAppId);
        
        const payload = {
          app_id: selectedAppId,
          nama_desa: namaDesa,
          active_modules: enabledModules,
          paket: activePackage,
        };
        
        let result;
        if (list.items.length > 0) {
          result = await entity.update(list.items[0].id, payload);
        } else {
          result = await entity.create(payload);
        }
        if (result.error) throw result.error;
      }
      
      localStorage.setItem('simdesta_enabled_modules', JSON.stringify(enabledModules));
      
      toast({
        title: 'Pengaturan Tersimpan',
        description: `Modul aplikasi untuk ${clients.find(c => c.app_id === selectedAppId)?.nama_desa || selectedAppId} telah diperbarui.`,
        variant: 'default',
      });
      
      // Reload clients to get updated package
      loadClients();
    } catch (e) {
      console.error('Failed to save:', e);
      toast({
        title: 'Gagal Menyimpan',
        description: 'Terjadi kesalahan saat menyimpan ke database.',
        variant: 'destructive',
      });
    } finally {
      setSaved(false);
    }
  };

  const applyPreset = async (presetKey) => {
    if (!selectedAppId) return;
    
    const preset = PACKAGE_PRESETS[presetKey];
    if (!preset) return;
    
    setEnabledModules(preset.modules);
    
    // Auto-save
    try {
      if (typeof window !== 'undefined' && window.__SUPABASE_CONFIGURED__) {
        const entity = createSupabaseEntity('WebsiteSetting');
        const list = await entity.filter({ app_id: selectedAppId }, { limit: 1 });
        
        const client = clients.find(c => c.app_id === selectedAppId);
        const namaDesa = client?.nama_desa || (selectedAppId === 'default' ? 'Default (Semua Klien)' : selectedAppId);
        
        const payload = {
          app_id: selectedAppId,
          nama_desa: namaDesa,
          active_modules: preset.modules,
          paket: presetKey,
        };
        
        if (list.items.length > 0) {
          await entity.update(list.items[0].id, payload);
        } else {
          await entity.create(payload);
        }
      }
      
      localStorage.setItem('simdesta_enabled_modules', JSON.stringify(preset.modules));
      
      toast({
        title: `Preset ${preset.name} Diterapkan`,
        description: `Semua modul ${preset.name.toLowerCase()} telah diaktifkan dan disimpan.`,
        variant: 'default',
      });
      
      loadClients();
    } catch (e) {
      console.error('Failed to apply preset:', e);
      toast({
        title: 'Gagal Menerapkan Preset',
        description: 'Terjadi kesalahan saat menyimpan ke database.',
        variant: 'destructive',
      });
    }
  };

  const handleCreateClient = async () => {
    if (!newClientAppId.trim() || !newClientNamaDesa.trim()) {
      toast({
        title: 'Input Tidak Lengkap',
        description: 'App ID dan Nama Desa wajib diisi.',
        variant: 'destructive',
      });
      return;
    }
    
    // Validate app_id format (lowercase, alphanumeric, hyphen)
    if (!/^[a-z0-9-]+$/.test(newClientAppId)) {
      toast({
        title: 'Format App ID Tidak Valid',
        description: 'App ID hanya boleh berisi huruf kecil, angka, dan tanda hubung (-).',
        variant: 'destructive',
      });
      return;
    }
    
    // Check if already exists
    if (clients.some(c => c.app_id === newClientAppId)) {
      toast({
        title: 'App ID Sudah Ada',
        description: 'App ID ini sudah digunakan. Gunakan App ID yang berbeda.',
        variant: 'destructive',
      });
      return;
    }
    
    setIsCreatingClient(true);
    try {
      if (typeof window !== 'undefined' && window.__SUPABASE_CONFIGURED__) {
        const entity = createSupabaseEntity('WebsiteSetting');
        const payload = {
          app_id: newClientAppId,
          nama_desa: newClientNamaDesa,
          active_modules: Object.keys(ALL_MODULES), // Default all modules active
          paket: 'premium',
        };
        await entity.create(payload);
      }
      
      toast({
        title: 'Klien Baru Dibuat',
        description: `${newClientNamaDesa} (${newClientAppId}) telah ditambahkan.`,
        variant: 'default',
      });
      
      setShowAddClientDialog(false);
      setNewClientAppId('');
      setNewClientNamaDesa('');
      loadClients();
    } catch (e) {
      console.error('Failed to create client:', e);
      toast({
        title: 'Gagal Membuat Klien',
        description: 'Terjadi kesalahan saat menyimpan ke database.',
        variant: 'destructive',
      });
    } finally {
      setIsCreatingClient(false);
    }
  };

  const currentPackage = getActivePackage(enabledModules);
  const packageBadge = getPackageBadge(enabledModules);

  if (isLoading || isLoadingAuth) {
    return (
      <div className="p-6 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isSuperAdmin) {
    return (
      <div className="p-6 text-center">
        <AlertCircle className="w-12 h-12 text-destructive mx-auto mb-4" />
        <h2 className="text-xl font-bold text-foreground mb-2">Akses Ditolak</h2>
        <p className="text-muted-foreground">Halaman ini hanya dapat diakses oleh Super Admin.</p>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold">Manajemen Klien</h2>
        <Button onClick={handleSave} variant={saved ? 'secondary' : 'default'} disabled={saved || isLoading}>
          {saved ? (
            <>
              <CheckCircle2 className="w-4 h-4 mr-2" />
              Tersimpan
            </>
          ) : (
            <>
              <Save className="w-4 h-4 mr-2" />
              Simpan Perubahan
            </>
          )}
        </Button>
      </div>
      
      <p className="text-muted-foreground mb-6 max-w-2xl">
        Kelola daftar instansi klien desa (App ID), pilihan paket layanan (Basic, Medium, Premium, atau Custom), serta aktivasi modul untuk masing-masing klien. Modul yang dinonaktifkan otomatis disembunyikan dari panel admin perangkat desa, portal publik warga, dan diblokir dari akses URL langsung.
      </p>

      {/* Client Control & Package Preset Panel */}
      <div className="mb-6 p-4 bg-card border border-border rounded-xl">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-4">
          <h3 className="font-semibold text-lg flex items-center gap-2">
            <Settings className="w-5 h-5" />
            Pilih Klien & Paket Layanan
          </h3>
          <div className="flex items-center gap-2">
            <Label htmlFor="app-id-select" className="text-sm font-medium">Pilih Klien / App ID:</Label>
            <Select value={selectedAppId} onValueChange={setSelectedAppId} disabled={isLoadingClients}>
              <SelectTrigger id="app-id-select" className="w-[250px]">
                <SelectValue placeholder="Memuat klien..." />
              </SelectTrigger>
              <SelectContent>
                {isLoadingClients ? (
                  <SelectItem value="" disabled>Memuat daftar klien...</SelectItem>
                ) : (
                  clients.map(client => (
                    <SelectItem key={client.app_id} value={client.app_id}>
                      {client.nama_desa} ({client.app_id})
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setShowAddClientDialog(true)}
              className="h-9"
            >
              <Plus className="w-4 h-4 mr-1" />
              Tambah App ID Baru
            </Button>
          </div>
        </div>
        
        {/* Package Preset Buttons */}
        <div className="flex flex-wrap gap-3">
          <Button
            variant="outline"
            onClick={() => applyPreset('premium')}
            className="flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            Aktifkan Semua Modul (Paket Premium)
          </Button>
          {Object.entries(PACKAGE_PRESETS).map(([key, preset]) => {
            const Icon = preset.icon;
            const isActive = currentPackage === key;
            return (
              <Button
                key={key}
                variant={isActive ? 'default' : 'outline'}
                onClick={() => applyPreset(key)}
                className={`flex items-center gap-2 ${isActive ? 'shadow-md' : ''}`}
              >
                <Icon className="w-4 h-4" />
                {preset.name}
                <span className={`px-2 py-0.5 text-xs rounded-full ${preset.badgeColor}`}>
                  {preset.badge}
                </span>
              </Button>
            );
          })}
          <Button
            variant={currentPackage === 'custom' ? 'default' : 'outline'}
            className="flex items-center gap-2"
          >
            <span className="px-2 py-0.5 text-xs rounded-full bg-slate-100 text-slate-800">
              Mode Custom
            </span>
          </Button>
        </div>
        
        {/* Active Package Badge */}
        <div className="mt-4 flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
          <span className="text-sm text-muted-foreground">Paket Aktif:</span>
          <span className={`px-3 py-1 text-sm font-medium rounded-full ${packageBadge.color}`}>
            {packageBadge.label}
          </span>
          {currentPackage === 'custom' && (
            <span className="text-xs text-muted-foreground">
              Kombinasi modul manual (tidak sesuai preset standar)
            </span>
          )}
        </div>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-48">Modul</TableHead>
            <TableHead>Deskripsi</TableHead>
            <TableHead className="w-32 text-center">Status</TableHead>
            <TableHead className="w-24" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {Object.entries(ALL_MODULES).map(([key, name]) => {
            const isEnabled = enabledModules.includes(key);
            const isDashboard = key === 'dashboard';
            return (
              <TableRow key={key} className="border-b hover:bg-primary/5">
                <TableCell className="font-medium">
                  {name}
                </TableCell>
                <TableCell className="text-muted-foreground text-sm">
                  {moduleDescriptions[key]}
                </TableCell>
                <TableCell className="text-center">
                  <Switch
                    checked={isEnabled}
                    onCheckedChange={() => handleToggle(key)}
                    disabled={isDashboard}
                    aria-label={isEnabled ? `Nonaktifkan ${name}` : `Aktifkan ${name}`}
                  />
                </TableCell>
                <TableCell className="text-center text-xs text-muted-foreground">
                  {isDashboard && <span className="text-primary">Wajib</span>}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <div className="mt-6 flex gap-4">
        <Button 
          variant="outline"
          onClick={() => {
            const allIds = Object.keys(ALL_MODULES).filter(id => id !== 'dashboard');
            if (enabledModules.filter(id => id !== 'dashboard').length === allIds.length) {
              setEnabledModules(['dashboard']);
            } else {
              setEnabledModules([...new Set([...enabledModules, ...allIds])]);
            }
          }}
        >
          {enabledModules.filter(id => id !== 'dashboard').length === Object.keys(ALL_MODULES).length - 1 
            ? 'Nonaktifkan Semua (Kecuali Dashboard)' 
            : 'Aktifkan Semua Modul'}
        </Button>
      </div>

      {/* Add Client Dialog */}
      <Dialog open={showAddClientDialog} onOpenChange={setShowAddClientDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Tambah App ID Klien Baru</DialogTitle>
            <DialogDescription>
              Buat konfigurasi baru untuk klien desa. App ID akan digunakan sebagai identifier unik (subdomain).
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="app_id">App ID *</Label>
              <Input
                id="app_id"
                placeholder="contoh: desa-mandalasari"
                value={newClientAppId}
                onChange={(e) => setNewClientAppId(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                disabled={isCreatingClient}
              />
              <p className="text-xs text-muted-foreground">
                Hanya huruf kecil, angka, dan tanda hubung (-). Contoh: desa-mandalasari, tagogapu
              </p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="nama_desa">Nama Desa *</Label>
              <Input
                id="nama_desa"
                placeholder="Desa Mandalasari"
                value={newClientNamaDesa}
                onChange={(e) => setNewClientNamaDesa(e.target.value)}
                disabled={isCreatingClient}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAddClientDialog(false)} disabled={isCreatingClient}>
              Batal
            </Button>
            <Button onClick={handleCreateClient} disabled={isCreatingClient}>
              {isCreatingClient ? 'Membuat...' : 'Buat Klien'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}