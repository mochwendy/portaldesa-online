import { supabase } from '@/lib/supabaseClient';
import { SAAS_PACKAGES, SAAS_PATCH_NOTES } from '@/data/saasLandingData';

export const DEFAULT_SAAS_CMS = {
  whatsapp_number: '6281234567890',
  hero_badge: 'Arsitektur Sistem Patuh Regulasi & Standar Tata Kelola Desa Nasional',
  packages: SAAS_PACKAGES,
  patch_notes: SAAS_PATCH_NOTES,
  landing_version: 'gov',
};

export async function getSaasCmsConfig() {
  try {
    const { data, error } = await supabase
      .from('WebsiteSetting')
      .select('*')
      .eq('data->>app_id', 'saas_cms')
      .eq('data->>setting_key', 'landing_config')
      .maybeSingle();

    if (error || !data?.data) {
      return { data: DEFAULT_SAAS_CMS, rowId: null };
    }
    return {
      data: {
        ...DEFAULT_SAAS_CMS,
        ...data.data,
        packages: Array.isArray(data.data.packages) && data.data.packages.length > 0 ? data.data.packages : DEFAULT_SAAS_CMS.packages,
        patch_notes: Array.isArray(data.data.patch_notes) && data.data.patch_notes.length > 0 ? data.data.patch_notes : DEFAULT_SAAS_CMS.patch_notes,
      },
      rowId: data.id,
    };
  } catch {
    return { data: DEFAULT_SAAS_CMS, rowId: null };
  }
}

export async function saveSaasCmsConfig(configPayload, existingRowId = null) {
  const payload = {
    app_id: 'saas_cms',
    setting_key: 'landing_config',
    ...configPayload,
    updated_at: new Date().toISOString(),
  };

  if (existingRowId) {
    return await supabase
      .from('WebsiteSetting')
      .update({ data: payload })
      .eq('id', existingRowId)
      .select()
      .single();
  }

  return await supabase
    .from('WebsiteSetting')
    .insert({ id: crypto.randomUUID(), data: payload })
    .select()
    .single();
}

export function getLandingPageVersion(config) {
  if (!config) config = DEFAULT_SAAS_CMS;
  return config.landing_version || 'gov';
}
