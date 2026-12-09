import { getSettingsCache } from '@/lib/websiteSettings';
import React, { useEffect, useState } from 'react';
import { createSupabaseEntity } from '@/api/supabaseAdapter';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, Save } from 'lucide-react';
import { DEFAULT_SETTINGS, setSettingsCache, syncWithWebsiteSetting, fetchSettings } from '@/lib/websiteSettings';
import { getCurrentAppId, TAGOGAPU_ALIASES, resolveCanonicalAppId, getTerminologiWilayah } from '@/lib/tenantConfig';
import { supabase } from '@/lib/supabaseClient';
import IdentitasTab from '@/components/website/IdentitasTab';
import TampilanTab from '@/components/website/TampilanTab';
import HeaderTab from '@/components/website/HeaderTab';
import FooterTab from '@/components/website/FooterTab';

export default function PengaturanWebsite() {
  const { toast } = useToast();
  const [form, setForm] = useState(DEFAULT_SETTINGS);
  const [recordId, setRecordId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const currentAppId = resolveCanonicalAppId(getCurrentAppId());

  useEffect(() => {
    (async () => {
      try {
        const targetAppId = resolveCanonicalAppId(getCurrentAppId());
        const entity = createSupabaseEntity('WebsiteSetting');
        // Load ALL rows for this tenant, pick the most recently updated one
        const res = await entity.filter({ app_id: targetAppId }, { limit: 100 });
        const rows = (Array.isArray(res) ? res : (res?.items || []))
          .filter((r) => String(r?.app_id || r?.data?.app_id || '').trim() === targetAppId)
          .sort((a, b) => new Date(b.updated_at || 0) - new Date(a.updated_at || 0));
        if (rows.length > 0) {
          const setting = rows[0];
          const data = setting.data || setting;
          setRecordId(setting.id);
          setForm({ ...DEFAULT_SETTINGS, ...data, app_id: targetAppId });
        } else {
          setForm({ ...DEFAULT_SETTINGS, app_id: targetAppId });
        }
      } catch (e) {
        console.error('Failed to load settings:', e);
        toast({ title: 'Gagal memuat pengaturan', description: e.message, variant: 'destructive' });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Also sync form when settings are updated externally (e.g., from useWebsiteSettings)
  useEffect(() => {
    fetchSettings(true, currentAppId).then((settings) => {
      if (settings) {
        setForm((prev) => ({ ...prev, ...settings }));
        setRecordId(settings.id || null);
      }
    });
  }, [currentAppId]);

  const onChange = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleSave = async () => {
    setSaving(true);
    try {
      const currentAppId = resolveCanonicalAppId(getCurrentAppId());
      // Direct supabase calls to ensure exact JSONB filtering and single-source-of-truth for Tagog Apu
      const { data: allRows, error: fetchErr } = await supabase
        .from('WebsiteSetting')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(100);

      if (fetchErr) throw fetchErr;

      const isTagog = TAGOGAPU_ALIASES.includes(currentAppId);
      const rows = (Array.isArray(allRows) ? allRows : []).filter((r) => {
        const rid = String(r?.app_id || r?.data?.app_id || '').trim().toLowerCase();
        return isTagog ? (TAGOGAPU_ALIASES.includes(rid) || !rid) : rid === currentAppId;
      });
      // Prioritize canonical 3217082005 row as the single source of truth
      rows.sort((a, b) => {
        const aId = String(a?.app_id || a?.data?.app_id || '').trim().toLowerCase();
        const bId = String(b?.app_id || b?.data?.app_id || '').trim().toLowerCase();
        if (aId === currentAppId && bId !== currentAppId) return -1;
        if (bId === currentAppId && aId !== currentAppId) return 1;
        return new Date(b.updated_at || 0) - new Date(a.updated_at || 0);
      });

      const payload = {};
      const allKeys = new Set([...Object.keys(DEFAULT_SETTINGS), ...Object.keys(form || {})]);
      allKeys.forEach((key) => {
        if (['active_modules', 'paket', 'app_id'].includes(key)) return;
        payload[key] = form[key] ?? '';
      });
      payload.app_id = currentAppId;
      const existingData = (rows?.[0] && rows?.[0].data && typeof rows?.[0].data === 'object') ? rows?.[0].data : {};
      payload.active_modules = existingData?.active_modules ?? form?.active_modules ?? [];
      const mergedData = {
        ...existingData,
        ...payload,
        app_id: currentAppId,
        updated_at: new Date().toISOString(),
      };

      let saved;
      if (rows.length > 0) {
        // Update existing row
        const { data: updated, error: updErr } = await supabase
          .from('WebsiteSetting')
          .update({ data: mergedData, updated_at: new Date().toISOString() })
          .eq('id', rows[0].id)
          .select()
          .single();
        if (updErr) throw updErr;
        saved = { id: updated.id, ...(updated.data || mergedData) };
      } else {
        // Insert new row
        const newId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `ws-${Date.now()}`;
        const { data: inserted, error: insErr } = await supabase
          .from('WebsiteSetting')
          .insert({ id: newId, data: mergedData })
          .select()
          .single();
        if (insErr) throw insErr;
        saved = { id: inserted.id, ...(inserted.data || mergedData) };
      }

      // Set tenant-specific localStorage key to prevent override by default "KELOLA DESA"
      try {
        localStorage.setItem(`simdesta_website_settings_${currentAppId}`, JSON.stringify(saved));
        sessionStorage.setItem(`simdesta_website_settings_${currentAppId}`, JSON.stringify(saved));
      } catch {}

      const existingCache = await fetchSettings(false, currentAppId);
      const next = { ...DEFAULT_SETTINGS, ...(existingCache || {}), ...saved, active_modules: saved?.active_modules?.length ? saved.active_modules : (existingCache?.active_modules || form?.active_modules || []) };
      setRecordId(saved.id);
      setForm(next);
      setSettingsCache(next);
      toast({ title: 'Pengaturan aplikasi disimpan', description: `Perubahan langsung tampil di ${getTerminologiWilayah(getCurrentAppId(), getSettingsCache()?.nama_desa).isKelurahan ? 'portal kelurahan' : 'portal smart desa'}.` });
    } catch (err) {
      console.error('[SAVE_SETTINGS_ERROR]', err);
      toast({ variant: 'destructive', title: 'Gagal menyimpan', description: err?.message || JSON.stringify(err) });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Pengaturan Aplikasi" subtitle={`Atur tampilan, logo, narasi header, kontak, dan tautan footer ${getTerminologiWilayah(getCurrentAppId(), getSettingsCache()?.nama_desa).isKelurahan ? "portal kelurahan" : "portal smart desa"}`}>
        <Button onClick={handleSave} disabled={saving}>
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          Simpan Pengaturan
        </Button>
      </PageHeader>

      <Tabs defaultValue="identitas" className="mt-6">
        <TabsList className="w-full justify-start overflow-x-auto">
          <TabsTrigger value="identitas">Identitas Instansi</TabsTrigger>
          <TabsTrigger value="header">Header Beranda</TabsTrigger>
          <TabsTrigger value="footer">Footer, Kontak & Tautan</TabsTrigger>
          <TabsTrigger value="tampilan">Tampilan & Warna</TabsTrigger>
        </TabsList>

        <TabsContent value="identitas" className="mt-6">
          <div className="bg-card border border-border rounded-2xl p-5">
            <IdentitasTab form={form} onChange={onChange} />
          </div>
        </TabsContent>

        <TabsContent value="header" className="mt-6">
          <div className="bg-card border border-border rounded-2xl p-5">
            <HeaderTab form={form} onChange={onChange} />
          </div>
        </TabsContent>

        <TabsContent value="footer" className="mt-6">
          <div className="bg-card border border-border rounded-2xl p-5">
            <FooterTab form={form} onChange={onChange} />
          </div>
        </TabsContent>

        <TabsContent value="tampilan" className="mt-6">
          <div className="bg-card border border-border rounded-2xl p-5">
            <TampilanTab form={form} onChange={onChange} />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}