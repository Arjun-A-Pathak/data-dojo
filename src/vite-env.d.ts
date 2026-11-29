/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string
  /** New API keys (preferred): sb_publishable_... */
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string
  /** Legacy anon JWT (fallback) */
  readonly VITE_SUPABASE_ANON_KEY?: string
  readonly VITE_SQL_API_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
