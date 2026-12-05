import { supabase } from '@/lib/supabaseClient';

export async function logSaasActivity({ actor = 'Super Admin', tenant = 'Pusat Official', action = '', detail = '' }) {
  try {
    await supabase.from('WebsiteSetting').insert({
      data: {
        app_id: 'saas_audit_logs',
        actor,
        tenant,
        action,
        detail,
        created_at: new Date().toISOString(),
      },
    });
  } catch {
    // Silent fallback
  }
}

export async function listSaasActivities(limit = 50) {
  const { data, error } = await supabase
    .from('WebsiteSetting')
    .select('*')
    .eq('data->>app_id', 'saas_audit_logs')
    .order('id', { ascending: false })
    .limit(limit);

  if (error) return [];
  return (data || []).map((r) => ({
    id: r.id,
    created_at: r.created_date || r.data?.created_at,
    ...(r.data || {}),
  }));
}
