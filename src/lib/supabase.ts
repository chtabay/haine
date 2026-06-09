import { createClient } from '@supabase/supabase-js';

// Projet Supabase "Pyramides" (prototype). URL + clé publishable sont publiques
// par design (sécurité assurée par la RLS), donc OK à committer.
const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL ?? 'https://alvxrjftenialifyktyz.supabase.co';
const SUPABASE_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ?? 'sb_publishable_JTwbhl8YTGJ9dPUmIwxctQ_vlu96NgE';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
