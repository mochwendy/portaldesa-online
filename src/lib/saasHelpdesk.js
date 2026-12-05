import { supabase } from '@/lib/supabaseClient';

export async function createHelpdeskTicket(payload) {
  const ticket = {
    app_id: 'saas_helpdesk',
    setting_key: 'support_ticket',
    tenant_app_id: payload.tenant_app_id || 'default',
    nama_desa: payload.nama_desa || payload.tenant_app_id || 'Desa Klien',
    pelapor_nama: payload.pelapor_nama || 'Admin Desa',
    pelapor_wa: payload.pelapor_wa || '',
    kategori: payload.kategori || 'Teknis Sistem',
    prioritas: payload.prioritas || 'Normal',
    subjek: payload.subjek || '',
    pesan: payload.pesan || '',
    balasan_pusat: '',
    status: 'Terbuka',
    created_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('WebsiteSetting')
    .insert({ id: crypto.randomUUID(), data: ticket })
    .select()
    .single();

  if (!error) {
    window.dispatchEvent(new Event('simdesta_helpdesk_updated'));
  }
  return { data, error };
}

export async function listHelpdeskTickets(filterTenantAppId = null) {
  const { data, error } = await supabase
    .from('WebsiteSetting')
    .select('*')
    .eq('data->>app_id', 'saas_helpdesk')
    .order('id', { ascending: false });

  if (error) return { data: [], error };
  let items = (data || []).map((row) => ({
    id: row.id,
    created_at: row.created_date || row.created_at || row.data?.created_at,
    ...(row.data || {}),
  }));

  if (filterTenantAppId) {
    items = items.filter((t) => t.tenant_app_id === filterTenantAppId);
  }
  return { data: items, error: null };
}

export async function replyHelpdeskTicket(id, currentData, balasan, newStatus) {
  const updated = {
    ...currentData,
    balasan_pusat: balasan,
    status: newStatus,
    replied_at: new Date().toISOString(),
  };
  const { data, error } = await supabase
    .from('WebsiteSetting')
    .update({ data: updated })
    .eq('id', id)
    .select()
    .single();

  if (!error) {
    window.dispatchEvent(new Event('simdesta_helpdesk_updated'));
  }
  return { data, error };
}
