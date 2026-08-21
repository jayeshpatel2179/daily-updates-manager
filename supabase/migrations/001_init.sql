-- Daily Check-in Bot: initial schema
-- Tables: employees, daily_logs, reports

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- employees: managed by HR from the dashboard
-- ---------------------------------------------------------------------------
create table if not exists employees (
  id               uuid primary key default gen_random_uuid(),
  employee_code    text not null unique,          -- the human-facing "Employee ID"
  name             text not null,
  discord_user_id  text not null unique,           -- Discord snowflake, used for DMs
  status           text not null default 'active' check (status in ('active', 'leave')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- daily_logs: one row per prompt sent (morning/evening) per employee per day
-- ---------------------------------------------------------------------------
create table if not exists daily_logs (
  id               uuid primary key default gen_random_uuid(),
  employee_id      uuid not null references employees(id) on delete cascade,
  log_date         date not null,
  slot             text not null check (slot in ('morning', 'evening')),
  question_text    text not null,
  reply_text       text,
  replied          boolean not null default false,
  task_summary     text,            -- short extracted description of current task (via OpenAI)
  task_completed   boolean,         -- null = unknown/not classified yet
  prompted_at      timestamptz not null default now(),
  replied_at       timestamptz,
  unique (employee_id, log_date, slot)
);

create index if not exists idx_daily_logs_employee_date on daily_logs (employee_id, log_date desc);
create index if not exists idx_daily_logs_unreplied on daily_logs (employee_id, replied) where replied = false;

-- ---------------------------------------------------------------------------
-- reports: cached AI-generated performance summaries
-- ---------------------------------------------------------------------------
create table if not exists reports (
  id             uuid primary key default gen_random_uuid(),
  employee_id    uuid not null references employees(id) on delete cascade,
  period_start   date not null,
  period_end     date not null,
  summary_text   text not null,
  generated_at   timestamptz not null default now()
);

create index if not exists idx_reports_employee on reports (employee_id, generated_at desc);

-- ---------------------------------------------------------------------------
-- updated_at trigger for employees
-- ---------------------------------------------------------------------------
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_employees_updated_at on employees;
create trigger trg_employees_updated_at
before update on employees
for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- Bot uses the service_role key (bypasses RLS) for all writes.
-- Dashboard should authenticate HR users and go through Next.js API routes
-- (also using service_role key server-side), so client-side anon access
-- is locked down by default here.
-- ---------------------------------------------------------------------------
alter table employees enable row level security;
alter table daily_logs enable row level security;
alter table reports enable row level security;

-- No public policies are created on purpose: all access goes through
-- server-side API routes / the bot, both using the service_role key.
