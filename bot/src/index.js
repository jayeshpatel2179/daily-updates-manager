import { client, loginDiscord } from "./discordClient.js";
import { registerReplyHandler } from "./handlers/handleReply.js";
import { startScheduler } from "./scheduler.js";

client.once("ready", () => {
  console.log(`Bot logged in as ${client.user.tag}`);
  startScheduler();
});

registerReplyHandler();

loginDiscord().catch((err) => {
  console.error("Failed to log in to Discord:", err);
  process.exit(1);
});
