-- Migration: Create master_desa_kemendagri table for Kemendagri 10-digit village codes
-- Created: 2026-03-04

CREATE TABLE IF NOT EXISTS public.master_desa_kemendagri (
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

-- Create indexes for fast searching
CREATE INDEX IF NOT EXISTS idx_master_desa_nama_desa ON public.master_desa_kemendagri(nama_desa);
CREATE INDEX IF NOT EXISTS idx_master_desa_kecamatan ON public.master_desa_kemendagri(kecamatan);
CREATE INDEX IF NOT EXISTS idx_master_desa_kabupaten ON public.master_desa_kemendagri(kabupaten_kota);
CREATE INDEX IF NOT EXISTS idx_master_desa_provinsi ON public.master_desa_kemendagri(provinsi);
CREATE INDEX IF NOT EXISTS idx_master_desa_kode_format ON public.master_desa_kemendagri(kode_format);
CREATE INDEX IF NOT EXISTS idx_master_desa_slug ON public.master_desa_kemendagri(slug);

-- Enable Row Level Security
ALTER TABLE public.master_desa_kemendagri ENABLE ROW LEVEL SECURITY;

-- Policy: Only SU (Super Admin) can manage master data
CREATE POLICY "Only SU can manage master_desa_kemendagri" ON public.master_desa_kemendagri
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM public."AkunAkses" a
            JOIN public."UserGroup" g ON a.grup_id = g.id
            WHERE a.auth_user_id = auth.uid()
            AND g.kode = 'SU'
        )
    );

-- Policy: All authenticated users can read (for autocomplete in admin forms)
CREATE POLICY "Authenticated users can read master_desa_kemendagri" ON public.master_desa_kemendagri
    FOR SELECT USING (auth.role() = 'authenticated');

-- Function to auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger for updated_at
DROP TRIGGER IF EXISTS update_master_desa_kemendagri_updated_at ON public.master_desa_kemendagri;
CREATE TRIGGER update_master_desa_kemendagri_updated_at
    BEFORE UPDATE ON public.master_desa_kemendagri
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Grant permissions
GRANT SELECT ON public.master_desa_kemendagri TO authenticated;
GRANT ALL ON public.master_desa_kemendagri TO service_role;