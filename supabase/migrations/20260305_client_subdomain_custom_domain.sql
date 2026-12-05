-- Migration: Add subdomain and custom_domain fields to WebsiteSetting for multi-tenant routing
-- Created: 2026-03-05

-- Add subdomain and custom_domain columns to WebsiteSetting table
-- These columns are stored in the data JSONB column, but we add top-level columns for easier querying

-- Since WebsiteSetting uses JSONB in 'data' column, we need to ensure the fields are properly handled
-- We'll add indexes on the JSONB fields for performance

-- Create indexes for subdomain and custom_domain lookups
CREATE INDEX IF NOT EXISTS idx_website_setting_subdomain ON "WebsiteSetting" ((data->>'subdomain'));
CREATE INDEX IF NOT EXISTS idx_website_setting_custom_domain ON "WebsiteSetting" ((data->>'custom_domain'));

-- Add a unique constraint on subdomain (when not null) to prevent duplicates
-- Note: In Postgres, partial unique index allows multiple NULL values
CREATE UNIQUE INDEX IF NOT EXISTS uq_website_setting_subdomain ON "WebsiteSetting" ((data->>'subdomain')) 
    WHERE (data->>'subdomain') IS NOT NULL AND (data->>'subdomain') <> '';

CREATE UNIQUE INDEX IF NOT EXISTS uq_website_setting_custom_domain ON "WebsiteSetting" ((data->>'custom_domain')) 
    WHERE (data->>'custom_domain') IS NOT NULL AND (data->>'custom_domain') <> '';

-- Grant permissions
GRANT ALL ON "WebsiteSetting" TO service_role;

-- Comment for documentation
COMMENT ON INDEX idx_website_setting_subdomain IS 'Index for subdomain-based tenant routing';
COMMENT ON INDEX idx_website_setting_custom_domain IS 'Index for custom domain-based tenant routing';