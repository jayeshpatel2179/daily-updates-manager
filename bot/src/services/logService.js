import { supabase } from "../supabaseClient.js";

export async function createLog({ employeeId, logDate, slot, questionText }) {
  const { data, error } = await supabase
    .from("daily_logs")
    .insert({
      employee_id: employeeId,
      log_date: logDate,
      slot,
      question_text: questionText,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

// The most recent prompt this employee hasn't answered yet — the DM reply
// listener matches an incoming message against this row.
export async function getLatestUnrepliedLog(employeeId) {
  const { data, error } = await supabase
    .from("daily_logs")
    .select("*")
    .eq("employee_id", employeeId)
    .eq("replied", false)
    .order("prompted_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data;
}

// Look up a specific (date, slot) log for an employee — used to pull the
// previous slot's task_summary/task_completed so the next prompt can
// reference it ("what about X, how's that going?").
export async function getLogForSlot(employeeId, logDate, slot) {
  const { data, error } = await supabase
    .from("daily_logs")
    .select("*")
    .eq("employee_id", employeeId)
    .eq("log_date", logDate)
    .eq("slot", slot)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function updateReply(logId, { replyText, taskSummary, taskCompleted, isIdle }) {
  const { data, error } = await supabase
    .from("daily_logs")
    .update({
      reply_text: replyText,
      replied: true,
      replied_at: new Date().toISOString(),
      task_summary: taskSummary ?? null,
      task_completed: taskCompleted ?? null,
      is_idle: isIdle ?? null,
    })
    .eq("id", logId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getLogsForEmployeeInRange(employeeId, startDate, endDate) {
  const { data, error } = await supabase
    .from("daily_logs")
    .select("*")
    .eq("employee_id", employeeId)
    .gte("log_date", startDate)
    .lte("log_date", endDate)
    .order("log_date", { ascending: true });

  if (error) throw error;
  return data;
}
