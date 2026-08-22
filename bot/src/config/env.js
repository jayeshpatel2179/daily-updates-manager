import "dotenv/config";

function required(name) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  discordBotToken: required("DISCORD_BOT_TOKEN"),
  supabaseUrl: required("SUPABASE_URL"),
  supabaseServiceRoleKey: required("SUPABASE_SERVICE_ROLE_KEY"),
  openaiApiKey: required("OPENAI_API_KEY"),
  timezone: process.env.TIMEZONE || "UTC",
  morningCron: process.env.MORNING_CRON || "0 9 * * 1-5",
  eveningCron: process.env.EVENING_CRON || "0 16 * * 1-5",
  triggerSecret: required("TRIGGER_SECRET"),
  port: Number(process.env.PORT) || 8787,
};
