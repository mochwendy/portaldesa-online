import { getCurrentAppId, getTerminologiWilayah } from '@/lib/tenantConfig';
import { getSettingsCache } from '@/lib/websiteSettings';
import React, { useState, useEffect, useCallback } from 'react';
import { createSupabaseEntity } from '@/api/supabaseAdapter';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import MenuPortalFormDialog from '@/components/menu/MenuPortalFormDialog';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Loader2, Plus, Pencil, Trash2, Eye, EyeOff, GripVertical, Menu as MenuIcon, ArrowUp, ArrowDown } from 'lucide-react';

const KATEGORI_LABELS = {
  menu_utama: 'Menu Utama',
  menu_footer: 'Menu Footer',
};

const DEFAULT_PORTAL_MENUS = (isKelurahan = false) => [
  { label: 'Beranda', path: '/', kategori: 'menu_utama', urutan: 1, published: true, is_external: false },
  { label: isKelurahan ? 'Profil Kelurahan' : 'Profil Desa', path: '/profil-desa', kategori: 'menu_utama', urutan: 2, published: true, is_external: false },
  { label: isKelurahan ? 'Perangkat Kelurahan' : 'Perangkat Desa', path: '/perangkat-desa', kategori: 'menu_utama', urutan: 3, published: true, is_external: false },
  { label: 'Berita', path: '/berita', kategori: 'menu_utama', urutan: 4, published: true, is_external: false },
  { label: 'Pengumuman', path: '/pengumuman', kategori: 'menu_utama', urutan: 5, published: true, is_external: false },
  { label: 'Rencana Pembangunan', path: '/rencana-pembangunan', kategori: 'menu_utama', urutan: 6, published: true, is_external: false },
  { label: 'Realisasi Pembangunan', path: '/realisasi-pembangunan', kategori: 'menu_utama', urutan: 7, published: true, is_external: false },
  { label: isKelurahan ? 'Transparansi DPA Kelurahan' : 'Transparansi APBDes', path: '/transparansi-apbdes', kategori: 'menu_utama', urutan: 8, published: true, is_external: false },
  { label: 'Layanan Surat', path: '/layanan-surat', kategori: 'menu_utama', urutan: 9, published: true, is_external: false },
  { label: 'Marketplace UMKM', path: '/marketplace-umkm', kategori: 'menu_utama', urutan: 10, published: true, is_external: false },
  { label: 'Aspirasi Warga', path: '/aspirasi', kategori: 'menu_utama', urutan: 11, published: true, is_external: false },
];

export default function MenuPortalAdmin() {
  const [menus, setMenus] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [seeding, setSeeding] = useState(false);
  const [dragIndex, setDragIndex] = useState(null);
  const [reordering, setReordering] = useState(false);

  const persistOrder = async (nextList) => {
    const normalized = nextList.map((item, idx) => ({ ...item, urutan: idx + 1 }));
    setMenus(normalized);
    setReordering(true);
    try {
      const menuPortalEntity = createSupabaseEntity('MenuPortal');
      for (const item of normalized) {
        await menuPortalEntity.update(item.id, { urutan: item.urutan });
      }
    } catch (e) {
      console.error('Failed to save menu order:', e);
    } finally {
      setReordering(false);
    }
  };

  const handleMoveMenu = async (index, direction) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= menus.length) return;
    const copy = [...menus];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    await persistOrder(copy);
  };

  const handleDropRow = async (dropIdx) => {
    if (dragIndex === null || dragIndex === dropIdx) {
      setDragIndex(null);
      return;
    }
    const copy = [...menus];
    const [dragged] = copy.splice(dragIndex, 1);
    copy.splice(dropIdx, 0, dragged);
    setDragIndex(null);
    await persistOrder(copy);
  };

  const handleSeedDefaultMenus = async () => {
    setSeeding(true);
    try {
      const isKel = getTerminologiWilayah(getCurrentAppId(), getSettingsCache()?.nama_desa).isKelurahan;
      const menuPortalEntity = createSupabaseEntity('MenuPortal');
      const existingPaths = new Set(menus.map((m) => String(m.path || '').trim()));
      const missingItems = DEFAULT_PORTAL_MENUS(isKel).filter((item) => !existingPaths.has(item.path));
      for (const item of missingItems) {
        await menuPortalEntity.create(item);
      }
      await load();
    } catch (e) {
      console.error('Failed to seed default menus:', e);
    } finally {
      setSeeding(false);
    }
  };

  const load = useCallback(async () => {
    try {
      const menuPortalEntity = createSupabaseEntity('MenuPortal');
      const res = await menuPortalEntity.filter({}, { sort: 'urutan', limit: 100 });
      let menus = res.items || [];
      
      setMenus(menus);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleTogglePublish = async (menu) => {
    setTogglingId(menu.id);
    try {
      await createSupabaseEntity('MenuPortal').update(menu.id, { published: !menu.published });
      setMenus((prev) => prev.map((m) => (m.id === menu.id ? { ...m, published: !m.published } : m)));
    } catch (e) {
      console.error(e);
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (menu) => {
    if (!window.confirm(`Hapus menu "${menu.label}"?`)) return;
    setDeletingId(menu.id);
    try {
      await createSupabaseEntity('MenuPortal').delete(menu.id);
      setMenus((prev) => prev.filter((m) => m.id !== menu.id));
    } catch (e) {
      console.error(e);
    } finally {
      setDeletingId(null);
    }
  };

  const openAdd = () => { setEditing(null); setDialogOpen(true); };
  const openEdit = (menu) => { setEditing(menu); setDialogOpen(true); };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  const publishedCount = menus.filter((m) => m.published).length;
  const unpublishedCount = menus.length - publishedCount;

  return (
    <div className="space-y-6">
      <PageHeader title="Pengaturan Menu Portal" subtitle={`Kelola menu navigasi portal publik ${getTerminologiWilayah(getCurrentAppId(), getSettingsCache()?.nama_desa).isKelurahan ? "Kelurahan" : "Smart Desa"} — atur publish/unpublish setiap menu`}>
        <div className="flex items-center gap-2">
          {menus.length < 11 && (
            <Button variant="outline" onClick={handleSeedDefaultMenus} disabled={seeding}>
              {seeding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              {seeding ? 'Melengkapi Menu...' : (menus.length === 0 ? 'Isi Menu Bawaan' : 'Lengkapi Menu Bawaan')}
            </Button>
          )}
          <Button onClick={openAdd}><Plus className="w-4 h-4" /> Tambah Menu</Button>
        </div>
      </PageHeader>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-card rounded-xl border border-border p-4">
          <div className="flex items-center gap-2 mb-1">
            <MenuIcon className="w-4 h-4 text-primary" />
            <span className="text-xs text-muted-foreground">Total Menu</span>
          </div>
          <p className="text-2xl font-extrabold">{menus.length}</p>
        </div>
        <div className="bg-card rounded-xl border border-border p-4">
          <div className="flex items-center gap-2 mb-1">
            <Eye className="w-4 h-4 text-emerald-600" />
            <span className="text-xs text-muted-foreground">Dipublikasi</span>
          </div>
          <p className="text-2xl font-extrabold text-emerald-600">{publishedCount}</p>
        </div>
        <div className="bg-card rounded-xl border border-border p-4">
          <div className="flex items-center gap-2 mb-1">
            <EyeOff className="w-4 h-4 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">Disembunyikan</span>
          </div>
          <p className="text-2xl font-extrabold text-muted-foreground">{unpublishedCount}</p>
        </div>
      </div>

      {/* Table */}
      <div className="bg-card rounded-2xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-muted-foreground">
              <tr>
                <th className="text-left font-medium px-4 py-3 w-10"></th>
                <th className="text-left font-medium px-4 py-3">Label Menu</th>
                <th className="text-left font-medium px-4 py-3">Path / URL</th>
                <th className="text-left font-medium px-4 py-3">Kategori</th>
                <th className="text-center font-medium px-4 py-3">Urutan</th>
                <th className="text-center font-medium px-4 py-3">Status Publish</th>
                <th className="text-right font-medium px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {menus.map((m, idx) => (
                <tr
                  key={m.id}
                  draggable
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => handleDropRow(idx)}
                  className={`border-t border-border hover:bg-muted/30 transition-colors ${dragIndex === idx ? 'opacity-50 bg-primary/5' : ''}`}
                >
                  <td className="px-4 py-3 text-muted-foreground/60 cursor-grab active:cursor-grabbing" title="Seret baris untuk mengubah urutan">
                    <GripVertical className="w-4 h-4" />
                  </td>
                  <td className="px-4 py-3 font-medium">{m.label}</td>
                  <td className="px-4 py-3 text-muted-foreground font-mono text-xs">{m.path}</td>
                  <td className="px-4 py-3">
                    <Badge variant="secondary" className="text-xs">{KATEGORI_LABELS[m.kategori] || m.kategori}</Badge>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="inline-flex items-center gap-1">
                      <span className="text-muted-foreground font-mono text-xs w-5">{idx + 1}</span>
                      <Button variant="ghost" size="icon" className="h-6 w-6" disabled={idx === 0 || reordering} onClick={() => handleMoveMenu(idx, -1)} title="Geser naik">
                        <ArrowUp className="w-3 h-3" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-6 w-6" disabled={idx === menus.length - 1 || reordering} onClick={() => handleMoveMenu(idx, 1)} title="Geser turun">
                        <ArrowDown className="w-3 h-3" />
                      </Button>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-center gap-2">
                      <Switch
                        checked={!!m.published}
                        onCheckedChange={() => handleTogglePublish(m)}
                        disabled={togglingId === m.id}
                      />
                      <span className={`text-xs font-medium whitespace-nowrap ${m.published ? 'text-emerald-600' : 'text-muted-foreground'}`}>
                        {m.published ? 'Publish' : 'Unpublish'}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(m)}>
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(m)} disabled={deletingId === m.id}>
                        {deletingId === m.id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
              {menus.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-muted-foreground">
                    Belum ada menu. Klik "Tambah Menu" untuk mulai.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <MenuPortalFormDialog open={dialogOpen} onOpenChange={setDialogOpen} editingItem={editing} onSaved={load} />
    </div>
  );
}