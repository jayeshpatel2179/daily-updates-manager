import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabaseServer";
import { getOpenAIClient } from "@/lib/openai";
import type { DailyLog } from "@/lib/types";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const employeeId: string | undefined = body.employee_id;
  const days: number = Number(body.days ?? 30);

  if (!employeeId) {
    return NextResponse.json({ error: "employee_id is required" }, { status: 400 });
  }

  const supabase = getSupabaseServerClient();

  const { data: employee, error: employeeError } = await supabase
    .from("employees")
    .select("*")
    .eq("id", employeeId)
    .single();

  if (employeeError || !employee) {
    return NextResponse.json({ error: "Employee not found" }, { status: 404 });
  }

  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - (days - 1));
  const startDate = start.toISOString().slice(0, 10);
  const endDate = end.toISOString().slice(0, 10);

  const { data: logs, error: logsError } = await supabase
    .from("daily_logs")
    .select("*")
    .eq("employee_id", employeeId)
    .gte("log_date", startDate)
    .lte("log_date", endDate)
    .order("log_date", { ascending: true });

  if (logsError) {
    return NextResponse.json({ error: logsError.message }, { status: 500 });
  }

  if (!logs || logs.length === 0) {
    return NextResponse.json(
      { error: "No check-in logs found for this employee in the selected range" },
      { status: 404 }
    );
  }

  const transcript = (logs as DailyLog[])
    .map((log) => {
      const status = log.replied ? `Replied: "${log.reply_text}"` : "Did NOT reply (missed check-in)";
      return `${log.log_date} [${log.slot}] Q: "${log.question_text}" -> ${status}`;
    })
    .join("\n");

  const openai = getOpenAIClient();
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
        content: `Employee: ${employee.name}\n\nCheck-in log:\n${transcript}`,
      },
    ],
    temperature: 0.4,
  });

  const summaryText = completion.choices[0].message.content?.trim() ?? "";

  const { data: savedReport, error: saveError } = await supabase
    .from("reports")
    .insert({
      employee_id: employeeId,
      period_start: startDate,
      period_end: endDate,
      summary_text: summaryText,
    })
    .select()
    .single();

  if (saveError) {
    // Report was generated fine — saving to cache failed. Still return the text.
    console.error("Failed to cache report:", saveError.message);
  }

  return NextResponse.json({
    employee_id: employeeId,
    period_start: startDate,
    period_end: endDate,
    summary_text: summaryText,
    report_id: savedReport?.id ?? null,
  });
}
