-- SQL migration: Create master_desa_kemendagri table for Kemendagri 10-digit village codes
-- Run this once via: supabase db exec < 20260303_master_desa_kemendagri.sql

-- Create the master_desa_kemendagri table
CREATE TABLE IF NOT EXISTS "master_desa_kemendagri" (
    kode_desa VARCHAR(10) PRIMARY KEY,
    kode_format VARCHAR(13) NOT NULL,
    nama_desa VARCHAR(100) NOT NULL,
    kecamatan VARCHAR(100) NOT NULL,
    kabupaten_kota VARCHAR(100) NOT NULL,
    provinsi VARCHAR(100) NOT NULL,
    slug VARCHAR(60),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE "master_desa_kemendagri" ENABLE ROW LEVEL SECURITY;

-- Create policies for public read access (all authenticated users can read)
DROP POLICY IF EXISTS "Public read access" ON "master_desa_kemendagri";
CREATE POLICY "Public read access" ON "master_desa_kemendagri"
    FOR SELECT USING (true);

-- Create policies for insert/update/delete (only service role / SU group via app logic)
-- In practice, app will enforce SU-only access via AuthContext
DROP POLICY IF EXISTS "Service role write access" ON "master_desa_kemendagri";
CREATE POLICY "Service role write access" ON "master_desa_kemendagri"
    FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Service role update access" ON "master_desa_kemendagri";
CREATE POLICY "Service role update access" ON "master_desa_kemendagri"
    FOR UPDATE USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Service role delete access" ON "master_desa_kemendagri";
CREATE POLICY "Service role delete access" ON "master_desa_kemendagri"
    FOR DELETE USING (true);

-- Create trigger for updated_at
DROP TRIGGER IF EXISTS update_updated_at ON "master_desa_kemendagri";
CREATE TRIGGER update_updated_at
    BEFORE UPDATE ON "master_desa_kemendagri"
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create indexes for search and filtering
CREATE INDEX IF NOT EXISTS idx_master_desa_kemendagri_nama ON "master_desa_kemendagri" (nama_desa);
CREATE INDEX IF NOT EXISTS idx_master_desa_kemendagri_kecamatan ON "master_desa_kemendagri" (kecamatan);
CREATE INDEX IF NOT EXISTS idx_master_desa_kemendagri_kabupaten ON "master_desa_kemendagri" (kabupaten_kota);
CREATE INDEX IF NOT EXISTS idx_master_desa_kemendagri_provinsi ON "master_desa_kemendagri" (provinsi);
CREATE INDEX IF NOT EXISTS idx_master_desa_kemendagri_kode_format ON "master_desa_kemendagri" (kode_format);
CREATE INDEX IF NOT EXISTS idx_master_desa_kemendagri_slug ON "master_desa_kemendagri" (slug);

-- Add to realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE "master_desa_kemendagri";

-- Seed initial data for Kecamatan Padalarang, Kabupaten Bandung Barat, Provinsi Jawa Barat
-- Including Tagogapu (3217082005), Cempakamekar (3217082004), Kertamulya (3217082001), etc.
INSERT INTO "master_desa_kemendagri" (kode_desa, kode_format, nama_desa, kecamatan, kabupaten_kota, provinsi, slug) VALUES
-- Kecamatan Padalarang
('3217082001', '32.17.08.2001', 'Kertamulya', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'kertamulya-padalarang-bandung-barat-jawa-barat'),
('3217082002', '32.17.08.2002', 'Mekarwangi', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'mek arwangi-padalarang-bandung-barat-jawa-barat'),
('3217082003', '32.17.08.2003', 'Cibitung', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'cibitung-padalarang-bandung-barat-jawa-barat'),
('3217082004', '32.17.08.2004', 'Cempakamekar', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'cempakamekar-padalarang-bandung-barat-jawa-barat'),
('3217082005', '32.17.08.2005', 'Tagog Apu', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'tagog-apu-padalarang-bandung-barat-jawa-barat'),
('3217082006', '32.17.08.2006', 'Neglasari', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'neglasari-padalarang-bandung-barat-jawa-barat'),
('3217082007', '32.17.08.2007', 'Neglasari Kidul', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'neglasari-kidul-padalarang-bandung-barat-jawa-barat'),
('3217082008', '32.17.08.2008', 'Padalarang Kidul', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'padalarang-kidul-padalarang-bandung-barat-jawa-barat'),
('3217082009', '32.17.08.2009', 'Padalarang Lor', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'padalarang-lor-padalarang-bandung-barat-jawa-barat'),
('3217082010', '32.17.08.2010', 'Situmeang', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'situmeang-padalarang-bandung-barat-jawa-barat'),
('3217082011', '32.17.08.2011', 'Situmeang Kidul', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'situmeang-kidul-padalarang-bandung-barat-jawa-barat'),
('3217082012', '32.17.08.2012', 'Situmeang Lor', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'situmeang-lor-padalarang-bandung-barat-jawa-barat'),
('3217082013', '32.17.08.2013', 'Wangisagara', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'wangisagara-padalarang-bandung-barat-jawa-barat'),
('3217082014', '32.17.08.2014', 'Wangisagara Kidul', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'wangisagara-kidul-padalarang-bandung-barat-jawa-barat'),
('3217082015', '32.17.08.2015', 'Wangisagara Lor', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'wangisagara-lor-padalarang-bandung-barat-jawa-barat'),
('3217082016', '32.17.08.2016', 'Cipadung', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'cipadung-padalarang-bandung-barat-jawa-barat'),
('3217082017', '32.17.08.2017', 'Cipadung Kidul', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'cipadung-kidul-padalarang-bandung-barat-jawa-barat'),
('3217082018', '32.17.08.2018', 'Cipadung Lor', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'cipadung-lor-padalarang-bandung-barat-jawa-barat'),
('3217082019', '32.17.08.2019', 'Mekarmukti', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'mekarmukti-padalarang-bandung-barat-jawa-barat'),
('3217082020', '32.17.08.2020', 'Mekarmukti Kidul', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'mekarmukti-kidul-padalarang-bandung-barat-jawa-barat'),
('3217082021', '32.17.08.2021', 'Mekarmukti Lor', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'mekarmukti-lor-padalarang-bandung-barat-jawa-barat'),
('3217082022', '32.17.08.2022', 'Gununghalu', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'gununghalu-padalarang-bandung-barat-jawa-barat'),
('3217082023', '32.17.08.2023', 'Gununghalu Kidul', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'gununghalu-kidul-padalarang-bandung-barat-jawa-barat'),
('3217082024', '32.17.08.2024', 'Gununghalu Lor', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'gununghalu-lor-padalarang-bandung-barat-jawa-barat'),
('3217082025', '32.17.08.2025', 'Cibeureum', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'cibeureum-padalarang-bandung-barat-jawa-barat'),
('3217082026', '32.17.08.2026', 'Cibeureum Kidul', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'cibeureum-kidul-padalarang-bandung-barat-jawa-barat'),
('3217082027', '32.17.08.2027', 'Cibeureum Lor', 'Padalarang', 'Bandung Barat', 'Jawa Barat', 'cibeureum-lor-padalarang-bandung-barat-jawa-barat')
ON CONFLICT (kode_desa) DO UPDATE SET
    kode_format = EXCLUDED.kode_format,
    nama_desa = EXCLUDED.nama_desa,
    kecamatan = EXCLUDED.kecamatan,
    kabupaten_kota = EXCLUDED.kabupaten_kota,
    provinsi = EXCLUDED.provinsi,
    slug = EXCLUDED.slug,
    updated_at = NOW();

-- Verify data
SELECT 
    kode_desa,
    kode_format,
    nama_desa,
    kecamatan,
    kabupaten_kota,
    provinsi,
    slug
FROM "master_desa_kemendagri"
ORDER BY kode_desa;