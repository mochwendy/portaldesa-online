-- Migration: Fix RLS policies for WebsiteSetting table to allow client config updates
-- Created: 2026-03-06
-- Ensures UPDATE/INSERT operations work for WebsiteSetting from both anon and authenticated roles

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Public read access" ON "WebsiteSetting";
DROP POLICY IF EXISTS "Public insert access" ON "WebsiteSetting";
DROP POLICY IF EXISTS "Public update access" ON "WebsiteSetting";
DROP POLICY IF EXISTS "Public delete access" ON "WebsiteSetting";

-- Enable RLS (should already be enabled)
ALTER TABLE "WebsiteSetting" ENABLE ROW LEVEL SECURITY;

-- Policy: Allow SELECT for all (anon, authenticated, service_role)
CREATE POLICY "WebsiteSetting public read" ON "WebsiteSetting"
    FOR SELECT USING (true);

-- Policy: Allow INSERT for all roles (needed for creating new client configs)
CREATE POLICY "WebsiteSetting public insert" ON "WebsiteSetting"
    FOR INSERT WITH CHECK (true);

-- Policy: Allow UPDATE for all roles (needed for updating client configs including subdomain/custom_domain)
CREATE POLICY "WebsiteSetting public update" ON "WebsiteSetting"
    FOR UPDATE USING (true) WITH CHECK (true);

-- Policy: Allow DELETE for all roles (optional, for cleanup)
CREATE POLICY "WebsiteSetting public delete" ON "WebsiteSetting"
    FOR DELETE USING (true);

-- Grant permissions
GRANT ALL ON "WebsiteSetting" TO anon;
GRANT ALL ON "WebsiteSetting" TO authenticated;
GRANT ALL ON "WebsiteSetting" TO service_role;

-- Comment for documentation
COMMENT ON POLICY "WebsiteSetting public update" ON "WebsiteSetting" IS 'Allows updating client configuration including subdomain and custom_domain fields';
COMMENT ON POLICY "WebsiteSetting public insert" ON "WebsiteSetting" IS 'Allows creating new client configurations';