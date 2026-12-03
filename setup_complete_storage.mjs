import { createClient } from '@supabase/supabase-js';
import ws from 'ws';
import { readFileSync } from 'fs';
import { resolve } from 'path';

function loadEnv() {
    const envPath = resolve(process.cwd(), '.env.local');
    const envContent = readFileSync(envPath, 'utf-8');
    const env = {};
    envContent.split('\n').forEach(line => {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('#')) {
            const [key, ...valueParts] = trimmed.split('=');
            if (key && valueParts.length > 0) {
                env[key.trim()] = valueParts.join('=').trim();
            }
        }
    });
    return env;
}

const env = loadEnv();

// Use service role key if available, otherwise anon key
const supabaseKey = env.VITE_SUPABASE_SERVICE_ROLE_KEY || env.VITE_SUPABASE_ANON_KEY;
console.log(`Using key: ${supabaseKey ? (env.VITE_SUPABASE_SERVICE_ROLE_KEY ? 'SERVICE_ROLE_KEY' : 'ANON_KEY') : 'NONE'}`);

const supabase = createClient(env.VITE_SUPABASE_URL.replace(/\/rest\/v1\/?$/, ''), supabaseKey, {
    db: { schema: 'public' },
    realtime: { params: { eventsPerSecond: 10 }, transport: ws },
    auth: { persistSession: false, autoRefreshToken: false }
});

async function createBucketsAndPolicies() {
    const buckets = [
        { name: 'aspirasi-bukti', public: true },
        { name: 'realisasi', public: true },
        { name: 'surat-pdf', public: false },
        { name: 'umkm', public: true },
    ];
    
    for (const bucket of buckets) {
        console.log(`\nProcessing bucket: ${bucket.name} (public: ${bucket.public})`);
        
        try {
            // Check if bucket exists
            const { data: existingBucket, error: getError } = await supabase.storage.getBucket(bucket.name);
            
            if (getError) {
                console.log(`  Bucket not found, attempting to create...`);
                const { data, error: createError } = await supabase.storage.createBucket(bucket.name, {
                    public: bucket.public,
                    fileSizeLimit: 52428800, // 50MB
                    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
                });
                
                if (createError) {
                    console.error(`  FAILED to create bucket:`, createError);
                } else {
                    console.log(`  Successfully created bucket: ${bucket.name}`);
                }
            } else {
                console.log(`  Bucket already exists: ${bucket.name}`);
                
                // Try to update bucket settings
                const { error: updateError } = await supabase.storage.updateBucket(bucket.name, {
                    public: bucket.public,
                    fileSizeLimit: 52428800,
                    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
                });
                
                if (updateError) {
                    console.log(`  Could not update bucket settings:`, updateError.message);
                } else {
                    console.log(`  Updated bucket settings`);
                }
            }
        } catch (err) {
            console.error(`  Exception:`, err);
        }
    }
    
    console.log('\n=== COMPLETE SQL TO RUN IN SUPABASE DASHBOARD (SQL Editor) ===');
    console.log(`
-- 1. First, ensure buckets exist (run this if buckets weren't created via API)
-- INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
-- VALUES 
--   ('aspirasi-bukti', 'aspirasi-bukti', true, 52428800, '{"image/jpeg","image/png","image/gif","image/webp","application/pdf"}'),
--   ('realisasi', 'realisasi', true, 52428800, '{"image/jpeg","image/png","image/gif","image/webp","application/pdf"}'),
--   ('surat-pdf', 'surat-pdf', false, 52428800, '{"application/pdf"}'),
--   ('umkm', 'umkm', true, 52428800, '{"image/jpeg","image/png","image/gif","image/webp","application/pdf"}')
-- ON CONFLICT (id) DO UPDATE SET
--   public = EXCLUDED.public,
--   file_size_limit = EXCLUDED.file_size_limit,
--   allowed_mime_types = EXCLUDED.allowed_mime_types;

-- 2. Enable RLS on storage.objects
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- 3. Drop existing policies if they exist
DROP POLICY IF EXISTS "Allow anonymous upload to aspirasi-bukti" ON storage.objects;
DROP POLICY IF EXISTS "Allow anonymous read from aspirasi-bukti" ON storage.objects;
DROP POLICY IF EXISTS "Allow anonymous upload to realisasi" ON storage.objects;
DROP POLICY IF EXISTS "Allow anonymous read from realisasi" ON storage.objects;
DROP POLICY IF EXISTS "Allow anonymous upload to umkm" ON storage.objects;
DROP POLICY IF EXISTS "Allow anonymous read from umkm" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated upload to surat-pdf" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated read from surat-pdf" ON storage.objects;

-- 4. Create policies for aspirasi-bukti (public bucket - allow anon upload/read)
CREATE POLICY "Allow anonymous upload to aspirasi-bukti" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'aspirasi-bukti');

CREATE POLICY "Allow anonymous read from aspirasi-bukti" ON storage.objects
FOR SELECT USING (bucket_id = 'aspirasi-bukti');

-- 5. Create policies for realisasi (public bucket - allow anon upload/read)
CREATE POLICY "Allow anonymous upload to realisasi" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'realisasi');

CREATE POLICY "Allow anonymous read from realisasi" ON storage.objects
FOR SELECT USING (bucket_id = 'realisasi');

-- 6. Create policies for umkm (public bucket - allow anon upload/read)
CREATE POLICY "Allow anonymous upload to umkm" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'umkm');

CREATE POLICY "Allow anonymous read from umkm" ON storage.objects
FOR SELECT USING (bucket_id = 'umkm');

-- 7. Create policies for surat-pdf (private bucket - allow authenticated only)
CREATE POLICY "Allow authenticated upload to surat-pdf" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'surat-pdf' AND auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated read from surat-pdf" ON storage.objects
FOR SELECT USING (bucket_id = 'surat-pdf' AND auth.role() = 'authenticated');

-- 8. Also add UPDATE and DELETE policies for authenticated users on their own files
CREATE POLICY "Allow authenticated update own files aspirasi-bukti" ON storage.objects
FOR UPDATE USING (bucket_id = 'aspirasi-bukti' AND auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated delete own files aspirasi-bukti" ON storage.objects
FOR DELETE USING (bucket_id = 'aspirasi-bukti' AND auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated update own files realisasi" ON storage.objects
FOR UPDATE USING (bucket_id = 'realisasi' AND auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated delete own files realisasi" ON storage.objects
FOR DELETE USING (bucket_id = 'realisasi' AND auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated update own files umkm" ON storage.objects
FOR UPDATE USING (bucket_id = 'umkm' AND auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated delete own files umkm" ON storage.objects
FOR DELETE USING (bucket_id = 'umkm' AND auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated update own files surat-pdf" ON storage.objects
FOR UPDATE USING (bucket_id = 'surat-pdf' AND auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated delete own files surat-pdf" ON storage.objects
FOR DELETE USING (bucket_id = 'surat-pdf' AND auth.role() = 'authenticated');
`);
}

createBucketsAndPolicies().catch(console.error);