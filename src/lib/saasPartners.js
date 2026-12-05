import { supabase } from '@/lib/supabaseClient';

export async function listSaasPartners() {
  const { data, error } = await supabase
    .from('WebsiteSetting')
    .select('*')
    .eq('data->>app_id', 'saas_partners')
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

export async function findSaasPartnerByLead(leadId) {
  const { data, error } = await supabase
    .from('WebsiteSetting')
    .select('*')
    .eq('data->>app_id', 'saas_partners')
    .eq('data->>source_lead_id', leadId);
  if (error) return { data: null, error };
  if (data && data.length) return { data: { id: data[0].id, ...(data[0].data || {}) }, error: null };
  return { data: null, error: null };
}

export async function findSaasPartnerByEmailOrWa(email, whatsapp) {
  const { data, error } = await supabase
    .from('WebsiteSetting')
    .select('*')
    .eq('data->>app_id', 'saas_partners');
  if (error) return { data: null, error };
  const list = (data || []).map((r) => ({ id: r.id, ...(r.data || {}) }));
  const match = list.find((p) => (email && p.email === email) || (whatsapp && p.whatsapp === whatsapp));
  return { data: match || null, error: null };
}

export async function saveSaasPartner(payload, existingId = null) {
  const record = {
    app_id: 'saas_partners',
    setting_key: 'regional_partner',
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

export async function deleteSaasPartner(id) {
  return await supabase.from('WebsiteSetting').delete().eq('id', id);
}
