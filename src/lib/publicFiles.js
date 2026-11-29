import { supabaseClient } from '@/lib/supabaseClient';

// Tautan berkas publik (foto realisasi, dokumen pembangunan) yang bisa dibuka tanpa login.
export async function fetchPublicFileUrl(fileUri) {
  if (!fileUri) return '';
  const response = await supabaseClient.storage
    .from('surat-pdf')
    .createSignedUrl(fileUri, 3600);
  return response?.data?.signed_url || '';
}