import { supabase } from "../supabaseClient.js";

export async function getActiveEmployees() {
  const { data, error } = await supabase
    .from("employees")
    .select("*")
    .eq("status", "active");

  if (error) throw error;
  return data;
}

export async function getEmployeeByDiscordId(discordUserId) {
  const { data, error } = await supabase
    .from("employees")
    .select("*")
    .eq("discord_user_id", discordUserId)
    .maybeSingle();

  if (error) throw error;
  return data;
}
