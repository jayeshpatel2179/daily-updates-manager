export type EmployeeStatus = "active" | "leave";

export interface Employee {
  id: string;
  employee_code: string;
  name: string;
  discord_user_id: string;
  status: EmployeeStatus;
  created_at: string;
  updated_at: string;
}

export type Slot = "morning" | "evening";

export interface DailyLog {
  id: string;
  employee_id: string;
  log_date: string; // YYYY-MM-DD
  slot: Slot;
  question_text: string;
  reply_text: string | null;
  replied: boolean;
  task_summary: string | null;
  task_completed: boolean | null;
  is_idle: boolean | null;
  prompted_at: string;
  replied_at: string | null;
}

export interface LogsResponse {
  startDate: string;
  endDate: string;
  employees: Employee[];
  logs: DailyLog[];
}

export interface TriggerResultItem {
  employeeId: string;
  name: string;
  ok: boolean;
  error?: string;
}

export interface TriggerResponse {
  ok: boolean;
  slot: Slot;
  results: TriggerResultItem[];
}
