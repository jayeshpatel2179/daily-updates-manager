import { ChannelType } from "discord.js";
import { client } from "../discordClient.js";
import { getEmployeeByDiscordId } from "../services/employeeService.js";
import { getLatestUnrepliedLog, getLogForSlot, updateReply } from "../services/logService.js";
import { classifyReply } from "../services/openaiService.js";

const ACKS = [
  "Nice, carry on!",
  "Sounds good, keep going!",
  "Got it, keep it up!",
  "Great, keep pushing!",
  "Awesome, stay on it!",
];

function randomAck() {
  return ACKS[Math.floor(Math.random() * ACKS.length)];
}

export function registerReplyHandler() {
  client.on("messageCreate", async (message) => {
    try {
      if (message.author.bot) return;
      if (message.channel.type !== ChannelType.DM) return;

      const employee = await getEmployeeByDiscordId(message.author.id);
      if (!employee) return; // message from someone not in the employee table

      const pendingLog = await getLatestUnrepliedLog(employee.id);
      if (!pendingLog) {
        await message.reply("No active check-in right now — I'll ping you at the next scheduled time.");
        return;
      }

      // For an evening reply, the "previous task" context is today's morning log.
      // For a morning reply, it's whatever the question already referenced.
      let previousTaskSummary = null;
      if (pendingLog.slot === "evening") {
        const morningLog = await getLogForSlot(employee.id, pendingLog.log_date, "morning");
        previousTaskSummary = morningLog?.task_summary ?? null;
      }

      const classification = await classifyReply(message.content, previousTaskSummary);

      await updateReply(pendingLog.id, {
        replyText: message.content,
        taskSummary: classification.task_summary,
        taskCompleted: classification.completed,
      });

      await message.reply(randomAck());
      console.log(`[reply] ${employee.name} (${pendingLog.slot}) -> logged`);
    } catch (err) {
      console.error("handleReply error:", err);
    }
  });
}
