import React, { useEffect, useState } from 'react';
import { createSupabaseEntity } from '@/api/supabaseAdapter';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/use-toast';
import { Loader2, Save } from 'lucide-react';
import { DEFAULT_SETTINGS, setSettingsCache, syncWithWebsiteSetting, fetchSettings } from '@/lib/websiteSettings';
import { getCurrentAppId } from '@/lib/tenantConfig';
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

  useEffect(() => {
    (async () => {
      try {
        const targetAppId = getCurrentAppId();
        const entity = createSupabaseEntity('WebsiteSetting');
        // Filter by app_id to get the correct tenant settings
        const list = await entity.filter({ app_id: targetAppId }, { limit: 1 });
        if (list.items.length > 0) {
          const setting = list.items[0];
          const data = setting.data || setting;
          setRecordId(setting.id);
          setForm({ ...DEFAULT_SETTINGS, ...data, app_id: targetAppId });
        } else {
          // No settings found for this app_id, initialize with defaults
          setForm({ ...DEFAULT_SETTINGS, app_id: targetAppId });
        }
      } catch (e) {
        console.error('Failed to load settings:', e);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Also sync form when settings are updated externally (e.g., from useWebsiteSettings)
  useEffect(() => {
    fetchSettings(true).then((settings) => {
      if (settings) {
        setForm((prev) => ({ ...prev, ...settings }));
        setRecordId(settings.id || null);
      }
    });
  }, []);

  const onChange = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {};
      const allKeys = new Set([...Object.keys(DEFAULT_SETTINGS), ...Object.keys(form || {})]);
      allKeys.forEach((key) => {
        if (['active_modules', 'paket', 'app_id'].includes(key)) return;
        payload[key] = form[key] ?? '';
      });
      payload.app_id = getCurrentAppId();
      const saved = await syncWithWebsiteSetting(payload);
      const existingCache = await fetchSettings(false, getCurrentAppId());
      const next = { ...DEFAULT_SETTINGS, ...(existingCache || {}), ...saved, active_modules: saved?.active_modules?.length ? saved.active_modules : (existingCache?.active_modules || form?.active_modules || []) };
      setRecordId(saved.id);
      setForm(next);
      setSettingsCache(next);
      toast({ title: 'Pengaturan aplikasi disimpan', description: 'Perubahan langsung tampil di portal smart desa.' });
    } catch (err) {
      toast({ title: 'Gagal menyimpan pengaturan', description: err.message, variant: 'destructive' });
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
      <PageHeader title="Pengaturan Aplikasi" subtitle="Atur tampilan, logo, narasi header, kontak, dan tautan footer portal smart desa">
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