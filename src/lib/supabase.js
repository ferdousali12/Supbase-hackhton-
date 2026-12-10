import { createClient } from '@supabase/supabase-js'

// Public fallback so the deployed app works if hosting env vars are missing.
// This is a publishable key, safe to expose in the browser. Never put a secret
// or service_role key in client code.
const FALLBACK_SUPABASE_URL = 'https://vxljsbdbabcxltkrawci.supabase.co'
const FALLBACK_SUPABASE_KEY = 'sb_publishable_KqCk8atBgSWp2AQMC4JIQw_I5uywoK-'

const envUrl = import.meta.env.VITE_SUPABASE_URL
const envKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

const supabaseUrl = envUrl || FALLBACK_SUPABASE_URL
const candidateKey = envKey || FALLBACK_SUPABASE_KEY
const supabaseKey = candidateKey.startsWith('sb_publishable_') ? candidateKey : ''

export const supabase =
  supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null

export const supabaseConfigError =
  'Missing Supabase config. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local (see .env.example), then restart the dev server.'
