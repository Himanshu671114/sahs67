import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = (
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) ||
  (import.meta.env.NEXT_PUBLIC_SUPABASE_URL as string | undefined)
)?.trim();
const supabaseKey = (
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) ||
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ||
  (import.meta.env.NEXT_PUBLIC_SUPABASE_ANON_KEY as string | undefined) ||
  (import.meta.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY as string | undefined)
)?.trim();

export const missingSupabaseEnvVars: string[] = [
  ...(!supabaseUrl ? ['VITE_SUPABASE_URL'] : []),
  ...(!supabaseKey ? ['VITE_SUPABASE_ANON_KEY'] : []),
];

export const isSupabaseConfigured = missingSupabaseEnvVars.length === 0;

let client: SupabaseClient | null = null;

if (isSupabaseConfigured && supabaseUrl && supabaseKey) {
  client = createClient(supabaseUrl, supabaseKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    realtime: {
      params: {
        eventsPerSecond: 10,
      },
    },
  });
}

export function getSupabaseClient(): SupabaseClient {
  if (!client) {
    throw new Error(
      `Supabase is not configured. Missing environment variable(s): ${missingSupabaseEnvVars.join(', ')}`
    );
  }
  return client;
}

export const supabase = client;
