import { Client, GatewayIntentBits, Partials } from "discord.js";
import { env } from "./config/env.js";

export const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.MessageContent,
  ],
  // Partials are required to receive DM events reliably (DM channels/messages
  // are not always fully cached).
  partials: [Partials.Channel, Partials.Message],
});

export function loginDiscord() {
  return client.login(env.discordBotToken);
}
