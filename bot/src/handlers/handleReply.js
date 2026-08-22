import { ChannelType } from "discord.js";
import { client } from "../discordClient.js";
import { env } from "../config/env.js";
import { getEmployeeByDiscordId } from "../services/employeeService.js";
import { createLog, getLatestUnrepliedLog, getLogForSlot, updateReply } from "../services/logService.js";
import { classifyReply } from "../services/openaiService.js";
import { slotForNow, todayISO } from "../utils/date.js";

const ACKS = [
  "Nice, carry on!",
  "Sounds good, keep going!",
  "Got it, keep it up!",
  "Great, keep pushing!",
  "Awesome, stay on it!",
];

const IDLE_ACKS = [
  "Got it, sit tight — reach out if you need something to work on.",
  "Noted, I'll check in again next slot.",
  "Alright, let us know once you're assigned something.",
];

function randomAck(isIdle) {
  const pool = isIdle ? IDLE_ACKS : ACKS;
  return pool[Math.floor(Math.random() * pool.length)];
}

const FALLBACK_QUESTION = {
  morning: "What are you working on today?",
  evening: "What did you work on today?",
};

// A reply's slot is decided by the time of day it arrives (see
// slotForNow — 3:00 PM IST cutoff), not by which prompt is still pending.
// That way a late reply to the morning prompt still counts as the evening
// check-in once it's past the cutoff.
async function resolveTargetLog(employee) {
  const slot = slotForNow(env.timezone);
  const logDate = todayISO(env.timezone);

  const log = await getLogForSlot(employee.id, logDate, slot);
  if (log) return log.replied ? null : log;

  // Bot hasn't sent this slot's prompt yet (employee messaged proactively) —
  // still record it under the slot that matches the time of day.
  return createLog({ employeeId: employee.id, logDate, slot, questionText: FALLBACK_QUESTION[slot] });
}

export function registerReplyHandler() {
  client.on("messageCreate", async (message) => {
    try {
      if (message.author.bot) return;
      if (message.channel.type !== ChannelType.DM) return;

      const employee = await getEmployeeByDiscordId(message.author.id);
      if (!employee) return; // message from someone not in the employee table

      // Today's slot for "now" is already answered — fall back to any other
      // still-pending prompt rather than silently dropping the message.
      const pendingLog = (await resolveTargetLog(employee)) ?? (await getLatestUnrepliedLog(employee.id));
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
        isIdle: classification.idle,
      });

      await message.reply(randomAck(classification.idle));
      console.log(`[reply] ${employee.name} (${pendingLog.slot}) -> logged`);
    } catch (err) {
      console.error("handleReply error:", err);
    }
  });
}
