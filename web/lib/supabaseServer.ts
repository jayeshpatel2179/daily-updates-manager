import { createClient } from "@supabase/supabase-js";

// Server-only client (service role key). Never import this from a "use client"
// component — it must only be used inside API routes / server components.
export function getSupabaseServerClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY env vars");
  }

  return createClient(url, key, { auth: { persistSession: false } });
}
