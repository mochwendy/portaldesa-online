const fs = require('fs');
const { createClient } = require('@supabase/supabase-js');

const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error('VITE_SUPABASE_URL atau VITE_SUPABASE_ANON_KEY tidak ditemukan di .env');
  process.exit(1);
}

const supabase = createClient(url, key);

async function run() {
  const payload = {
    app_id: 'saas_licenses',
    setting_key: 'client_license',
    kode_wilayah: '3217082005',
    nama_instansi: 'Desa Tagog Apu',
    pic_nama: 'Pemerintah Desa Tagog Apu',
    pic_whatsapp: '081234567890',
    model: 'On-Premise',
    paket: 'Basic',
    nomor_lisensi: 'SMD-OP-2026-2005',
    tgl_mulai: '2026-01-15',
    tgl_jatuh_tempo: '2027-01-15',
    nilai_kontrak: 'Rp 35.000.000',
    status_bayar: 'Lunas',
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('WebsiteSetting')
    .insert({ app_id: 'saas_licenses', setting_key: 'client_license', data: payload })
    .select()
    .single();

  if (error) {
    console.error('Gagal menyimpan kontrak:', error.message);
  } else {
    console.log('Berhasil mencatat kontrak Desa Tagog Apu (Rp 35.000.000 - Basic On-Premise)! ID:', data.id);
  }
}
run();
