import { client } from "../discordClient.js";
import { env } from "../config/env.js";
import { getActiveEmployees } from "../services/employeeService.js";
import { createLog, getLogForSlot } from "../services/logService.js";
import { todayISO, yesterdayISO } from "../utils/date.js";

/**
 * Builds the question text for a given employee + slot, referencing the
 * previous slot's task where relevant:
 *  - morning: looks at YESTERDAY's evening log.
 *      - was idle (no task assigned) -> ask if they've been assigned something today
 *      - task_completed === false -> ask about that same task ("how's X going?")
 *      - otherwise (completed / no evening log) -> fresh "what are you working on today?"
 *  - evening: looks at TODAY's morning log.
 *      - was idle -> ask if anything came up today
 *      - has a task_summary -> ask how that specific task went
 *      - otherwise -> generic "what did you work on today?"
 */
async function buildQuestion(employee, slot) {
  if (slot === "morning") {
    const prevEvening = await getLogForSlot(employee.id, yesterdayISO(env.timezone), "evening");
    if (prevEvening?.is_idle) {
      return `Hey ${employee.name}, have you been assigned any task today?`;
    }
    if (prevEvening && prevEvening.task_completed === false && prevEvening.task_summary) {
      return `Hey ${employee.name}, what about ${prevEvening.task_summary}? How's that going?`;
    }
    return `Hey ${employee.name}, what are you working on today?`;
  }

  // evening
  const todayMorning = await getLogForSlot(employee.id, todayISO(env.timezone), "morning");
  if (todayMorning?.is_idle) {
    return `Hey ${employee.name}, did anything come up for you today?`;
  }
  if (todayMorning && todayMorning.task_summary) {
    return `Hey ${employee.name}, how did ${todayMorning.task_summary} go today?`;
  }
  return `Hey ${employee.name}, what did you work on today?`;
}

/**
 * Sends the given slot's prompt to active employees. Pass `employeeIds` to
 * restrict the run to a subset (used by the manual "Run flow" trigger from
 * the dashboard) — omit it to prompt every active employee (the cron path).
 */
export async function sendDailyPrompts(slot, employeeIds) {
  let employees = await getActiveEmployees();
  if (employeeIds && employeeIds.length > 0) {
    const idSet = new Set(employeeIds);
    employees = employees.filter((e) => idSet.has(e.id));
  }
  const logDate = todayISO(env.timezone);
  const results = [];

  for (const employee of employees) {
    try {
      const questionText = await buildQuestion(employee, slot);
      const user = await client.users.fetch(employee.discord_user_id);
      await user.send(questionText);
      await createLog({ employeeId: employee.id, logDate, slot, questionText });
      console.log(`[${slot}] prompted ${employee.name}`);
      results.push({ employeeId: employee.id, name: employee.name, ok: true });
    } catch (err) {
      // Most common cause: employee has DMs closed, or an invalid/stale
      // discord_user_id. Don't let one failure stop the rest of the batch.
      console.error(`[${slot}] failed to prompt ${employee.name}:`, err.message);
      results.push({ employeeId: employee.id, name: employee.name, ok: false, error: err.message });
    }
  }

  return results;
}
