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
const supabase = createClient(env.VITE_SUPABASE_URL.replace(/\/rest\/v1\/?$/, ''), env.VITE_SUPABASE_ANON_KEY, {
    db: { schema: 'public' },
    realtime: { params: { eventsPerSecond: 10 }, transport: ws },
    auth: { persistSession: false, autoRefreshToken: false }
});

async function setupStoragePolicies() {
    const buckets = ['aspirasi-bukti', 'realisasi', 'surat-pdf', 'umkm'];
    
    for (const bucketName of buckets) {
        console.log(`\nSetting up policies for bucket: ${bucketName}`);
        
        try {
            // Check if bucket exists
            const { data: bucket, error: bucketError } = await supabase.storage.getBucket(bucketName);
            if (bucketError) {
                console.log(`  Bucket ${bucketName} not found: ${bucketError.message}`);
                continue;
            }
            
            console.log(`  Bucket exists: ${bucketName}, public: ${bucket.public}`);
            
            // For public buckets, we need to set up policies
            // Note: Supabase storage policies are managed via SQL, not via the JS client directly
            // We'll output the SQL that needs to be run
            
        } catch (err) {
            console.error(`  Exception checking bucket ${bucketName}:`, err);
        }
    }
    
    console.log('\n=== SQL TO RUN IN SUPABASE DASHBOARD ===');
    console.log(`
-- Enable RLS on storage.objects if not already enabled
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Policy for aspirasi-bukti: Allow anonymous uploads (insert)
CREATE POLICY "Allow anonymous upload to aspirasi-bukti" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'aspirasi-bukti');

-- Policy for aspirasi-bukti: Allow anonymous reads (select)
CREATE POLICY "Allow anonymous read from aspirasi-bukti" ON storage.objects
FOR SELECT USING (bucket_id = 'aspirasi-bukti');

-- Policy for realisasi: Allow anonymous uploads (insert)
CREATE POLICY "Allow anonymous upload to realisasi" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'realisasi');

-- Policy for realisasi: Allow anonymous reads (select)
CREATE POLICY "Allow anonymous read from realisasi" ON storage.objects
FOR SELECT USING (bucket_id = 'realisasi');

-- Policy for umkm: Allow anonymous uploads (insert)
CREATE POLICY "Allow anonymous upload to umkm" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'umkm');

-- Policy for umkm: Allow anonymous reads (select)
CREATE POLICY "Allow anonymous read from umkm" ON storage.objects
FOR SELECT USING (bucket_id = 'umkm');

-- Policy for surat-pdf: Allow authenticated uploads (insert)
CREATE POLICY "Allow authenticated upload to surat-pdf" ON storage.objects
FOR INSERT WITH CHECK (bucket_id = 'surat-pdf' AND auth.role() = 'authenticated');

-- Policy for surat-pdf: Allow authenticated reads (select)
CREATE POLICY "Allow authenticated read from surat-pdf" ON storage.objects
FOR SELECT USING (bucket_id = 'surat-pdf' AND auth.role() = 'authenticated');
`);
}

setupStoragePolicies().catch(console.error);