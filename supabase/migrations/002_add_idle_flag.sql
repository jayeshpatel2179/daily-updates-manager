-- Adds a third reply state: "idle" (employee replied but has no task /
-- is waiting for work), shown as yellow in the dashboard instead of green.

alter table daily_logs add column if not exists is_idle boolean;
