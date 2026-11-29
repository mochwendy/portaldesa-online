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

async function createBuckets() {
    const buckets = [
        { name: 'umkm', public: true },
        { name: 'surat-pdf', public: false },
        { name: 'aspirasi-bukti', public: true },
        { name: 'realisasi', public: true },
    ];
    
    for (const bucket of buckets) {
        try {
            const { data, error } = await supabase.storage.createBucket(bucket.name, {
                public: bucket.public,
                fileSizeLimit: 52428800,
                allowedMimeTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
            });
            
            if (error) {
                if (error.statusCode === 409) {
                    console.log(`Bucket '${bucket.name}' already exists`);
                } else {
                    console.error(`Error creating bucket '${bucket.name}':`, error);
                }
            } else {
                console.log(`Created bucket '${bucket.name}' with public=${bucket.public}`);
            }
        } catch (err) {
            console.error(`Exception creating bucket '${bucket.name}':`, err);
        }
    }
}

createBuckets().catch(console.error);