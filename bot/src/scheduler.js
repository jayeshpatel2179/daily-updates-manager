import cron from "node-cron";
import { env } from "./config/env.js";
import { sendDailyPrompts } from "./handlers/sendPrompt.js";

export function startScheduler() {
  cron.schedule(
    env.morningCron,
    () => sendDailyPrompts("morning").catch((err) => console.error("morning prompt run failed:", err)),
    { timezone: env.timezone }
  );

  cron.schedule(
    env.eveningCron,
    () => sendDailyPrompts("evening").catch((err) => console.error("evening prompt run failed:", err)),
    { timezone: env.timezone }
  );

  console.log(
    `Scheduler started (timezone=${env.timezone}) — morning="${env.morningCron}" evening="${env.eveningCron}"`
  );
}
