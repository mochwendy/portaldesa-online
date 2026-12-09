import { createSupabaseEntity } from '@/api/supabaseAdapter';
import { isSupabaseConfigured, supabase } from '@/lib/supabaseClient';
import { fetchSettings, getSettingsCache, resolveNamaDesa } from '@/lib/websiteSettings';
import { getCurrentAppId, getTerminologiWilayah } from '@/lib/tenantConfig';

async function getNamaDesa() {
  try {
    const settings = getSettingsCache() || (await fetchSettings());
    return resolveNamaDesa(settings?.nama_desa);
  } catch {
    return 'SIMDESTA';
  }
}

function getEnv(key) {
  try {
    return import.meta.env[key] || '';
  } catch {
    return '';
  }
}

function getGatewayConfigFromEnv() {
  return {
    apiUrl: getEnv('VITE_WA_GATEWAY_URL') || getEnv('VITE_WA_API_URL') || '',
    apiToken: getEnv('VITE_WA_GATEWAY_TOKEN') || getEnv('VITE_WA_API_TOKEN') || '',
    senderId: getEnv('VITE_WA_SENDER_ID') || '',
    provider: getEnv('VITE_WA_PROVIDER') || 'fonnte',
    enabled: getEnv('VITE_WA_ENABLED') === 'true',
  };
}

function normalizePhoneIndonesia(phone) {
  if (!phone) return '';
  let clean = String(phone).replace(/[^0-9]/g, '');
  if (clean.startsWith('62')) return clean;
  if (clean.startsWith('0')) return '62' + clean.slice(1);
  if (clean.startsWith('8')) return '62' + clean;
  return clean;
}

async function getWaGatewayConfig() {
  const envConfig = getGatewayConfigFromEnv();
  let apiUrl = envConfig.apiUrl;
  let apiToken = envConfig.apiToken;
  let senderId = envConfig.senderId;
  let provider = envConfig.provider;
  let enabled = envConfig.enabled;

  if (isSupabaseConfigured()) {
    try {
      const { createSupabaseEntity } = await import('@/api/supabaseAdapter');
      const rows = await createSupabaseEntity('WebsiteSetting').list('-updated_date', 1);
      const row = rows?.[0] || null;

      if (row) {
        const rawData = typeof row?.data === 'string' ? JSON.parse(row.data) : (row?.data || {});
        const settings = { ...row, ...rawData };

        // Match IntegrasiSistem.jsx keys: wa_api_url, wa_api_token, wa_sender_id, wa_provider, wa_enabled
        const waSettings = row?.wa || settings?.wa || settings?.data?.wa || {};
        if (waSettings.wa_api_url) apiUrl = waSettings.wa_api_url;
        else if (settings.wa_api_url) apiUrl = settings.wa_api_url;
        else if (settings.wa_gateway_url) apiUrl = settings.wa_gateway_url;
        
        if (waSettings.wa_api_token) apiToken = waSettings.wa_api_token;
        else if (settings.wa_api_token) apiToken = settings.wa_api_token;
        else if (settings.wa_gateway_token) apiToken = settings.wa_gateway_token;
        
        if (waSettings.wa_sender_id) senderId = waSettings.wa_sender_id;
        else if (settings.wa_sender_id) senderId = settings.wa_sender_id;
        else if (settings.wa_sender) senderId = settings.wa_sender;
        if (waSettings.wa_provider) provider = String(waSettings.wa_provider).toLowerCase();
        else if (settings.wa_provider) provider = String(settings.wa_provider).toLowerCase();
        if (waSettings.wa_enabled !== undefined) enabled = Boolean(waSettings.wa_enabled);
        else if (settings.wa_enabled !== undefined) enabled = Boolean(settings.wa_enabled);

        console.log('[WA Service] Config loaded from WebsiteSetting:', {
          recordId: row.id,
          apiUrl: apiUrl ? 'configured' : 'missing',
          apiToken: apiToken ? 'configured' : 'missing',
          senderId: senderId || 'not set',
          provider,
          enabled
        });
      }
    } catch (e) {
      console.warn('[whatsappService] Failed to fetch WA config from WebsiteSetting:', e);
    }
  }

  // Fallback to localStorage (key: wa_gateway_config) if apiUrl is still empty
  if (!apiUrl) {
    try {
      const cached = localStorage.getItem('wa_gateway_config');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed.wa_api_url) apiUrl = parsed.wa_api_url;
        else if (parsed.wa_gateway_url) apiUrl = parsed.wa_gateway_url;
        
        if (parsed.wa_api_token) apiToken = parsed.wa_api_token;
        else if (parsed.wa_gateway_token) apiToken = parsed.wa_gateway_token;
        
        if (parsed.wa_sender_id) senderId = parsed.wa_sender_id;
        else if (parsed.wa_sender) senderId = parsed.wa_sender;
        if (parsed.wa_provider) provider = String(parsed.wa_provider).toLowerCase();
        if (parsed.wa_enabled !== undefined) enabled = Boolean(parsed.wa_enabled);
        console.log('[WA Service] Config loaded from localStorage (fallback):', {
          apiUrl: apiUrl ? 'configured' : 'missing',
          apiToken: apiToken ? 'configured' : 'missing',
          senderId: senderId || 'not set',
          provider,
          enabled
        });
      }
    } catch (e) {
      console.warn('[whatsappService] Failed to parse localStorage WA config:', e);
    }
  }

  console.log('[WA Service] Final config:', {
    apiUrl: apiUrl ? 'configured' : 'missing',
    apiToken: apiToken ? 'configured' : 'missing',
    senderId: senderId || 'not set',
    provider,
    enabled
  });

  return { apiUrl, apiToken, senderId, provider, enabled };
}

async function buildPengajuanMessage(surat) {
  const namaDesa = await getNamaDesa();
  const instansi = await getKonteksInstansi();
  return `Yth. Bapak/Ibu ${surat.nama_pemohon || 'Warga'},

Pengajuan surat Anda telah *DITERIMA* dan sedang menunggu verifikasi:

📄 Jenis Surat: ${surat.jenis_surat || '-'}
🔢 Kode Registrasi: ${surat.nomor_surat || surat.kode_registrasi || '-'}
📅 Tanggal Pengajuan: ${surat.tanggal_pengajuan ? new Date(surat.tanggal_pengajuan).toLocaleDateString('id-ID') : '-'}

Status: *MENUNGGU VERIFIKASI*

Silakan tunggu notifikasi selanjutnya. Jika ada pertanyaan, hubungi Kantor ${instansi?.jenis || 'Desa'} ${namaDesa}.

— ${instansi?.instansi || 'Pemerintah Desa'} ${namaDesa}`;
}

async function buildStatusUpdateMessage(surat, statusLama, statusBaru) {
  const namaDesa = await getNamaDesa();
  const instansi = await getKonteksInstansi();
  const statusLabel = {
    'Diproses': 'DIPROSES',
    'Disetujui': 'DISETUJUI',
    'Selesai': 'SELESAI',
    'Ditolak': 'DITOLAK'
  }[statusBaru] || statusBaru.toUpperCase();

  let detail = '';
  if (statusBaru === 'Selesai' && surat.nomor_surat) {
    const tipeTtd = surat.tipe_ttd || 'Manual';
    if (tipeTtd === 'Manual') {
      detail = `\n📄 Nomor Surat: ${surat.nomor_surat}\nSurat telah selesai diproses. Silakan ambil berkas surat langsung di Kantor ${instansi?.jenis || 'Desa'} ${namaDesa} pada jam kerja dengan menunjukkan Kode Registrasi: ${surat.nomor_surat}.`;
    } else {
      // Digital atau TTE / QR SIMDESTA - kirim link PDF jika tersedia
      const pdfUrl = surat.pdf_url || surat.public_pdf_url || '';
      if (pdfUrl) {
        // Ensure full public URL for WhatsApp hyperlink support
        let cleanPublicUrl = pdfUrl;
        
        // If it's a Supabase storage path, convert to public URL
        if (pdfUrl.startsWith('surat/') || pdfUrl.startsWith('ttd/')) {
          try {
            const { supabase } = await import('@/lib/supabaseClient');
            const { data } = await supabase
              .storage
              .from('surat-pdf')
              .getPublicUrl(pdfUrl);
            cleanPublicUrl = data.publicUrl;
          } catch (e) {
            console.warn('[WA Service] Failed to get public URL for PDF:', e);
            // Fallback to raw URL but ensure it's not localhost
            if (pdfUrl.includes('localhost') || pdfUrl.startsWith('http://')) {
              // Try to get public URL from website settings
              try {
                const { supabase } = await import('@/lib/supabaseClient');
                const { data: settingsData } = await supabase
                  .from('WebsiteSetting')
                  .select('*')
                  .limit(1)
                  .maybeSingle();
                
                if (settingsData && settingsData.data) {
                  const rawData = typeof settingsData.data === 'string' ? JSON.parse(settingsData.data) : settingsData.data;
                  const settings = { ...settingsData, ...rawData };
                  if (settings.wa_api_url && !settings.wa_api_url.includes('localhost')) {
                    cleanPublicUrl = settings.wa_api_url.replace(/\/api.*$/, '') + pdfUrl;
                  }
                }
              } catch (settingsErr) {
                console.warn('[WA Service] Failed to get website settings:', settingsErr);
              }
            }
          }
        } else if (pdfUrl.includes('localhost') || pdfUrl.startsWith('http://')) {
          // Fallback: get public URL from website settings
          try {
            const { supabase } = await import('@/lib/supabaseClient');
            const { data: settingsData } = await supabase
              .from('WebsiteSetting')
              .select('*')
              .limit(1)
              .maybeSingle();
            
            if (settingsData && settingsData.data) {
              const rawData = typeof settingsData.data === 'string' ? JSON.parse(settingsData.data) : settingsData.data;
              const settings = { ...settingsData, ...rawData };
              if (settings.wa_api_url && !settings.wa_api_url.includes('localhost')) {
                cleanPublicUrl = settings.wa_api_url.replace(/\/api.*$/, '') + (pdfUrl.startsWith('/') ? pdfUrl : `/${pdfUrl}`);
              }
            }
          } catch (settingsErr) {
            console.warn('[WA Service] Failed to get website settings:', settingsErr);
          }
        }
        
        // Clean up URL for WhatsApp (ensure no spaces, proper encoding)
        cleanPublicUrl = cleanPublicUrl.trim();
        if (cleanPublicUrl.includes(' ')) {
          cleanPublicUrl = encodeURI(cleanPublicUrl);
        }
        
        detail = `\n📄 Nomor Surat: ${surat.nomor_surat}\n📄 *Unduh Berkas Surat PDF:*\n\n${cleanPublicUrl}\n\nSurat ini sah dan dapat divalidasi melalui QR Code / portal desa tanpa harus mengambil fisik ke kantor desa.`;
      } else {
        detail = `\n📄 Nomor Surat: ${surat.nomor_surat}\nSurat telah selesai diproses. Silakan ambil berkas surat di Kantor ${instansi?.jenis || 'Desa'} ${namaDesa} pada jam kerja (PDF sedang diproses).`;
      }
    }
  } else if (statusBaru === 'Ditolak' && surat.catatan_penolakan) {
    detail = `\n❌ Alasan: ${surat.catatan_penolakan}`;
  } else if (statusBaru === 'Diproses') {
    detail = '\nSurat Anda sedang diproses oleh perangkat desa.';
  }

  return `Yth. Bapak/Ibu ${surat.nama_pemohon || 'Warga'},

Status pengajuan surat Anda telah diperbarui:

📄 Jenis Surat: ${surat.jenis_surat || '-'}
🔢 Kode Registrasi: ${surat.nomor_surat || surat.kode_registrasi || '-'}
📊 Status: *${statusLabel}*${detail}

— ${instansi?.instansi || 'Pemerintah Desa'} ${namaDesa}`;
}

export async function sendViaGateway(to, message, config) {
  const gatewayConfig = await getWaGatewayConfig();
  let { apiUrl, apiToken, senderId, provider, enabled } = gatewayConfig;

  if (config) {
    if (config.wa_api_url) apiUrl = config.wa_api_url;
    if (config.wa_api_token) apiToken = config.wa_api_token;
    if (config.wa_sender_id) senderId = config.wa_sender_id;
    if (config.wa_provider) provider = config.wa_provider;
    if (config.wa_enabled !== undefined) enabled = config.wa_enabled;
  }

  if (!apiUrl) {
    throw new Error('WA Gateway not configured (missing API URL)');
  }
  if (!enabled) {
    throw new Error('WA Gateway not configured (disabled)');
  }

  const normalizedPhone = normalizePhoneIndonesia(to);
  if (!normalizedPhone || normalizedPhone.length < 10) {
    throw new Error('Invalid phone number');
  }

  console.log('[WA Service] Sending message to:', normalizedPhone, 'via', apiUrl, 'provider:', provider);

  // Build provider-specific payload and headers
  let payload;
  let headers = {
    'Content-Type': 'application/json',
  };

  switch (provider) {
    case 'fonnte':
      if (!apiUrl || !apiUrl.includes("/send")) {
        apiUrl = "https://api.fonnte.com/send";
      }
      headers = {
        Authorization: String(apiToken || "").trim(),
      };
      const formParams = new URLSearchParams();
      formParams.append("target", normalizedPhone);
      formParams.append("message", message);
      formParams.append("countryCode", "62");
      payload = formParams;
      break;
    case 'wablas':
      headers.Authorization = `Bearer ${apiToken}`; // Wablas uses Bearer token
      payload = {
        phone: normalizedPhone,
        message,
        ...(senderId && { sender: senderId })
      };
      break;
    case 'custom':
      if (apiToken) {
        headers.Authorization = `Bearer ${apiToken}`;
      }
      payload = {
        phone: normalizedPhone,
        target: normalizedPhone,
        message,
        text: message,
      };
      break;
    default:
      // Default fallback
      if (apiToken) {
        headers.Authorization = `Bearer ${apiToken}`;
      }
      payload = {
        to: normalizedPhone,
        message,
        ...(senderId && { sender_id: senderId })
      };
  }

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers,
    body: payload instanceof URLSearchParams ? payload : JSON.stringify(payload),
  });

  const result = await response.json().catch(() => ({ success: true }));
  console.log('[WA Service] Gateway response:', result);

  if (!response.ok || result.status === false) {
    const errorMsg = result.reason || result.message || result.error || `WA Gateway error: ${response.status} ${response.statusText}`;
    throw new Error(errorMsg);
  }

  return result;
}

function buildWaMeLink(phone, message) {
  const normalized = normalizePhoneIndonesia(phone);
  return `https://wa.me/${normalized}?text=${encodeURIComponent(message)}`;
}

export async function sendPengajuanNotification(surat) {
  if (!surat?.no_telepon) {
    console.warn('[whatsappService] No phone number for pengajuan notification');
    return { success: false, reason: 'no_phone' };
  }

  const message = await buildPengajuanMessage(surat);
  const waMeLink = buildWaMeLink(surat.no_telepon, message);

  console.log('[WA Service] Sending pengajuan notification to:', surat.no_telepon);

  try {
    await sendViaGateway(surat.no_telepon, message);
    console.log('[WA Service] Pengajuan notification sent successfully');
    return { success: true, via: 'gateway', waMeLink };
  } catch (error) {
    console.warn('[WA Service] Gateway failed, fallback to wa.me:', error);
    return { success: false, reason: 'gateway_failed', error: error.message, waMeLink };
  }
}

export async function sendStatusUpdateNotification(surat, statusLama, statusBaru) {
  if (!surat?.no_telepon) {
    console.warn('[whatsappService] No phone number for status update notification');
    return { success: false, reason: 'no_phone' };
  }

  const message = await buildStatusUpdateMessage(surat, statusLama, statusBaru);
  const waMeLink = buildWaMeLink(surat.no_telepon, message);

  console.log('[WA Service] Sending status update notification to:', surat.no_telepon, 'status:', statusBaru);

  try {
    await sendViaGateway(surat.no_telepon, message);
    console.log('[WA Service] Status update notification sent successfully');
    return { success: true, via: 'gateway', waMeLink };
  } catch (error) {
    console.warn('[WA Service] Gateway failed, fallback to wa.me:', error);
    return { success: false, reason: 'gateway_failed', error: error.message, waMeLink };
  }
}

export async function updatePendudukWhatsApp(nik, noTelepon) {
  if (!nik || !/^\d{16}$/.test(String(nik).trim()) || !noTelepon) {
    return { success: false, reason: 'invalid_input' };
  }

  const nikTrim = String(nik).trim();
  const normalizedPhone = normalizePhoneIndonesia(noTelepon);

  try {
    if (isSupabaseConfigured()) {
      const { data: existingRows, error: fetchError } = await supabase
        .from('Penduduk')
        .select('id, data')
        .eq('data->>nik', nikTrim)
        .single();

      if (fetchError || !existingRows) {
        return { success: false, reason: 'penduduk_not_found' };
      }

      const existingData = existingRows.data || {};
      const existingWa = existingData.no_wa || existingData.no_hp || existingData.telepon || '';
      const normalizedExisting = normalizePhoneIndonesia(existingWa);

      if (normalizedExisting === normalizedPhone) {
        return { success: true, reason: 'already_same', updated: false };
      }

      const { error: updateError } = await supabase
        .from('Penduduk')
        .update({
          data: { ...existingData, no_wa: normalizedPhone, no_hp: normalizedPhone },
          updated_at: new Date().toISOString()
        })
        .eq('id', existingRows.id);

      if (updateError) throw updateError;

      return { success: true, updated: true };
    }
    return { success: false, reason: 'supabase_not_configured' };
  } catch (error) {
    console.error('[whatsappService] Failed to update Penduduk WA:', error);
    return { success: false, reason: 'update_failed', error: error.message };
  }
}

export async function sendWhatsAppNotification(to, message) {
  return sendViaGateway(to, message);
}

export async function sendTestWhatsApp(config, to, message) {
  return sendViaGateway(to, message, config);
}

async function buildAspirasiPengajuanMessage(aspirasi) {
  const namaDesa = await getNamaDesa();
  const instansi = await getKonteksInstansi();
  return `Yth. Bapak/Ibu ${aspirasi.nama || 'Warga'},

Terima kasih atas ${aspirasi.kategori || 'aspirasi'} yang Anda sampaikan melalui Portal ${instansi?.jenis || 'Desa'} ${namaDesa}.

🎫 Nomor Tiket: ${aspirasi.nomor_tiket || '-'}
📌 Judul: ${aspirasi.judul || '-'}
📂 Kategori: ${aspirasi.kategori || '-'}

Status: *DITERIMA* - Aspirasi Anda telah tercatat dan akan segera ditinjau oleh perangkat desa.

Silakan tunggu notifikasi selanjutnya. Jika ada pertanyaan, hubungi Kantor ${instansi?.jenis || 'Desa'} ${namaDesa}.

— ${instansi?.instansi || 'Pemerintah Desa'} ${namaDesa}`;
}

async function sendAspirasiPengajuanNotification(aspirasi) {
  if (!aspirasi?.no_telepon) {
    console.warn('[whatsappService] No phone number for aspirasi pengajuan notification');
    return { success: false, reason: 'no_phone' };
  }

  const message = await buildAspirasiPengajuanMessage(aspirasi);
  const waMeLink = buildWaMeLink(aspirasi.no_telepon, message);

  console.log('[WA Service] Sending aspirasi pengajuan notification to:', aspirasi.no_telepon);

  try {
    await sendViaGateway(aspirasi.no_telepon, message);
    console.log('[WA Service] Aspirasi pengajuan notification sent successfully');
    return { success: true, via: 'gateway', waMeLink };
  } catch (error) {
    console.warn('[WA Service] Gateway failed, fallback to wa.me:', error);
    return { success: false, reason: 'gateway_failed', error: error.message, waMeLink };
  }
}

export { normalizePhoneIndonesia, buildWaMeLink, buildPengajuanMessage, buildStatusUpdateMessage, buildAspirasiPengajuanMessage, sendAspirasiPengajuanNotification };