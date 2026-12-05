import { supabase } from '@/lib/supabaseClient';

export async function listSaasLicenses() {
  const { data, error } = await supabase
    .from('WebsiteSetting')
    .select('*')
    .eq('data->>app_id', 'saas_licenses')
    .order('id', { ascending: false });

  if (error) return { data: [], error };
  return {
    data: (data || []).map((row) => ({
      id: row.id,
      created_at: row.created_date || row.created_at || row.data?.created_at,
      ...(row.data || {}),
    })),
    error: null,
  };
}

export async function saveSaasLicense(payload, existingId = null) {
  const record = {
    app_id: 'saas_licenses',
    setting_key: 'client_license',
    ...payload,
    updated_at: new Date().toISOString(),
  };

  if (existingId) {
    return await supabase
      .from('WebsiteSetting')
      .update({ data: record })
      .eq('id', existingId)
      .select()
      .single();
  }

  return await supabase
    .from('WebsiteSetting')
    .insert({ id: crypto.randomUUID(), data: record })
    .select()
    .single();
}

export async function deleteSaasLicense(id) {
  return await supabase.from('WebsiteSetting').delete().eq('id', id);
}
