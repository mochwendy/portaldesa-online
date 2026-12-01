import { createClient } from '@supabase/supabase-js';
import ws from 'ws';
import fs from 'fs';
import path from 'path';

const supabaseUrl = 'https://bzblzgpuufjasxlnhyof.supabase.co/rest/v1/';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ6Ymx6Z3B1dWZqYXN4bG5oeW9mIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3NzAyNTQsImV4cCI6MjExMTM0NjI1NH0.3RQE9jo6UCkbMbO1G-FQgoQmPzPSKxBACyocjK5HtXc';

const supabase = createClient(supabaseUrl.replace(/\/rest\/v1\/?$/, ''), supabaseAnonKey, {
  realtime: {
    transport: ws
  }
});

function parseCSV(content) {
  const lines = content.split('\n').filter(l => l && l.trim());
  if (lines.length < 2) return [];
  const headers = parseCSVLine(lines[0]);
  return lines.slice(1).map(line => {
    const values = parseCSVLine(line);
    const row = {};
    headers.forEach((h, i) => { row[h] = values[i] || ''; });
    return row;
  });
}

function parseCSVLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result.map(v => v.trim());
}

function formatRupiah(n) {
  return 'Rp ' + new Intl.NumberFormat('id-ID').format(n || 0);
}

async function deleteAllUsulan() {
  console.log('🗑️  Menghapus semua data usulan lama dari Supabase...');
  const { error } = await supabase
    .from('UsulanPembangunan')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000'); // delete all
  
  if (error) {
    console.error('❌ Error menghapus data:', error);
    throw error;
  }
  console.log('✅ Semua data usulan lama berhasil dihapus');
}

function transformNewToOldFormat(newRow) {
  // Map new CSV columns to old CSV format expected by the app
  const now = new Date().toISOString();
  
  // Build deskripsi from lokasi_detail and volume
  const deskripsi = `Volume: ${newRow.volume}. Lokasi detail: ${newRow.lokasi_detail}. Bidang: ${newRow.bidang}. Sumber dana: ${newRow.sumber_dana}. Kepala dusun: ${newRow.kepala_dusun}.`;
  
  return {
    judul_usulan: newRow.judul,
    pengusul: newRow.pengusul,
    rw: newRow.rw?.split(' / ')[0]?.replace('RW ', '') || '',
    dusun: newRow.dusun,
    kategori: newRow.kategori,
    deskripsi: deskripsi,
    lokasi: newRow.lokasi_detail,
    estimasi_anggaran: newRow.estimasi_biaya,
    prioritas: newRow.prioritas,
    tahun_anggaran: newRow.tahun_anggaran,
    status: newRow.status,
    tanggal_usulan: now.split('T')[0],
    catatan_verifikasi: '',
    terkait_apbdes: newRow.status === 'Masuk Anggaran' ? 'true' : 'false',
    musdus_file_uri: '',
    id: newRow.id,
    created_date: now,
    updated_date: now,
    created_by_id: 'system-migration',
    is_sample: 'false'
  };
}

async function insertUsulanToSupabase(records) {
  console.log(`📥 Memasukkan ${records.length} usulan baru ke Supabase...`);
  
  const supabaseRecords = records.map(r => ({
    id: r.id,
    data: r,
    created_at: r.created_date,
    updated_at: r.updated_date
  }));
  
  // Insert in batches of 10
  const batchSize = 10;
  for (let i = 0; i < supabaseRecords.length; i += batchSize) {
    const batch = supabaseRecords.slice(i, i + batchSize);
    const { error } = await supabase
      .from('UsulanPembangunan')
      .upsert(batch, { onConflict: 'id' });
    
    if (error) {
      console.error(`❌ Error batch ${Math.floor(i/batchSize)+1}:`, error);
      throw error;
    }
    console.log(`✅ Batch ${Math.floor(i/batchSize)+1} berhasil (${batch.length} records)`);
  }
  
  console.log('✅ Semua usulan berhasil dimasukkan ke Supabase');
}

async function updateCSVFile(newRecords) {
  console.log('📝 Memperbarui file CSV di public/data/...');
  
  const headers = [
    'judul_usulan', 'pengusul', 'rw', 'dusun', 'kategori', 'deskripsi', 'lokasi',
    'estimasi_anggaran', 'prioritas', 'tahun_anggaran', 'status', 'tanggal_usulan',
    'catatan_verifikasi', 'terkait_apbdes', 'musdus_file_uri', 'id', 'created_date',
    'updated_date', 'created_by_id', 'is_sample'
  ];
  
  const csvLines = [headers.join(',')];
  
  for (const record of newRecords) {
    const values = headers.map(h => {
      const val = record[h] || '';
      // Escape quotes and wrap in quotes if contains comma or quote
      const escaped = String(val).replace(/"/g, '""');
      if (escaped.includes(',') || escaped.includes('"') || escaped.includes('\n')) {
        return `"${escaped}"`;
      }
      return escaped;
    });
    csvLines.push(values.join(','));
  }
  
  const csvContent = csvLines.join('\n');
  const filePath = path.join(process.cwd(), 'public/data/UsulanPembangunan_export (1).csv');
  fs.writeFileSync(filePath, csvContent);
  console.log('✅ File CSV berhasil diperbarui:', filePath);
}

async function copyMasterWilayah() {
  console.log('📋 Menyalin file master wilayah ke public/data/...');
  
  const sourcePath = path.join(process.env.HOME, 'Downloads/Master_Wilayah_5_Dusun_24_RW_Tagog_Apu.csv');
  const destPath = path.join(process.cwd(), 'public/data/Master_Wilayah_5_Dusun_24_RW_Tagog_Apu.csv');
  
  const content = fs.readFileSync(sourcePath, 'utf-8');
  fs.writeFileSync(destPath, content);
  console.log('✅ File master wilayah disalin ke:', destPath);
}

async function main() {
  try {
    // Read new CSV files
    const usulanPath = path.join(process.env.HOME, 'Downloads/UsulanPembangunan_25_RKPDes_2027_Tagog_Apu.csv');
    const usulanContent = fs.readFileSync(usulanPath, 'utf-8');
    const newUsulanRows = parseCSV(usulanContent);
    
    console.log(`📊 Total usulan baru dari CSV: ${newUsulanRows.length}`);
    console.log('Total estimasi biaya:', formatRupiah(newUsulanRows.reduce((sum, r) => sum + parseInt(r.estimasi_biaya || 0), 0)));
    
    // Transform to old format
    const transformedRecords = newUsulanRows.map(transformNewToOldFormat);
    
    // Step 1: Delete all old data
    await deleteAllUsulan();
    
    // Step 2: Insert new data to Supabase
    await insertUsulanToSupabase(transformedRecords);
    
    // Step 3: Update local CSV file
    await updateCSVFile(transformedRecords);
    
    // Step 4: Copy master wilayah file
    await copyMasterWilayah();
    
    console.log('\n🎉 MIGRASI SELESAI!');
    console.log(`✅ ${transformedRecords.length} usulan baru (total ${formatRupiah(transformedRecords.reduce((sum, r) => sum + parseInt(r.estimasi_anggaran || 0), 0))}) berhasil disinkronisasi`);
    console.log('✅ File CSV lokal diperbarui');
    console.log('✅ File master wilayah disalin');
    
  } catch (error) {
    console.error('❌ MIGRASI GAGAL:', error);
    process.exit(1);
  }
}

main();