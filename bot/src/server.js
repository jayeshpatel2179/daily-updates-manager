import express from "express";
import { client } from "./discordClient.js";
import { env } from "./config/env.js";
import { sendDailyPrompts } from "./handlers/sendPrompt.js";

// Small internal HTTP API so the dashboard can trigger a check-in run
// on demand (outside the 9am/4pm cron), e.g. for testing or a missed run.
// Only reachable server-to-server (dashboard's /api/trigger route calls
// this), never exposed to the browser — guarded by a shared secret header.
export function startServer() {
  const app = express();
  app.use(express.json());

  app.post("/trigger", async (req, res) => {
    if (req.get("x-trigger-secret") !== env.triggerSecret) {
      return res.status(401).json({ error: "unauthorized" });
    }

    const { slot, employeeIds } = req.body || {};
    if (slot !== "morning" && slot !== "evening") {
      return res.status(400).json({ error: 'slot must be "morning" or "evening"' });
    }
    if (!client.isReady()) {
      return res.status(503).json({ error: "bot is not connected to Discord yet" });
    }

    try {
      const results = await sendDailyPrompts(slot, employeeIds);
      res.json({ ok: true, slot, results });
    } catch (err) {
      console.error("manual trigger failed:", err);
      res.status(500).json({ error: err.message });
    }
  });

  app.listen(env.port, () => {
    console.log(`Trigger server listening on port ${env.port}`);
  });
}
