// Simple YYYY-MM-DD helpers. The process should be run with TZ set (or a
// server already in the target timezone) so `new Date()` reflects local time.

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function yesterdayISO() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}
