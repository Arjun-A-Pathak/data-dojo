import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined

/** Prefer new publishable key; fall back to legacy anon JWT for older env files. */
function resolvePublicKey(): string | undefined {
  const publishable = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined
  const legacyAnon = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
  const key = publishable?.trim() || legacyAnon?.trim()
  return key || undefined
}

export function isSupabaseConfigured(): boolean {
  return Boolean(url?.trim() && resolvePublicKey())
}

let client: SupabaseClient | null = null

export function getSupabase(): SupabaseClient {
  if (!isSupabaseConfigured()) {
    throw new Error(
      'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY (or legacy VITE_SUPABASE_ANON_KEY).',
    )
  }
  if (!client) {
    client = createClient(url!, resolvePublicKey()!)
  }
  return client
}
