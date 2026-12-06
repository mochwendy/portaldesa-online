import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { createSupabaseEntity, fetchCSV, parseCSV } from '@/api/supabaseAdapter';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import GroupFormDialog from '@/components/users/GroupFormDialog';
import GroupPermissionsDialog from '@/components/users/GroupPermissionsDialog';
import {
  Loader2, Plus, Pencil, X, ShieldCheck, ShieldAlert, KeyRound, Info, Shield, Building2, Users, User, RotateCcw,
} from 'lucide-react';
import { ADMIN_MODULES, parsePermissions, countAllowedModules } from '@/lib/adminModules';
import { ROLE_LEVELS, GROUP_CODES, GROUP_HIERARCHY } from '@/lib/AuthContext';
import { useAuth } from '@/lib/AuthContext';

export default function UserGroups() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [permissionGroup, setPermissionGroup] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [syncing, setSyncing] = useState(false);
  
  const navigate = useNavigate();
  const location = useLocation();
  const { isSuperAdmin, user } = useAuth();

  // Route protection: Non-SU users without access to pengguna_grup should be redirected to /admin
  // This ensures the page doesn't render if somehow accessed directly (defense in depth)
  // Note: Layout.jsx also enforces this, but we add it here for extra protection
  // We'll check this after useAccessPermissions loads

  // Normalize group kode: ADMDES -> ADM (canonical Admin Desa kode)
  const normalizeGroupKode = (kode) => {
    if (!kode) return kode;
    const upper = String(kode).trim().toUpperCase();
    if (upper === 'ADMDES') return 'ADM';
    return upper;
  };

  // Get canonical group name from kode
  const getGroupNamaFromKode = (kode) => {
    switch (normalizeGroupKode(kode)) {
      case 'SU': return 'Super Admin';
      case 'ADM':
      case 'KADES': return 'Admin Desa';
      case 'SEKDES': return 'Sekretaris Desa';
      case 'STAF': return 'Staf';
      case 'WARGA': return 'Warga';
      case 'GUEST': return 'Guest';
      default: return '';
    }
  };

  // One-time recovery: fetch UserGroup_export.csv and upsert missing fields for ADM group
  const recoverFromCSV = useCallback(async () => {
    setRecoveryMode(true);
    try {
      const csvText = await fetchCSV('UserGroup_export.csv');
      const csvRows = parseCSV(csvText);
      const admCsv = csvRows.find(r => normalizeGroupKode(r.kode) === 'ADM' || r.kode === 'KADES' || (r.nama && r.nama.includes('Admin Desa')));
      
      if (!admCsv) {
        console.log('No ADM/KADES group found in CSV for recovery');
        return;
      }
      
      // Find existing ADM group in Supabase (using normalized kode)
      const groupEntity = createSupabaseEntity('UserGroup');
      const existingGroups = await groupEntity.filter({ kode: { $in: ['ADM', 'KADES'] } });
      const admGroup = Array.isArray(existingGroups) ? existingGroups.find(g => normalizeGroupKode(g.kode) === 'ADM' || g.kode === 'KADES') 
                          : (existingGroups.items?.find(g => normalizeGroupKode(g.kode) === 'ADM' || g.kode === 'KADES'));
      
      if (admGroup && (!admGroup.nama || !admGroup.kode)) {
        // Update with CSV data to restore missing fields - ensure kode is normalized to ADM
        const payload = {
          nama: admCsv.nama || admGroup.nama,
          kode: normalizeGroupKode(admCsv.kode) || 'ADM',
          deskripsi: admCsv.deskripsi || admGroup.deskripsi,
          is_admin: admCsv.is_admin === 'true' || admGroup.is_admin,
          required_app_id: admCsv.required_app_id === 'true' || admGroup.required_app_id,
          bawaan_sistem: admCsv.bawaan_sistem === 'true' || admGroup.bawaan_sistem,
          permissions: admCsv.permissions ? JSON.parse(admCsv.permissions) : admGroup.permissions,
          urutan: admCsv.urutan ? Number(admCsv.urutan) : admGroup.urutan,
        };
        
        await groupEntity.update(admGroup.id, payload);
        console.log('Recovered ADM group from CSV:', payload);
        // Reload after recovery
        await load();
      }
    } catch (e) {
      console.error('CSV recovery error:', e);
    } finally {
      setRecoveryMode(false);
    }
  }, [normalizeGroupKode]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const groupEntity = createSupabaseEntity('UserGroup');
      const res = await groupEntity.list({ sort: 'urutan', limit: 100 });
      const rawGroups = Array.isArray(res) ? res : [];
      // Normalize kode AND nama for all groups (ADMDES -> ADM, Admin Desa (ADMDES) -> Admin Desa)
      const normalizedGroups = rawGroups.map(g => {
        const kode = normalizeGroupKode(g.kode);
        let nama = g.nama || '';
        if (String(nama).toUpperCase().includes('ADMDES')) {
          nama = getGroupNamaFromKode(kode) || nama.replace(/\(ADMDES\)/gi, '').trim() || 'Admin Desa';
        }
        return {
          ...g,
          kode,
          nama,
        };
      });
      setGroups(normalizedGroups);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  // Auto-recovery on first load if ADM group has missing fields
  useEffect(() => {
    if (!recoveryMode && groups.length > 0) {
      const hasMissingFields = groups.some(g => g.kode === 'ADM' && (!g.nama || !g.kode));
      if (hasMissingFields) {
        recoverFromCSV();
      }
    }
  }, [groups, recoveryMode, recoverFromCSV]);

  const openCreate = () => { setEditing(null); setFormOpen(true); };
  const openEdit = (group) => { setEditing(group); setFormOpen(true); };

  const handleDelete = async (group) => {
    const displayNama = group.nama || `(tanpa nama - ${group.id?.slice(0, 8)})`;
    const confirmed = window.confirm(
      `Hapus grup "${displayNama}"? Pengguna yang masih memakai kode grup ini akan kehilangan hak aksesnya.`,
    );
    if (!confirmed) return;
    setDeletingId(group.id);
    try {
      const groupEntity = createSupabaseEntity('UserGroup');
      await groupEntity.delete(group.id);
      setGroups((prev) => prev.filter((g) => g.id !== group.id));
    } finally {
      setDeletingId(null);
    }
  };

  const syncDefaultPermissions = async () => {
    setSyncing(true);
    try {
      const admModule = ADMIN_MODULES.find(m => m.key === 'pengguna_akun') || ADMIN_MODULES.find(m => m.key === 'pengguna_grup');
      if (!admModule) {
        window.alert('Modul pengguna tidak ditemukan');
        return;
      }

      // Get the ADM group from Supabase (using normalized kode)
      const groupEntity = createSupabaseEntity('UserGroup');
      const existingGroups = await groupEntity.filter({ kode: { $in: ['ADM', 'KADES'] } });
      const admGroup = Array.isArray(existingGroups) ? existingGroups.find(g => normalizeGroupKode(g.kode) === 'ADM' || g.kode === 'KADES') 
                          : (existingGroups.items?.find(g => normalizeGroupKode(g.kode) === 'ADM' || g.kode === 'KADES'));

      if (!admGroup) {
        window.alert('Grup Admin Desa tidak ditemukan di database');
        return;
      }

      // Update with full permissions for ADM group (all modules from CSV)
      const fullPermissions = {
        "dashboard": { "view": true },
        "penduduk": { "view": true, "create": true, "delete": true },
        "surat": { "view": true, "create": true, "delete": true },
        "pembangunan": { "view": true, "create": true, "delete": true },
        "realisasi": { "view": true, "create": true, "delete": true },
        "apbdes": { "view": true, "create": true, "delete": true },
        "umkm": { "view": true, "create": true, "delete": true },
        "bansos": { "view": true, "create": true, "delete": true },
        "aset_desa": { "view": true, "create": true, "delete": true },
        "berita": { "view": true, "create": true, "delete": true },
        "perangkat": { "view": true, "create": true, "delete": true },
        "pengumuman": { "view": true, "create": true, "delete": true },
        "profil": { "view": true, "create": true, "delete": true },
        "aspirasi": { "view": true, "create": true, "delete": true },
        "integrasi": { "view": true },
        "menu_portal": { "view": true },
        "website": { "view": true, "create": true, "delete": true },
        "pengguna_grup": { "view": true, "create": true, "delete": true },
        "pengguna_akun": { "view": true, "create": true, "delete": true }
      };

      const payload = {
        nama: admGroup.nama || 'Admin Desa',
        kode: normalizeGroupKode(admGroup.kode) || 'ADM',
        deskripsi: admGroup.deskripsi || 'User Group dengan hak akses sebagai ADMIN desa, pemegang kebijakan penuh atas operasional SIMDESTA di tingkat desa.',
        is_admin: admGroup.is_admin === 'true' || Boolean(admGroup.is_admin),
        required_app_id: admGroup.required_app_id === 'true' || Boolean(admGroup.required_app_id),
        bawaan_sistem: admGroup.bawaan_sistem === 'true' || Boolean(admGroup.bawaan_sistem),
        permissions: fullPermissions,
        urutan: admGroup.urutan ? Number(admGroup.urutan) : 2,
      };

      await groupEntity.update(admGroup.id, payload);
      window.alert('Izin default berhasil disinkronkan untuk grup Admin Desa');
      await load();
    } catch (e) {
      console.error('Sync permissions error:', e);
      window.alert('Gagal menyinkronkan izin default: ' + (e?.message || 'Kesalahan tidak diketahui'));
    } finally {
      setSyncing(false);
    }
  };

  // Derive role_level from group kode for CSV data that doesn't have role_level field
  const deriveRoleLevel = (group) => {
    // If role_level already exists, use it
    if (group.role_level !== undefined && group.role_level !== null) {
      return group.role_level;
    }
    // Derive from kode using GROUP_HIERARCHY
    const kode = group.kode || '';
    return GROUP_HIERARCHY[kode] || ROLE_LEVELS.OPERATOR;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengaturan Grup Pengguna"
        subtitle="Kelola grup pengguna beserta matriks hak akses modul KELOLA DESA"
      >
        <div className="flex items-center gap-2">
          {recoveryMode && <Loader2 className="w-4 h-4 text-primary animate-spin" />}
          <Button variant="outline" size="sm" onClick={recoverFromCSV} disabled={recoveryMode} title="Pulihkan data Admin Desa dari CSV">
            <RotateCcw className="w-4 h-4 mr-1" /> Pulihkan CSV
          </Button>
          <Button variant="outline" size="sm" onClick={syncDefaultPermissions} disabled={syncing} title="Sinkronkan izin default untuk grup Admin Desa">
            <ShieldCheck className="w-4 h-4 mr-1" /> Sinkronkan Izin
          </Button>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4" /> Tambah Grup
          </Button>
        </div>
      </PageHeader>

      <div className="bg-card rounded-2xl border border-border overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="text-left font-semibold px-4 py-3 w-[30%]">Group Name</th>
                <th className="text-left font-semibold px-4 py-3">Description</th>
                <th className="text-right font-semibold px-4 py-3 whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((group) => {
                const isSuperAdminGroup = group.kode === GROUP_CODES.SU;
                const allowed = isSuperAdminGroup ? ADMIN_MODULES.length : countAllowedModules(parsePermissions(group.permissions), group.kode);
                // Derive role_level from kode if not set (for old CSV data)
                const roleLevel = deriveRoleLevel(group);
                // Fallback for missing nama/kode
                const displayNama = group.nama || `(tanpa nama - ${group.id?.slice(0, 8)})`;
                const displayKode = group.kode || `(tanpa kode)`;
                // Determine role icon and badge based on group kode
                const kode = group.kode || '';
                const getRoleIcon = (kode) => {
                  if (kode === GROUP_CODES.SU) return <Shield className="w-3 h-3" />;
                  if (kode === GROUP_CODES.ADM || kode === GROUP_CODES.KADES) return <Building2 className="w-3 h-3" />;
                  if (kode === GROUP_CODES.SEKDES || kode === GROUP_CODES.STAF) return <Users className="w-3 h-3" />;
                  return <User className="w-3 h-3" />;
                };
                const getRoleBadge = (kode) => {
                  if (kode === GROUP_CODES.SU) return <Badge variant="default" className="bg-primary text-primary-foreground"><Shield className="w-3 h-3 mr-1" />Super Admin</Badge>;
                  if (kode === GROUP_CODES.ADM || kode === GROUP_CODES.KADES) return <Badge variant="secondary"><Building2 className="w-3 h-3 mr-1" />Admin Desa</Badge>;
                  if (kode === GROUP_CODES.SEKDES || kode === GROUP_CODES.STAF) return <Badge variant="outline"><Users className="w-3 h-3 mr-1" />Operator</Badge>;
                  return <Badge variant="outline"><User className="w-3 h-3 mr-1" />Warga</Badge>;
                };
                const isAdminGroup = kode === GROUP_CODES.SU || kode === GROUP_CODES.ADM || kode === GROUP_CODES.KADES;
                return (
                  <tr key={group.id} className="border-t border-border hover:bg-muted/20 align-top">
                    <td className="px-4 py-4">
                      <div className="flex items-start gap-2">
                        <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${isAdminGroup ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}`}>
                          {isAdminGroup ? <ShieldCheck className="w-5 h-5" /> : <ShieldAlert className="w-5 h-5" />}
                        </div>
                        <div>
                          <p className="font-bold text-foreground">{displayNama}</p>
                          <p className="text-xs text-muted-foreground">ID#: {displayKode}</p>
                          <div className="flex flex-wrap items-center gap-1 mt-1.5">
                            {getRoleBadge(kode)}
                            {isAdminGroup && (
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Admin
                              </span>
                            )}
                            {isSuperAdminGroup && (
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                                Full Access (Otomatis)
                              </span>
                            )}
                            {group.required_app_id && (
                              <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                                App ID
                              </span>
                            )}
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-muted text-muted-foreground border border-border">
                              {allowed}/{ADMIN_MODULES.length} modul
                            </span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-muted-foreground leading-relaxed">
                      {group.deskripsi || <span className="italic">Belum ada deskripsi</span>}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2">
                        <Button variant="outline" size="sm" onClick={() => openEdit(group)}>
                          <Pencil className="w-3.5 h-3.5" /> Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDelete(group)}
                          disabled={deletingId === group.id}
                        >
                          {deletingId === group.id
                            ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            : <X className="w-3.5 h-3.5" />}
                          Delete
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => setPermissionGroup(group)}>
                          <KeyRound className="w-3.5 h-3.5" /> Edit Permissions
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {groups.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-12 text-center text-muted-foreground">
                    Belum ada grup pengguna. Tambahkan grup pertama Anda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-card rounded-2xl border border-border p-5">
        <h3 className="font-bold flex items-center gap-2 mb-1">
          <Info className="w-4 h-4 text-primary" /> Catatan Hak Akses
        </h3>
        <p className="text-sm text-muted-foreground">
          Grup <span className="font-semibold text-foreground">Super Admin (SU)</span> otomatis memiliki akses penuh ke semua 18 modul tanpa perlu centang.
          Grup bertanda <span className="font-semibold text-foreground">Admin</span> (level ≥ Admin Desa) memiliki hak akses penuh sesuai centang modul.
          Untuk grup lain, menu pada sidebar admin hanya muncul sesuai centang modul yang diberikan, dan kode grup dipasang
          pada akun pengguna di halaman Pengaturan Akun Pengguna.
        </p>
      </div>

      <GroupFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        group={editing}
        onSaved={load}
      />
      <GroupPermissionsDialog
        open={Boolean(permissionGroup)}
        onOpenChange={(open) => { if (!open) setPermissionGroup(null); }}
        group={permissionGroup}
        onSaved={load}
      />
    </div>
  );
}