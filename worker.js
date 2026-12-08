export default {
  async fetch(request, env) {
    return env.ASSETS.fetch(request);
  },

  async scheduled(event, env, ctx) {
    const supabaseRestUrl = 'https://supabase.co';
    const anonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ6Ymx6Z3B1dWZqYXN4bG5oeW9mIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU3NzAyNTQsImV4cCI6MjExMTM0NjI1NH0.3RQE9jo6UCkbMbO1G-FQgoQmPzPSKxBACyocjK5HtXc';

    ctx.waitUntil(
      fetch(supabaseRestUrl, {
        method: 'GET',
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${anonKey}`,
        },
      }).then((res) => {
        console.log('[Keep-Alive Supabase] Status:', res.status, new Date().toISOString());
      }).catch((err) => {
        console.error('[Keep-Alive Supabase] Error:', err);
      })
    );
  },
};
