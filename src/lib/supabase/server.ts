import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';

if (typeof window !== 'undefined') {
  throw new Error('Supabase server clients must only be imported in server code.');
}

export type TypedSupabaseClient = SupabaseClient<Database>;

const CLIENT_OPTIONS = {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
};

function getSupabaseUrl(): string | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  return url ? url : null;
}

/**
 * Public server-side Supabase client (uses publishable key; subject to RLS).
 * Safe for reading publicly accessible rows such as published reviews.
 */
export function getSupabasePublicClient(): TypedSupabaseClient | null {
  const url = getSupabaseUrl();
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !key) return null;
  return createClient<Database>(url, key, CLIENT_OPTIONS);
}

let warnedMissingSecretKey = false;

/**
 * Privileged server-side Supabase client (uses secret / service_role key; bypasses RLS).
 * MUST ONLY be used in server Route Handlers — never expose to the browser.
 */
export function getSupabaseAdminClient(): TypedSupabaseClient | null {
  const url = getSupabaseUrl();
  const key =
    process.env.SUPABASE_SECRET_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) {
    if (url && !key && !warnedMissingSecretKey) {
      warnedMissingSecretKey = true;
      console.warn(
        'Supabase: NEXT_PUBLIC_SUPABASE_URL is set, but SUPABASE_SECRET_KEY is missing; server writes are skipped.',
      );
    }
    return null;
  }
  return createClient<Database>(url, key, CLIENT_OPTIONS);
}
