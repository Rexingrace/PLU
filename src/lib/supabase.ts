import { createClient } from '@supabase/supabase-js';

export const isCloudflarePreview = typeof window !== 'undefined' &&
  window.location.hostname.endsWith('.workers.dev') &&
  window.location.hostname !== 'plu.pprms.workers.dev';

const productionProxyUrl = import.meta.env.PROD && typeof window !== 'undefined'
  ? `${window.location.origin}/api/supabase`
  : undefined;
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || productionProxyUrl;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()
  || (import.meta.env.PROD ? 'plu-cloudflare-proxy' : undefined);

if ((supabaseUrl && !supabasePublishableKey) || (!supabaseUrl && supabasePublishableKey)) {
  throw new Error('Set both VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY.');
}

export const supabase = !isCloudflarePreview && supabaseUrl && supabasePublishableKey
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export const isSupabaseAuthConfigured = Boolean(supabase);
