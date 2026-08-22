// Timezone-aware date helpers. All bot activity (cron firing, slot
// classification, log dates) is keyed to the configured IANA timezone
// (e.g. Asia/Kolkata), never the server's own local time — Railway runs
// its containers in UTC regardless of where the team actually is.

export function todayISO(timezone) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone }).format(new Date());
}

export function yesterdayISO(timezone) {
  const [y, m, d] = todayISO(timezone).split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

// A reply's slot is decided by wall-clock time, not by which prompt happens
// to still be unanswered: before 3:00 PM -> morning, 3:00 PM onward ->
// evening. This way a late reply to the morning prompt (e.g. answered at
// 3:30 PM) is correctly counted as the evening check-in.
const EVENING_CUTOFF_HOUR = 15;

export function slotForNow(timezone) {
  const hour = Number(
    new Intl.DateTimeFormat("en-US", { timeZone: timezone, hour: "2-digit", hour12: false }).format(new Date())
  );
  return hour >= EVENING_CUTOFF_HOUR ? "evening" : "morning";
}
