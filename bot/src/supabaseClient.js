import { createClient } from "@supabase/supabase-js";
import { env } from "./config/env.js";

// Service-role key: the bot needs to bypass RLS to write on behalf of every employee.
export const supabase = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
  auth: { persistSession: false },
});
