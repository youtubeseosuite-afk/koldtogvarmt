// src/lib/supabase/public.ts
// NY FIL. Supabase-klient til offentlige data (kun priserne). Ingen login og ingen cookies, så siderne kan bygges statisk og caches.
// Mangler nøglerne, gives null, og siderne bruger bare reservepriserne.

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null | undefined;

export function publicSupabase() {
  if (client !== undefined) return client;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  client = url && key ? createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } }) : null;
  return client;
}
