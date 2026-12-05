import { supabase } from '@/lib/supabaseClient';

export async function createSaasLead(payload) {
  const leadData = {
    app_id: 'saas_leads',
    setting_key: 'saas_lead',
    jenis: payload.jenis || 'demo',
    nama: payload.nama || '',
    whatsapp: payload.whatsapp || '',
    wilayah: payload.wilayah || '',
    kode_desa: payload.kode_desa || '',
    nama_desa: payload.nama_desa || '',
    paket: payload.paket || 'medium',
    catatan: payload.catatan || '',
    status: 'Baru',
    created_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('WebsiteSetting')
    .insert({ id: crypto.randomUUID(), data: leadData })
    .select()
    .single();

  if (!error) {
    console.log('[LeadsSync] saved', data?.id || 'ok');
    window.dispatchEvent(new Event('simdesta_saas_leads_updated'));
  }
  return { data, error };
}

export async function listSaasLeads() {
  const { data, error } = await supabase
    .from('WebsiteSetting')
    .select('*')
    .eq('data->>app_id', 'saas_leads')
    .order('id', { ascending: false });

  if (error) return { data: [], error };
  const items = (data || []).map((row) => ({
    id: row.id,
    created_at: row.created_date || row.created_at || row.data?.created_at,
    ...(row.data || {}),
  }));
  return { data: items, error: null };
}

export async function updateSaasLeadStatus(id, currentData, newStatus) {
  const updatedData = { ...currentData, status: newStatus, updated_at: new Date().toISOString() };
  const { data, error } = await supabase
    .from('WebsiteSetting')
    .update({ data: updatedData })
    .eq('id', id)
    .select()
    .single();

  if (!error) {
    window.dispatchEvent(new Event('simdesta_saas_leads_updated'));
  }
  return { data, error };
}
