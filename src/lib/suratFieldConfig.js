// Konfigurasi field dinamis untuk setiap jenis surat
// Digunakan oleh Front Office (LayananSuratPublik) dan Back Office (SuratProsesDialog)

export const SURAT_FIELD_CONFIG = {
  // Surat Pengantar Pindah
  'Surat Pengantar Pindah Dalam Satu Desa': {
    kategori: 'Surat Pengantar',
    fields: [
      { name: 'tujuan', label: 'Alamat / wilayah tujuan pindah', type: 'textarea', placeholder: 'Masukkan alamat lengkap tujuan pindah', required: true },
      { name: 'alasan_pindah', label: 'Alasan pindah', type: 'textarea', placeholder: 'Masukkan alasan pindah', required: true },
    ],
  },
  'Surat Pengantar Pindah Antar Desa': {
    kategori: 'Surat Pengantar',
    fields: [
      { name: 'tujuan', label: 'Alamat / wilayah tujuan pindah', type: 'textarea', placeholder: 'Masukkan alamat lengkap tujuan pindah', required: true },
      { name: 'alasan_pindah', label: 'Alasan pindah', type: 'textarea', placeholder: 'Masukkan alasan pindah', required: true },
    ],
  },
  'Surat Pengantar Pindah Antar Kecamatan': {
    kategori: 'Surat Pengantar',
    fields: [
      { name: 'tujuan', label: 'Alamat / wilayah tujuan pindah', type: 'textarea', placeholder: 'Masukkan alamat lengkap tujuan pindah', required: true },
      { name: 'alasan_pindah', label: 'Alasan pindah', type: 'textarea', placeholder: 'Masukkan alasan pindah', required: true },
    ],
  },
  'Surat Pengantar Pindah Antar Kabupaten/Kota': {
    kategori: 'Surat Pengantar',
    fields: [
      { name: 'tujuan', label: 'Alamat / wilayah tujuan pindah', type: 'textarea', placeholder: 'Masukkan alamat lengkap tujuan pindah', required: true },
      { name: 'alasan_pindah', label: 'Alasan pindah', type: 'textarea', placeholder: 'Masukkan alasan pindah', required: true },
    ],
  },

  // Surat Pengantar Lainnya
  'Surat Pengantar Pembuatan Kartu Keluarga': {
    kategori: 'Surat Pengantar',
    fields: [],
  },
  'Surat Pengantar Pembuatan KTP': {
    kategori: 'Surat Pengantar',
    fields: [],
  },
  'Surat Pengantar Biodata Penduduk': {
    kategori: 'Surat Pengantar',
    fields: [],
  },
  'Surat Pengantar SKCK': {
    kategori: 'Surat Pengantar',
    fields: [],
  },

  // Surat Keterangan
  'Surat Keterangan Domisili': {
    kategori: 'Surat Keterangan',
    fields: [],
  },
  'Surat Keterangan Usaha': {
    kategori: 'Surat Keterangan',
    fields: [
      { name: 'nama_usaha', label: 'Nama usaha', type: 'text', placeholder: 'Contoh: Toko Sembako Makmur', required: true },
      { name: 'jenis_usaha', label: 'Jenis usaha', type: 'text', placeholder: 'Contoh: Perdagangan eceran', required: true },
      { name: 'alamat_usaha', label: 'Alamat usaha', type: 'textarea', placeholder: 'Masukkan alamat lengkap usaha', required: true },
      { name: 'lama_usaha', label: 'Lama usaha', type: 'text', placeholder: 'Contoh: 3 tahun', required: true },
    ],
  },
  'Surat Keterangan Tidak Mampu': {
    kategori: 'Surat Keterangan',
    fields: [],
  },
  'Surat Keterangan Penghasilan': {
    kategori: 'Surat Keterangan',
    fields: [
      { name: 'penghasilan', label: 'Penghasilan per bulan (Rp)', type: 'text', placeholder: 'Contoh: 3000000', required: true },
    ],
  },
  'Surat Keterangan Belum Menikah': {
    kategori: 'Surat Keterangan',
    fields: [],
  },
  'Surat Keterangan Kelakuan Baik': {
    kategori: 'Surat Keterangan',
    fields: [],
  },
  'Surat Keterangan Lainnya': {
    kategori: 'Surat Keterangan',
    fields: [],
  },

  // Surat Pernyataan
  'Surat Pernyataan Tanggung Jawab Mutlak': {
    kategori: 'Surat Pernyataan',
    fields: [
      { name: 'isi_pernyataan', label: 'Hal yang dinyatakan', type: 'textarea', placeholder: 'Masukkan isi pernyataan tanggung jawab mutlak', required: true },
    ],
  },
  'Surat Pernyataan Umum': {
    kategori: 'Surat Pernyataan',
    fields: [
      { name: 'isi_pernyataan', label: 'Isi pernyataan', type: 'textarea', placeholder: 'Masukkan isi pernyataan', required: true },
    ],
  },
};

// Helper function to get fields for a letter type
export function getSuratFields(jenisSurat) {
  return SURAT_FIELD_CONFIG[jenisSurat]?.fields || [];
}

// Helper function to get all letter types grouped by category
export function getSuratTypesGrouped() {
  const grouped = {};
  Object.entries(SURAT_FIELD_CONFIG).forEach(([nama, config]) => {
    if (!grouped[config.kategori]) grouped[config.kategori] = [];
    grouped[config.kategori].push(nama);
  });
  return grouped;
}

// Helper function to get all letter types as flat array
export function getAllSuratTypes() {
  return Object.keys(SURAT_FIELD_CONFIG);
}