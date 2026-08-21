import { NextRequest, NextResponse } from "next/server";
import { getSupabaseServerClient } from "@/lib/supabaseServer";

// Returns employees + their daily_logs for the last `days` days, so the
// dashboard can render the 30-day red/green grid client-side.
export async function GET(req: NextRequest) {
  const days = Number(req.nextUrl.searchParams.get("days") ?? 30);

  const end = new Date();
  const start = new Date();
  start.setDate(start.getDate() - (days - 1));

  const startDate = start.toISOString().slice(0, 10);
  const endDate = end.toISOString().slice(0, 10);

  const supabase = getSupabaseServerClient();

  const [employeesRes, logsRes] = await Promise.all([
    supabase.from("employees").select("*").order("name", { ascending: true }),
    supabase
      .from("daily_logs")
      .select("*")
      .gte("log_date", startDate)
      .lte("log_date", endDate)
      .order("log_date", { ascending: true }),
  ]);

  if (employeesRes.error) {
    return NextResponse.json({ error: employeesRes.error.message }, { status: 500 });
  }
  if (logsRes.error) {
    return NextResponse.json({ error: logsRes.error.message }, { status: 500 });
  }

  return NextResponse.json({
    startDate,
    endDate,
    employees: employeesRes.data,
    logs: logsRes.data,
  });
}
