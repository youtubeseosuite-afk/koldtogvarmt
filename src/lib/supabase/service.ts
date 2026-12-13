// src/lib/supabase/service.ts
// NY FIL. Supabase-klient med service role-nøglen. Kun til cron-jobs på serveren (skriver i affiliate_prices).
// MÅ ALDRIG importeres i en "use client"-komponent. Nøglen ligger i Vercel som SUPABASE_SERVICE_ROLE_KEY.

import { createClient } from "@supabase/supabase-js";

export function serviceSupabase() {
  if (typeof window !== "undefined") throw new Error("Service-klienten må kun bruges på serveren");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("NEXT_PUBLIC_SUPABASE_URL eller SUPABASE_SERVICE_ROLE_KEY mangler i Vercel");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
