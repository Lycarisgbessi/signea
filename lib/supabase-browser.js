import { createClient } from '@supabase/supabase-js';

let client = null;

// Client navigateur (clé publique anon + session utilisateur)
export function supabase() {
  if (!client) {
    client = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
  }
  return client;
}
