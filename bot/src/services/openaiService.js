import OpenAI from "openai";
import { env } from "../config/env.js";

const openai = new OpenAI({ apiKey: env.openaiApiKey });

/**
 * Turns a free-text reply into a short task summary + completion flag, so
 * the *next* prompt (morning <-> evening) can reference the same task
 * instead of asking a generic question.
 *
 * Falls back to a generic "their work" summary with completed=false if the
 * model call fails, so a bad API response never blocks saving the reply.
 */
export async function classifyReply(replyText, previousTaskSummary) {
  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You extract structured status info from a short daily work check-in reply. " +
            'Respond with strict JSON: {"task_summary": string, "completed": boolean}. ' +
            "task_summary is a short 3-8 word phrase naming the task being worked on " +
            "(reuse the previous task name if the reply is clearly still about it). " +
            "completed is true only if the reply clearly indicates the task is finished/done, " +
            "false if it's still in progress, blocked, or just started.",
        },
        {
          role: "user",
          content:
            `Previous task (if any): ${previousTaskSummary || "none"}\n` +
            `Employee reply: "${replyText}"`,
        },
      ],
      temperature: 0,
    });

    const parsed = JSON.parse(completion.choices[0].message.content);
    return {
      task_summary: parsed.task_summary || previousTaskSummary || "their task",
      completed: Boolean(parsed.completed),
    };
  } catch (err) {
    console.error("classifyReply failed, using fallback:", err.message);
    return { task_summary: previousTaskSummary || "their task", completed: false };
  }
}

/**
 * Builds a performance summary from an employee's daily_logs over a date
 * range. Used by the dashboard's "Generate Report" button.
 */
export async function generateReport(employeeName, logs) {
  const transcript = logs
    .map((log) => {
      const status = log.replied
        ? `Replied: "${log.reply_text}"`
        : "Did NOT reply (missed check-in)";
      return `${log.log_date} [${log.slot}] Q: "${log.question_text}" -> ${status}`;
    })
    .join("\n");

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content:
          "You are an HR assistant writing a concise performance summary for an employee " +
          "based on their daily check-in bot logs (morning/evening prompts and replies). " +
          "Cover: consistency of replies, missed check-ins, task completion pattern, and " +
          "overall communication quality. Keep it factual and to the point, 150-250 words, " +
          "plain text, no markdown headers.",
      },
      {
        role: "user",
        content: `Employee: ${employeeName}\n\nCheck-in log:\n${transcript}`,
      },
    ],
    temperature: 0.4,
  });

  return completion.choices[0].message.content.trim();
}
