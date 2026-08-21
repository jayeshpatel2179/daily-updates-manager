"use client";

import { useMemo } from "react";
import type { DailyLog, LogsResponse, Slot } from "@/lib/types";
import { IconCheckCircle, IconAlertCircle, IconClock } from "./icons";

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase() || "?";
}

function formatTime(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function SlotBubble({ slot, log }: { slot: Slot; log?: DailyLog }) {
  const label = slot === "morning" ? "Morning" : "Evening";

  if (!log) {
    return (
      <div className="checkin-bubble bubble-empty">
        <div className="bubble-head">
          <span className="bubble-slot">{label}</span>
          <span className="bubble-status muted-text">not sent yet</span>
        </div>
      </div>
    );
  }

  if (!log.replied) {
    return (
      <div className="checkin-bubble bubble-red">
        <div className="bubble-head">
          <span className="bubble-slot">{label}</span>
          <span className="bubble-status status-red">
            <IconAlertCircle size={13} />
            no reply
          </span>
        </div>
        <p className="bubble-question">Asked: "{log.question_text}"</p>
      </div>
    );
  }

  if (log.is_idle) {
    return (
      <div className="checkin-bubble bubble-yellow">
        <div className="bubble-head">
          <span className="bubble-slot">{label}</span>
          <span className="bubble-status status-yellow">
            <IconClock size={13} />
            no task {formatTime(log.replied_at)}
          </span>
        </div>
        <p className="bubble-reply">"{log.reply_text}"</p>
      </div>
    );
  }

  return (
    <div className="checkin-bubble bubble-green">
      <div className="bubble-head">
        <span className="bubble-slot">{label}</span>
        <span className="bubble-status status-green">
          <IconCheckCircle size={13} />
          replied {formatTime(log.replied_at)}
        </span>
      </div>
      <p className="bubble-reply">"{log.reply_text}"</p>
    </div>
  );
}

export default function TodayCheckins({ data }: { data: LogsResponse }) {
  const todayISO = new Date().toISOString().slice(0, 10);

  const byEmployee = useMemo(() => {
    const map = new Map<string, { morning?: DailyLog; evening?: DailyLog }>();
    data.logs
      .filter((log) => log.log_date === todayISO)
      .forEach((log) => {
        const entry = map.get(log.employee_id) || {};
        entry[log.slot] = log;
        map.set(log.employee_id, entry);
      });
    return map;
  }, [data.logs, todayISO]);

  const activeEmployees = data.employees.filter((e) => e.status === "active");

  return (
    <div className="checkin-grid">
      {activeEmployees.map((employee) => {
        const logs = byEmployee.get(employee.id);
        return (
          <div key={employee.id} className="checkin-card">
            <div className="checkin-card-head">
              <span className="emp-avatar">{initials(employee.name)}</span>
              <span className="emp-name-text">{employee.name}</span>
            </div>
            <SlotBubble slot="morning" log={logs?.morning} />
            <SlotBubble slot="evening" log={logs?.evening} />
          </div>
        );
      })}
      {activeEmployees.length === 0 && <p className="muted">No active employees yet.</p>}
    </div>
  );
}
