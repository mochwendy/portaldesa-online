import { supabase } from '@/lib/supabaseClient';
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth, ROLE_LEVELS, SUPER_ADMIN_CREDENTIALS, GROUP_CODES } from '@/lib/AuthContext';
import useAccessPermissions from '@/hooks/useAccessPermissions';
import { Button } from '@/components/ui/button';
import { Table, TableHeader, TableRow, TableCell, TableBody, TableHead } from '@/components/ui/table';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/components/ui/use-toast';
import { Loader2, Save, AlertCircle, CheckCircle2, Package, Plus, Settings, Crown, Sparkles, BookOpen, Search, Globe, Link2, ExternalLink, Crown as CrownIcon } from 'lucide-react';
import { createSupabaseEntity, supabaseKelolaAkunAkses, transformRow } from '@/api/supabaseAdapter';
import { getCurrentAppId, generateSubdomain, getSaasUrl, getCustomDomainUrl, resolveTenantFromHost } from '@/lib/tenantConfig';
import { fetchSettings, setSettingsCache } from '@/lib/websiteSettings';
import MasterDesaReferensiDialog from '@/components/admin/MasterDesaReferensiDialog';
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
import { listSaasLeads, updateSaasLeadStatus } from '@/lib/saasLeads';
import PACKAGE_PRESETS from '@/config/packagePresets';
import { Image } from '@/components/ui/image';

const ALL_MODULES = {
  dashboard: 'Dashboard',
  penduduk: 'Data Penduduk',
  surat: 'Layanan SUKET',
  pembangunan: 'Usulan Pembangunan',
  realisasi: 'Realisasi Pembangunan',
  apbdes: 'Transparansi APBDes',
  umkm: 'UMKM & BUMDes',
  bansos: 'Manajemen Bantuan Sosial (Bansos)',
  aset_desa: 'Inventarisasi Aset & Tanah Kas Desa',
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

const MODULE_CATEGORIES = [
  { title: 'Menu Utama', keys: ['dashboard'] },
  { title: 'Pelayanan & Kependudukan', keys: ['penduduk', 'surat', 'aspirasi', 'kontak_darurat'] },
  { title: 'Keuangan, Pembangunan & Aset', keys: ['apbdes', 'pembangunan', 'realisasi', 'aset_desa'] },
  { title: 'Kesejahteraan / Kesra', keys: ['bansos', 'umkm'] },
  { title: 'Kelembagaan', keys: ['profil', 'perangkat', 'berita', 'pengumuman'] },
  { title: 'Pengaturan Sistem', keys: ['menu_portal', 'website', 'integrasi'] },
  { title: 'Pengaturan Pengguna', keys: ['pengguna_grup', 'pengguna_akun'] },
];

const moduleDescriptions = {
  dashboard: '[PIC: Kades & Sekdes] Ringkasan eksekutif, indikator kinerja & monitoring desa',
  penduduk: '[PIC: Kasi Pemerintahan & Kadus] Satu data kependudukan, KK & mutasi warga',
  surat: '[PIC: Kasi Pelayanan & Sekdes] Pelayanan SUKET digital ber-QR & arsip surat',
  pembangunan: '[PIC: Kasi Kesejahteraan & Kadus] Musdus, RKPDes & usulan proyek desa',
  realisasi: '[PIC: Kasi Kesejahteraan & TPK] Progres fisik & dokumentasi pembangunan',
  apbdes: '[PIC: Kaur Keuangan & Sekdes] Publikasi APBDes & realisasi anggaran real-time',
  umkm: '[PIC: Kasi Pelayanan & Pengurus BUMDes] Katalog produk UMKM & unit usaha desa',
  bansos: '[PIC: Kasi Kesejahteraan & Kadus] Verifikasi KPM & penyaluran bantuan sosial',
  aset_desa: '[PIC: Kaur Umum & Tata Usaha] Inventarisasi aset desa & tanah kas desa',
  berita: '[PIC: Operator & Admin Desa] Publikasi berita kegiatan & informasi desa',
  perangkat: '[PIC: Kaur Umum & Sekdes] Struktur SOTK & profil perangkat desa',
  pengumuman: '[PIC: Sekdes & Operator Desa] Pengumuman resmi & edaran pemerintah desa',
  aspirasi: '[PIC: Sekdes & Seluruh Kasi] Kanal aduan, masukan & tindak lanjut warga',
  integrasi: 'Integrasi dengan sistem eksternal',
  menu_portal: 'Pengaturan menu navigasi portal',
  profil: 'Profil dan identitas desa',
  website: 'Konfigurasi tampilan aplikasi',
  pengguna_grup: 'Pengelolaan grup dan hak akses pengguna',
  pengguna_akun: 'Pengelolaan akun pengguna',
  kontak_darurat: 'Nomor darurat desa (Ambulans, Bhabinkamtibmas, ds.)',
};


function getActivePackage(enabledModules) {
  const enabledSet = new Set(enabledModules);
  
  const isBasic = (PACKAGE_PRESETS.starter?.modules || []).every(m => enabledSet.has(m)) && 
                  enabledModules.length === (PACKAGE_PRESETS.starter?.modules || []).length;
  
  const isMedium = (PACKAGE_PRESETS.reguler?.modules || []).every(m => enabledSet.has(m)) && 
                   enabledModules.length === (PACKAGE_PRESETS.reguler?.modules || []).length;
  
  const isPremium = (PACKAGE_PRESETS.premium?.modules || []).every(m => enabledSet.has(m)) && 
                    enabledModules.length === (PACKAGE_PRESETS.premium?.modules || []).length;
  
  if (isPremium) return 'premium';
  if (isMedium) return 'reguler';
  if (isBasic) return 'starter';
  return 'custom';
}

function getPackageBadge(enabledModules) {
  const activePackage = getActivePackage(enabledModules);
  if (activePackage === 'custom') {
    return { label: 'Mode Custom', color: 'bg-slate-100 text-slate-800' };
  }
  return { 
    label: (PACKAGE_PRESETS[activePackage]?.badge || PACKAGE_PRESETS[activePackage]?.label || activePackage), 
    color: (PACKAGE_PRESETS[activePackage]?.badgeColor || 'bg-blue-100 text-blue-800') 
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
const [showCredentialModal, setShowCredentialModal] = useState(false);
const [credentialData, setCredentialData] = useState(null);
const [isGeneratingCredential, setIsGeneratingCredential] = useState(false);
  const [saasLeads, setSaasLeads] = useState([]);
  useEffect(() => { listSaasLeads().then((r) => setSaasLeads(r.data || [])); }, []);
  const [newClientAppId, setNewClientAppId] = useState('');
  const [newClientNamaDesa, setNewClientNamaDesa] = useState('');
  const [newClientSubdomain, setNewClientSubdomain] = useState('');
  const [newClientCustomDomain, setNewClientCustomDomain] = useState('');
  const [isCreatingClient, setIsCreatingClient] = useState(false);
  const [isSavingClientConfig, setIsSavingClientConfig] = useState(false);

  // Master Desa Referensi Dialog state
  const [showReferensiDialog, setShowReferensiDialog] = useState(false);

  // Check if current user is super admin using canonical group code SU - match Layout.jsx logic
  const isSuperAdmin = user?.grup_kode === GROUP_CODES.SU || user?.role_level === ROLE_LEVELS.SUPER_ADMIN || user?.email === SUPER_ADMIN_CREDENTIALS.email;

  // Detect Super User Platform Control Center mode - same logic as Layout.jsx
  const tenantResolution = useMemo(() => resolveTenantFromHost(), []);
  const isSaasMarketingMode = tenantResolution.mode === 'SAAS_MARKETING';
  const isSuperUserControlCenter = isSuperAdmin && isSaasMarketingMode;

  // Initialize current app_id on mount
  useEffect(() => {
    const currentAppId = getCurrentAppId();
    setSelectedAppId(currentAppId);
  }, []);

  // Load clients from WebsiteSetting table
  const loadClients = useCallback(async (forcedAppId = null) => {
    setIsLoadingClients(true);
    try {
      const { data: rawRows, error } = await supabase
        .from('WebsiteSetting')
        .select('*')
        .order('updated_at', { ascending: false });

      if (error) throw error;

      const list = (rawRows || []).map(r => transformRow(r));

      const transformed = (list || [])
        .filter(item => {
          const appId = String(item?.app_id || item?.data?.app_id || '').trim().toLowerCase();
          if (!appId) return false;
          if (appId.startsWith('saas_')) return false;
          if (appId === 'official') return false;
          return true;
        })
        .map(item => {
          const rawData = item.data || {};
          const appId = item.app_id || rawData.app_id || 'default';
          const namaDesa = item.nama_desa || rawData.nama_desa || (appId === 'default' ? 'Default (Semua Klien)' : appId);
          const activeModules = item.active_modules || rawData.active_modules || Object.keys(ALL_MODULES);
          const paket = item.paket || rawData.paket || 'premium';
          const subdomain = item.subdomain || rawData.subdomain || '';
          const customDomain = item.custom_domain || rawData.custom_domain || '';
          const defaultActive = appId === '3217082005' || appId === 'tagogapu';
          const isActive = item.is_active !== undefined ? item.is_active : (rawData.is_active !== undefined ? rawData.is_active : defaultActive);
          return {
            app_id: appId,
            nama_desa: namaDesa,
            active_modules: activeModules,
            paket: paket,
            id: item.id,
            subdomain: subdomain,
            custom_domain: customDomain,
            is_active: isActive,
            updated_at: item.updated_at
          };
        });

      const TAGOG_ALIASES = new Set(['3217082005', 'default', 'tagogapu']);
      const canonicalMap = new Map();
      transformed.forEach((c) => {
        const rawId = String(c.app_id).trim().toLowerCase();
        const canonical = TAGOG_ALIASES.has(rawId) ? '3217082005' : rawId;
        const prev = canonicalMap.get(canonical);

        if (!prev) {
          canonicalMap.set(canonical, { ...c, app_id: canonical, nama_desa: (canonical === '3217082005' ? (c.nama_desa || 'Desa Tagog Apu') : c.nama_desa) });
        } else {
          const prevUpdated = new Date(prev.updated_at || 0);
          const curUpdated = new Date(c.updated_at || 0);
          if (curUpdated > prevUpdated) {
            canonicalMap.set(canonical, {
              ...prev,
              ...c,
              app_id: canonical,
              id: c.id || prev.id,
              active_modules: c.active_modules || prev.active_modules,
              nama_desa: c.nama_desa || prev.nama_desa,
            });
          }
        }
      });
      const deduped = Array.from(canonicalMap.values());
      setClients(deduped);

      const currentAppId = forcedAppId || getCurrentAppId();
      const found = deduped.find(c => c.app_id === currentAppId);
      if (found) {
        setSelectedAppId(found.app_id);
      } else if (forcedAppId) {
        setSelectedAppId(forcedAppId);
      } else {
        setSelectedAppId(deduped[0]?.app_id || 'default');
      }
    } catch (e) {
      console.error('Failed to load clients:', e);
    } finally {
      setIsLoadingClients(false);
    }
  }, []);

  // Load enabled modules for selected app_id
  const loadEnabledModules = useCallback(async (appId) => {
    setIsLoading(true);
    try {
      const TAGOG_ALIASES = ['3217082005', 'default', 'tagogapu', 'portal-tagogapu', 'simdesta-premium'];
      const normalizedAppId = String(appId || '').trim().toLowerCase();
      const isTagog = TAGOG_ALIASES.includes(normalizedAppId);

      const { data: rawRows, error } = await supabase
        .from('WebsiteSetting')
        .select('*')
        .order('updated_at', { ascending: false });

      if (error) throw error;

      const list = (rawRows || []).map(r => transformRow(r));
      const matching = list.filter(r => {
        const raw = String(r.app_id || r.data?.app_id || '').trim().toLowerCase();
        if (isTagog) {
          return TAGOG_ALIASES.includes(raw) || raw === normalizedAppId;
        } else {
          return raw === normalizedAppId;
        }
      }).sort((a, b) => new Date(b.updated_at || 0) - new Date(a.updated_at || 0));

      let modules = Object.keys(ALL_MODULES);
      if (matching.length > 0) {
        // Locate corresponding raw Supabase row before transformRow
      const chosenTransformed = matching.length > 0 ? matching[0] : null;
      const chosenRawRow = chosenTransformed
        ? (rawRows || []).find(rr => String(rr.id) === String(chosenTransformed.id))
        : null;
      const chosenRow = matching[0];
      const rawModules = chosenRawRow?.data?.active_modules ?? chosenRawRow?.active_modules ?? null;
        
        // Handle both Array and Object formats (Object format: { moduleName: true/false })
        if (Array.isArray(rawModules) && rawModules.length > 0) {
          modules = rawModules;
        } else if (typeof rawModules === 'object' && rawModules !== null) {
          const active = Object.keys(rawModules).filter(key => rawModules[key] === true || rawModules[key] === 'true');
          modules = active.length > 0 ? active : Object.keys(ALL_MODULES);
        } else {
          modules = Object.keys(ALL_MODULES);
        }
      }
      console.log('[LOAD_MODUL_DEBUG]', { selectedClient: normalizedAppId, matchedRows: matching.map(r => ({ id: r.id, app_id: r.app_id, updated_at: r.updated_at, active_modules: r.active_modules })), chosenRow: matching[0] ? { id: matching[0].id, app_id: matching[0].app_id, updated_at: matching[0].updated_at } : null, loadedModules: modules });
      setEnabledModules(modules);
    } catch (e) {
      console.error('Failed to load enabled modules:', e);
      setEnabledModules(Object.keys(ALL_MODULES));
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Generate random 8-char alphanumeric password
  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    let password = '';
    for (let i = 0; i < 8; i++) {
      password += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return password;
  };

  // Generate slug from nama_desa
  const generateSlug = (namaDesa) => {
    return namaDesa
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_|_$/g, '');
  };

  // Generate admin/demo username
  const generateUsername = (namaDesa, isActive) => {
    const slug = generateSlug(namaDesa);
    return isActive ? `admin_${slug}` : `demo_${slug}`;
  };

  // Check if admin account exists for app_id
  const checkAdminAccountExists = async (appId) => {
    try {
      // Look for admin account with this app_id and ADM group
      const { data, error } = await supabaseKelolaAkunAkses({
        action: 'list',
        filters: { app_id: appId, grup_kode: 'ADM' }
      });
      return data && data.length > 0 ? data[0] : null;
    } catch (e) {
      console.error('Failed to check admin account:', e);
      return null;
    }
  };

  // Generate/save admin account credentials
  const generateAdminCredentials = async (client) => {
    setIsGeneratingCredential(true);
    try {
      const isActive = !!client.is_active;
      const username = generateUsername(client.nama_desa, isActive);
      const password = generatePassword();
      const nama = `Admin Desa ${client.nama_desa}`;
      
      // Save directly to UserAccount table
      const { error } = await supabase.from('UserAccount').upsert({
        app_id: client.app_id,
        username,
        password,
        full_name: nama,
        group_code: 'ADM',
        status: 'active'
      }, { onConflict: 'app_id,username' });

      if (error) throw error;

      const loginOrigin = typeof window !== 'undefined' ? window.location.origin : 'https://kelola-desa.id';
      const fullLoginUrl = `${loginOrigin}/login?app_id=${client.app_id}`;
      
      
      setCredentialData({
        namaDesa: client.nama_desa,
        status: isActive ? 'Aktif (Live)' : 'Demo',
        username,
        password,
        appId: client.app_id,
        loginUrl: fullLoginUrl,
        isExisting: false
      });

      setShowCredentialModal(true);
    } catch (e) {
      console.error('Failed to generate admin credentials:', e);
      toast({
        title: 'Gagal Membuat Akun',
        description: e?.message || 'Terjadi kesalahan saat membuat akun admin.',
        variant: 'destructive',
      });
    } finally {
      setIsGeneratingCredential(false);
    }
  };

  useEffect(() => {
    loadClients(selectedAppId);
  }, [loadClients]);

  useEffect(() => {
    if (selectedAppId) {
      loadEnabledModules(selectedAppId);
    }
  }, [selectedAppId, loadEnabledModules]);

  const handleToggle = (moduleId) => {
    setEnabledModules(prev => {
      const idx = prev.indexOf(moduleId);
      if (idx === -1) {
        return [...prev, moduleId];
      } else {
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

  const saveClientModulesConfig = async (targetAppId, newModules, presetKey = null) => {
    const TAGOG_ALIASES = ['3217082005', 'default', 'tagogapu', 'portal-tagogapu', 'simdesta-premium'];
    const isTagog = TAGOG_ALIASES.includes(String(targetAppId).trim().toLowerCase());
    const targetAppIds = isTagog ? TAGOG_ALIASES : [String(targetAppId).trim().toLowerCase()];

    const activePackage = presetKey || getActivePackage(newModules);
    const client = clients.find(c => c.app_id === targetAppId);
    const namaDesa = client?.nama_desa || (targetAppId === 'default' ? 'Default (Semua Klien)' : (isTagog ? 'Desa Tagog Apu' : targetAppId));
    const subdomain = (client?.subdomain || '').toLowerCase().trim();
    const custom_domain = (client?.custom_domain || '').toLowerCase().trim() || null;

    // 1) Query WebsiteSetting rows directly from Supabase
    const { data: rawRows, error: fetchErr } = await supabase
      .from('WebsiteSetting')
      .select('*');

    if (fetchErr) throw fetchErr;

    const matchingRows = (rawRows || []).filter(row => {
      const appId = String(row.data?.app_id || row.app_id || '').trim().toLowerCase();
      if (!appId) return isTagog;
      return targetAppIds.includes(appId);
    });

    let updatedCount = 0;

    // 2) Update each matching row with merged existing data + new active_modules
    for (const row of matchingRows) {
      const existingData = typeof row.data === 'object' && row.data !== null ? row.data : {};
      const rowAppId = existingData.app_id || row.app_id || targetAppId;
      const mergedData = {
        ...existingData,
        app_id: rowAppId,
        nama_desa: existingData.nama_desa || namaDesa,
        active_modules: newModules,
        paket: activePackage,
        subdomain: existingData.subdomain || subdomain,
        custom_domain: existingData.custom_domain || custom_domain,
        is_active: client?.is_active ?? true,
        updated_at: new Date().toISOString()
      };

      const updatePayload = {
        data: {
          ...(row.data || {}),
          app_id: rowAppId,
          active_modules: newModules,
        },
        updated_at: new Date().toISOString(),
      };
      if (Object.prototype.hasOwnProperty.call(row, 'app_id')) {
        updatePayload.app_id = rowAppId;
      }

      const { data: updResult, error: updErr } = await supabase
        .from('WebsiteSetting')
        .update(updatePayload)
        .eq('id', row.id)
        .select();

      if (updErr) throw updErr;
      if (!updResult || updResult.length === 0) {
        throw new Error('0 rows updated in WebsiteSetting (cek RLS policy / row.id)');
      }
      console.log('[VERIFY_DB_SAVED]', updResult[0]?.id, updResult[0]?.data?.active_modules);
      updatedCount++;
      console.log('[SAVE_MODUL_DEBUG] updated', { rowId: row.id, appId: rowAppId, newModules, res: updResult });
    }

    // If no row found or update failed (0 rows), create record(s) for target app_id
    if (matchingRows.length === 0 || updatedCount === 0) {
      for (const appIdToCreate of targetAppIds) {
        const createPayload = {
          app_id: appIdToCreate,
          nama_desa: appIdToCreate === '3217082005' ? (namaDesa || 'Desa Tagog Apu') : namaDesa,
          active_modules: newModules,
          paket: activePackage,
          subdomain: subdomain,
          custom_domain: custom_domain,
          is_active: client?.is_active ?? true,
          updated_at: new Date().toISOString()
        };
        const newId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `ws-${Date.now()}`;
        const { error: createErr } = await supabase
          .from('WebsiteSetting')
          .insert({ id: newId, data: { ...createPayload, app_id: appIdToCreate, active_modules: newModules }, created_at: new Date().toISOString(), updated_at: new Date().toISOString() });

        if (createErr) throw createErr;
      }
    }

    // 3) Sync to ADM group permissions: force-sync all UserGroups ADM records for target app_id (including Tagog Apu aliases)
    try {
      const groupEntity = createSupabaseEntity('UserGroup');
      const allGroups = await groupEntity.list({ limit: 100 });
      const rawGroups = Array.isArray(allGroups) ? allGroups : (allGroups?.items || []);

      const TAGOG_ALIASES = ['3217082005', 'default', 'tagogapu', 'portal-tagogapu', 'simdesta-premium'];
      const isTagog = TAGOG_ALIASES.includes(String(targetAppId).trim().toLowerCase());
      const targetAppIds = isTagog ? TAGOG_ALIASES : [String(targetAppId).trim().toLowerCase()];

      // Build permissions object: active modules -> true, inactive -> { view: false }
      const newPermissions = {};
      ALL_MODULES && Object.keys(ALL_MODULES).forEach(k => {
        const isActive = (newModules || []).includes(k);
        if (isActive) {
          newPermissions[k] = (k === 'dashboard' || k === 'integrasi' || k === 'menu_portal' || k === 'profil' || k === 'website' || k === 'pengguna_grup' || k === 'pengguna_akun') ? { view: true } : { view: true, create: true, delete: true };
        } else {
          newPermissions[k] = { view: false };
        }
      });

      // Find ALL ADM/KADES groups matching target app_id(s)
      // For Tagog Apu, also include records with null/empty app_id (legacy data)
      const admGroups = rawGroups.filter(g => {
        const kode = String(g.kode || g.data?.kode || '').toUpperCase();
        if (kode !== 'ADM' && kode !== 'KADES') return false;
        const gAppId = String(g.app_id || g.data?.app_id || '').trim().toLowerCase();
        if (!gAppId) {
          // Null/empty app_id: include only when target is Tagog Apu (legacy canonical tenant)
          return isTagog;
        }
        return targetAppIds.includes(gAppId);
      });

      for (const admGroup of admGroups) {
        const updatedData = { ...(admGroup.data || {}), permissions: newPermissions };
        await groupEntity.update(admGroup.id, updatedData);
      }

      // If no ADM group found for Tagog Apu aliases, create one for canonical 3217082005
      if (admGroups.length === 0 && isTagog) {
        const newId = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : `ug-${Date.now()}`;
        await groupEntity.create({
          id: newId, kode: 'ADM', nama: 'Admin Desa',
          deskripsi: 'User Group dengan hak akses sebagai ADMIN desa',
          is_admin: true, required_app_id: true, bawaan_sistem: true,
          permissions: newPermissions, urutan: 2,
          app_id: '3217082005',
        });
      }
    } catch (e) {
      console.error('Failed to sync ADM permissions:', e);
    }
    setEnabledModules(newModules);
    localStorage.setItem('simdesta_enabled_modules', JSON.stringify(newModules));
    setSettingsCache({
      app_id: targetAppId,
      nama_desa: namaDesa,
      active_modules: newModules,
      paket: activePackage,
    });
    // Clear stale localStorage caches for Tagog alias keys when canonical Tagog Apu (3217082005) is saved
    if (targetAppId === '3217082005') {
      ['simdesta_website_settings_default', 'simdesta_website_settings_tagogapu', 'simdesta_website_settings_portal-tagogapu'].forEach(key => {
        try {
          localStorage.removeItem(key);
        } catch {}
      });
    }

    setClients(prev => prev.map(c => {
      if (targetAppIds.includes(c.app_id)) {
        return {
          ...c,
          active_modules: newModules,
          paket: activePackage,
        };
      }
      return c;
    }));

    // Clear stale localStorage cache for this app_id
    if (targetAppId === '3217082005') {
      ['simdesta_enabled_modules', 'simdesta_website_settings_default', 'simdesta_website_settings_tagogapu', 'simdesta_website_settings_portal-tagogapu'].forEach(key => {
        try {
          localStorage.removeItem(key);
        } catch {}
      });
    }
  };

  const handleSave = async () => {
    if (!selectedAppId) return;
    
    setSaved(true);
    try {
      await saveClientModulesConfig(selectedAppId, enabledModules);

      toast({
        title: 'Pengaturan Tersimpan',
        description: `Modul aplikasi untuk ${clients.find(c => c.app_id === selectedAppId)?.nama_desa || selectedAppId} telah diperbarui.`,
        variant: 'default',
      });
    } catch (e) {
      console.error('Failed to save:', e?.message, e?.details, e?.hint, JSON.stringify(e));
      toast({
        title: 'Gagal Menyimpan',
        description: e?.message || 'Gagal menyimpan pengaturan modul',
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
    
    try {
      await saveClientModulesConfig(selectedAppId, preset.modules, presetKey);

      toast({
        title: `Preset ${preset.name} Diterapkan`,
        description: `Semua modul ${preset.name.toLowerCase()} telah diaktifkan dan disimpan.`,
        variant: 'default',
      });
    } catch (e) {
      console.error('Failed to apply preset:', e);
      toast({
        title: 'Gagal Menerapkan Preset',
        description: e?.message || e?.details || 'Terjadi kesalahan saat menyimpan ke database.',
        variant: 'destructive',
      });
    }
  };

  const handleCreateClient = async (overrideData) => {
    const targetAppId = String(overrideData?.appId || overrideData?.kode_desa || newClientAppId || '').trim().toLowerCase();
    const targetNamaDesa = String(overrideData?.namaDesa || overrideData?.nama_desa || newClientNamaDesa || '').trim();
    console.log('[ManajemenKlien] Step 1 Validated:', { targetAppId, targetNamaDesa });

    if (!targetAppId || !targetNamaDesa) {
      console.warn('[ManajemenKlien] Validation failed: empty targetAppId or targetNamaDesa', { targetAppId, targetNamaDesa });
      toast({
        title: 'Input Tidak Lengkap',
        description: 'App ID dan Nama Desa wajib diisi.',
        variant: 'destructive',
      });
      return;
    }

    if (!/^[a-z0-9-]+$/.test(targetAppId)) {
      console.warn('[ManajemenKlien] Validation failed: invalid targetAppId format', { targetAppId });
      toast({
        title: 'Format App ID Tidak Valid',
        description: 'App ID hanya boleh berisi huruf kecil, angka, dan tanda hubung (-).',
        variant: 'destructive',
      });
      return;
    }

    const isOverride = !!overrideData;
    if (!isOverride && clients.some(c => c.app_id === targetAppId)) {
      console.warn('[ManajemenKlien] Validation failed: appId already exists', { targetAppId });
      toast({
        title: 'App ID Sudah Ada',
        description: 'App ID ini sudah digunakan. Gunakan App ID yang berbeda.',
        variant: 'destructive',
      });
      return;
    }

    try {
      const payload = {
        app_id: targetAppId,
        nama_desa: targetNamaDesa,
        active_modules: Object.keys(ALL_MODULES),
        paket: 'premium',
        subdomain: newClientSubdomain || generateSubdomain(targetNamaDesa),
        custom_domain: newClientCustomDomain || '',
      };

      console.log('[ManajemenKlien] Calling entity.create...', payload);

      const entity = createSupabaseEntity('WebsiteSetting');
      const result = await entity.create(payload);

      console.log('[ManajemenKlien] DB Create Response:', result);
      if (result && result.error) {
        throw result.error;
      }

      const newClient = { ...payload, id: result.data?.id || 'temp-' + Date.now() };

      setClients(prev => {
        if (prev.some(c => c.app_id === targetAppId)) return prev;
        return [...prev, newClient];
      });
      setSelectedAppId(targetAppId);
      setEnabledModules(Object.keys(ALL_MODULES));

      toast({
        title: 'Klien Baru Dibuat',
        description: `${targetNamaDesa} (${targetAppId}) telah ditambahkan dan dipilih.`,
        variant: 'default',
      });

      setShowAddClientDialog(false);
      setNewClientAppId('');
      setNewClientNamaDesa('');
      setNewClientSubdomain('');
      setNewClientCustomDomain('');
      setShowReferensiDialog(false);

      loadClients(targetAppId);
    } catch (e) {
      console.error('[ManajemenKlien] Failed to create client:', e);
      toast({
        title: 'Gagal Membuat Klien',
        description: e?.message || 'Terjadi kesalahan saat menyimpan ke database.',
        variant: 'destructive',
      });
    }
  };

  // Callback when user selects a desa from Referensi dialog for a new client
  const handleSelectDesaFromReferensi = (desa) => {
    console.log('[ManajemenKlien] Selected Desa from Referensi:', desa);
    // Pass data directly to handleCreateClient to avoid stale state closure
    handleCreateClient({
      appId: desa.kode_desa,
      namaDesa: `Desa ${desa.nama_desa}`,
      kode_desa: desa.kode_desa,
      nama_desa: desa.nama_desa
    });
  };

  const currentPackage = getActivePackage(enabledModules);
  const packageBadge = getPackageBadge(enabledModules);
  const selectedClient = clients.find(c => c.app_id === selectedAppId);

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
      {/* SIMDESTA Platform Control Center Header */}
      <div className="mb-6 p-4 bg-gradient-to-r from-slate-900 via-blue-900 to-blue-700 rounded-2xl shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-xl bg-white/15 flex items-center justify-center backdrop-blur-sm border border-white/20">
              <Image src="/logo-kelola-desa.png" alt="KELOLA DESA Logo" className="w-10 h-10 object-contain rounded-full" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-extrabold tracking-tight text-white">KELOLA DESA</h1>
              <p className="text-white/80 text-sm md:text-base font-medium">Platform Control Center — Manajemen Klien & Paket</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="default"
              className="gap-2 bg-white text-slate-900 hover:bg-blue-50 font-medium"
              onClick={() => { /* Panduan Kendali Pusat */ }}
            >
              <BookOpen className="w-4 h-4" />
              Panduan Kendali Pusat
            </Button>
            {selectedClient && (
              <a
                href={`http://${selectedClient.subdomain}.localhost:5173`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white/15 text-white font-semibold hover:bg-white/25 transition-colors border border-white/20"
              >
                <ExternalLink className="w-4 h-4" />
                Buka Portal Klien ↗
              </a>
            )}
            <Button onClick={handleSave} variant={saved ? 'secondary' : 'default'} disabled={saved || isLoading} className="bg-white/15 text-white hover:bg-white/25 border-white/20">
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
        </div>
      </div>

      {/* Client List with Preview URLs */}
      <div className="mb-6 p-4 bg-card border border-border rounded-xl">
        <h3 className="font-semibold text-lg flex items-center gap-2 mb-4">
          <Globe className="w-5 h-5" />
          Daftar Klien & Preview URL
        </h3>
        <div className="space-y-3">
          {clients
            .filter(c => c.app_id !== 'default' && !String(c.app_id || '').startsWith('saas_'))
            .map(client => {
              const saasUrl = client.subdomain ? getSaasUrl(client.subdomain) : null;
              const customUrl = client.custom_domain ? getCustomDomainUrl(client.custom_domain) : null;
              const simulationUrl = `${window.location.origin}?app_id=${client.app_id}`;
              
              return (
                <div key={client.app_id} className="p-3 bg-muted/30 rounded-lg border border-border/50">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <Globe className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{client.nama_desa}</p>
                        <p className="text-xs text-muted-foreground">{client.app_id} • {client.paket}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {saasUrl && (
                        <span className="flex items-center gap-1 px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded">
                          <ExternalLink className="w-3 h-3" />
                          SaaS
                        </span>
                      )}
                      {customUrl && (
                        <a href={customUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded hover:bg-blue-200 transition-colors">
                          <Link2 className="w-3 h-3" />
                          Custom
                        </a>
                      )}
                      {client.is_active ? (
                        <span className="text-xs px-2 py-1 rounded bg-green-100 text-green-800 font-semibold">Aktif (Live)</span>
                      ) : (
                        <span className="text-xs px-2 py-1 rounded bg-gray-200 text-gray-700 font-semibold">Non-Aktif (Demo)</span>
                      )}
                      <Switch
                        checked={!!client.is_active}
                        onCheckedChange={async (v) => {
                          setClients(prev => prev.map(c => c.app_id === client.app_id ? { ...c, is_active: v } : c));
                          try {
                            const entity = createSupabaseEntity('WebsiteSetting');
                            if (client.id) await entity.update(client.id, { is_active: v, data: { ...(client.data || {}), is_active: v } });
                          } catch (e) { console.error(e); }
                        }}
                      />
                      <a href={simulationUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 px-2 py-1 text-xs bg-amber-100 text-amber-800 rounded hover:bg-amber-200 transition-colors">
                        <Link2 className="w-3 h-3" />
                        Buka Simulasi
                      </a>
                      <button onClick={() => generateAdminCredentials(client)} disabled={isGeneratingCredential} className="flex items-center gap-1 px-2 py-1 text-xs bg-blue-100 text-blue-800 rounded hover:bg-blue-200 transition-colors">
                        {isGeneratingCredential ? 'Membuat...' : 'Akun Demo'}
                      </button>
                      {client.subdomain && (
                        <span className="text-xs text-muted-foreground font-mono">{client.subdomain}.kelola-desa.id</span>
                      )}
                      {client.custom_domain && (
                        <span className="text-xs text-muted-foreground font-mono">{client.custom_domain}</span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          {clients.filter(c => c.app_id !== 'default').length === 0 && (
            <p className="text-sm text-muted-foreground text-center py-4">
              Belum ada klien desa. Klik "Tambah App ID Baru" untuk menambah klien.
            </p>
          )}
        </div>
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
            <span className="text-sm font-medium">Pilih Klien / App ID:</span>
            <Select value={selectedAppId} onValueChange={setSelectedAppId} disabled={isLoadingClients}>
              <SelectTrigger id="app-id-select" className="w-[250px]">
                <SelectValue placeholder="Memuat klien..." />
              </SelectTrigger>
              <SelectContent>
                {isLoadingClients ? (
                  <SelectItem value="__loading__" disabled>Memuat daftar klien...</SelectItem>
                ) : (
                  clients.map(client => (
                    <SelectItem key={client.app_id} value={client.app_id}>
                      {client.app_id} — {client.nama_desa}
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

        {/* Subdomain & Custom Domain Configuration */}
        <div className="mt-6 p-4 bg-card border border-border rounded-xl">
          <h4 className="font-semibold text-base flex items-center gap-2 mb-4">
            <Globe className="w-5 h-5" />
            Konfigurasi Domain Klien
          </h4>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="subdomain">Subdomain Portal (.kelola-desa.id) *</Label>
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="h-auto p-0 text-xs text-primary"
                  onClick={() => {
                    const client = clients.find(c => c.app_id === selectedAppId);
                    if (client) {
                      setNewClientSubdomain(generateSubdomain(client.app_id || client.nama_desa));
                    }
                  }}
                  disabled={isSavingClientConfig}
                >
                  <Sparkles className="w-3 h-3 mr-1" />
                  Generate dari Kode Desa
                </Button>
              </div>
              <div className="flex items-center gap-2">
                <Input
                  id="subdomain"
                  placeholder="kertamulya"
                  value={selectedClient?.subdomain || ''}
                  onChange={(e) => {
                    const client = clients.find(c => c.app_id === selectedAppId);
                    if (client) {
                      setClients(prev => prev.map(c => 
                        c.app_id === selectedAppId ? { ...c, subdomain: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '') } : c
                      ));
                    }
                  }}
                  disabled={isSavingClientConfig}
                  className="flex-1"
                />
                <span className="text-sm text-muted-foreground whitespace-nowrap">.kelola-desa.id</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Slug unik untuk URL SaaS (.kelola-desa.id). Otomatis dari kode desa (Master ID) atau bisa diketik manual menggunakan nama desa.
              </p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="custom_domain">Custom Domain (.desa.id)</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="custom_domain"
                  placeholder={`${selectedClient?.subdomain || (selectedClient?.nama_desa ? generateSubdomain(selectedClient.nama_desa) : 'namadesa')}.desa.id`}
                  value={selectedClient?.custom_domain || ''}
                  onChange={(e) => {
                    const client = clients.find(c => c.app_id === selectedAppId);
                    if (client) {
                      setClients(prev => prev.map(c => 
                        c.app_id === selectedAppId ? { ...c, custom_domain: e.target.value.toLowerCase().replace(/[^a-z0-9.-]/g, '') } : c
                      ));
                    }
                  }}
                  disabled={isSavingClientConfig}
                  className="flex-1"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Opsional. Format: <code>namadesa.desa.id</code>. Butuh CNAME ke kelola-desa.id di DNS provider.
              </p>
            </div>
          </div>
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
          {MODULE_CATEGORIES.map((cat) => {
            const catKeys = cat.keys.filter((k) => ALL_MODULES[k]);
            const activeInCat = catKeys.filter((k) => enabledModules.includes(k)).length;
            const toggleableKeys = catKeys.filter((k) => k !== 'dashboard');
            const allToggleableOn = toggleableKeys.length > 0 && toggleableKeys.every((k) => enabledModules.includes(k));
            return (
              <React.Fragment key={cat.title}>
                <TableRow className="bg-slate-100/90 hover:bg-slate-100/90 border-y border-slate-200/80">
                  <TableCell colSpan={2} className="py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="w-1.5 h-4 rounded-full bg-blue-600 shrink-0" />
                      <span className="text-xs font-black uppercase tracking-wider text-slate-800">{cat.title}</span>
                      <span className="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-bold text-slate-600">
                        {activeInCat} / {catKeys.length} Aktif
                      </span>
                    </div>
                  </TableCell>
                  <TableCell colSpan={2} className="py-2.5 text-right">
                    {toggleableKeys.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          toggleableKeys.forEach((k) => {
                            const currentlyOn = enabledModules.includes(k);
                            if (allToggleableOn && currentlyOn) handleToggle(k);
                            if (!allToggleableOn && !currentlyOn) handleToggle(k);
                          });
                        }}
                        className="text-[11px] font-bold text-blue-700 hover:text-blue-900 underline-offset-2 hover:underline"
                      >
                        {allToggleableOn ? 'Nonaktifkan Kategori' : 'Aktifkan Kategori'}
                      </button>
                    )}
                  </TableCell>
                </TableRow>
                {catKeys.map((key) => {
                  const name = ALL_MODULES[key];
                  const isEnabled = enabledModules.includes(key);
                  const isDashboard = key === 'dashboard';
                  return (
                    <TableRow key={key} className="border-b hover:bg-primary/5">
                      <TableCell className="font-medium pl-6">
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
              </React.Fragment>
            );
          })}
        </TableBody>
      </Table>


      {/* Add Client Dialog with Autocomplete from Master Desa */}
      <Dialog open={showAddClientDialog} onOpenChange={setShowAddClientDialog}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Tambah App ID Klien Baru</DialogTitle>
            <DialogDescription>
              Buat konfigurasi baru untuk klien desa. Gunakan tombol referensi di bawah untuk memilih dari Master Data Kemendagri resmi.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="app_id">App ID / Kode Desa Kemendagri *</Label>
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  className="h-auto p-0 text-xs text-primary"
                  onClick={() => {
                    setShowAddClientDialog(false);
                    setShowReferensiDialog(true);
                  }}
                >
                  <Search className="w-3 h-3 mr-1" />
                  Cari dari Master Kemendagri
                </Button>
              </div>
              <Input
                id="app_id"
                placeholder="contoh: 3217082005"
                value={newClientAppId}
                onChange={(e) => setNewClientAppId(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                disabled={isCreatingClient}
              />
              <p className="text-xs text-muted-foreground">
                Kode resmi Kemendagri (misal: 3217082005) atau huruf kecil berselancar (-).
              </p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="nama_desa">Nama Desa *</Label>
              <Input
                id="nama_desa"
                placeholder="Desa Tagog Apu"
                value={newClientNamaDesa}
                onChange={(e) => {
                  setNewClientNamaDesa(e.target.value);
                  // Auto-generate subdomain when nama_desa changes
                  setNewClientSubdomain(generateSubdomain(e.target.value));
                }}
                disabled={isCreatingClient}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="subdomain">Subdomain Default *</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="subdomain"
                  placeholder="kertamulya"
                  value={newClientSubdomain}
                  onChange={(e) => setNewClientSubdomain(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                  disabled={isCreatingClient}
                  className="flex-1"
                />
                <span className="text-sm text-muted-foreground whitespace-nowrap">.kelola-desa.id</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Otomatis terisi dari nama desa. Bisa diedit manual (huruf kecil, angka, tanda hubung).
              </p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="custom_domain">Custom Domain (.desa.id)</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="custom_domain"
                  placeholder={`${newClientSubdomain || (newClientNamaDesa ? generateSubdomain(newClientNamaDesa) : 'namadesa')}.desa.id`}
                  value={newClientCustomDomain}
                  onChange={(e) => setNewClientCustomDomain(e.target.value.toLowerCase().replace(/[^a-z0-9.-]/g, ''))}
                  disabled={isCreatingClient}
                  className="flex-1"
                />
              </div>
              <p className="text-xs text-muted-foreground">
                Opsional. Format: <code>namadesa.desa.id</code>. Butuh CNAME ke kelola-desa.id.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setShowAddClientDialog(false)} disabled={isCreatingClient}>
              Batal
            </Button>
            <Button type="button" onClick={handleCreateClient} disabled={isCreatingClient}>
              {isCreatingClient ? 'Membuat...' : 'Buat Klien'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Master Desa Referensi Dialog */}
      <MasterDesaReferensiDialog
        open={showReferensiDialog}
        onOpenChange={setShowReferensiDialog}
        onSelectDesa={handleSelectDesaFromReferensi}
      />

      {/* Credential Modal */}
      <Dialog open={showCredentialModal} onOpenChange={setShowCredentialModal}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Kredensial Akun Admin Desa</DialogTitle>
            <DialogDescription>
              Simpan kredensial ini dengan aman. Password hanya ditampilkan sekali.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="credential_nama">Nama Desa</Label>
              <p className="text-lg font-medium">{credentialData?.namaDesa}</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="credential_status">Status</Label>
              <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                credentialData?.status === 'Aktif (Live)' ? 'bg-green-100 text-green-800' : 'bg-amber-100 text-amber-800'
              }`}>
                {credentialData?.status}
              </span>
            </div>
            <div className="space-y-2">
              <Label htmlFor="credential_login">URL Login Back-Office</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="credential_login"
                  value={credentialData?.loginUrl || ''}
                  readOnly
                  className="flex-1"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    navigator.clipboard.writeText(credentialData?.loginUrl || '');
                    toast({
                      title: 'URL Disalin',
                      description: 'URL login berhasil disalin ke clipboard.',
                      variant: 'default',
                    });
                  }}
                >
                  Salin
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="credential_username">Username</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="credential_username"
                  value={credentialData?.username || ''}
                  readOnly
                  className="flex-1"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    navigator.clipboard.writeText(credentialData?.username || '');
                    toast({
                      title: 'Username Disalin',
                      description: 'Username berhasil disalin ke clipboard.',
                      variant: 'default',
                    });
                  }}
                >
                  Salin
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="credential_password">Kata Sandi</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="credential_password"
                  value={credentialData?.password || ''}
                  type="text"
                  readOnly
                  className="flex-1"
                />
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    navigator.clipboard.writeText(credentialData?.password || '');
                    toast({
                      title: 'Password Disalin',
                      description: 'Password berhasil disalin ke clipboard.',
                      variant: 'default',
                    });
                  }}
                >
                  Salin
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const text = `Halo, berikut kredensial akses admin desa ${credentialData?.namaDesa}:\n\n📍 URL Login: ${credentialData?.loginUrl}\n👤 Username: ${credentialData?.username}\n🔑 Password: ${credentialData?.password}\n\nSilakan simpan dengan aman.`;
                  const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
                  window.open(url, '_blank');
                }}
              >
                Kirim ke WhatsApp
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setShowCredentialModal(false)}>
              Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}