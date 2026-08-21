"use client";

import { useEffect, useMemo, useState } from "react";
import type { DailyLog, Employee } from "@/lib/types";
import { IconSparkles } from "./icons";

interface LogsResponse {
  startDate: string;
  endDate: string;
  employees: Employee[];
  logs: DailyLog[];
}

function buildDateRange(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  const cur = new Date(startDate + "T00:00:00");
  const end = new Date(endDate + "T00:00:00");
  while (cur <= end) {
    dates.push(cur.toISOString().slice(0, 10));
    cur.setDate(cur.getDate() + 1);
  }
  return dates;
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase() || "?";
}

export default function AttendanceGrid({
  onSelectEmployee,
}: {
  onSelectEmployee: (employee: Employee) => void;
}) {
  const [data, setData] = useState<LogsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState<DailyLog | null>(null);

  useEffect(() => {
    fetch("/api/logs?days=30")
      .then((res) => res.json())
      .then((d) => setData(d))
      .finally(() => setLoading(false));
  }, []);

  const dates = useMemo(() => (data ? buildDateRange(data.startDate, data.endDate) : []), [data]);

  const logMap = useMemo(() => {
    const map = new Map<string, DailyLog>();
    data?.logs.forEach((log) => {
      map.set(`${log.employee_id}|${log.log_date}|${log.slot}`, log);
    });
    return map;
  }, [data]);

  const stats = useMemo(() => {
    if (!data) return null;
    const activeCount = data.employees.filter((e) => e.status === "active").length;
    const total = data.logs.length;
    const replied = data.logs.filter((l) => l.replied).length;
    const replyRate = total > 0 ? Math.round((replied / total) * 100) : 0;
    const today = new Date().toISOString().slice(0, 10);
    const missedToday = data.logs.filter((l) => l.log_date === today && !l.replied).length;
    return { activeCount, replyRate, missedToday };
  }, [data]);

  if (loading) return <p className="muted">Loading...</p>;
  if (!data) return <p className="muted">Failed to load data.</p>;

  return (
    <div>
      {stats && (
        <div className="stat-row">
          <div className="stat-card">
            <div className="stat-label">Active Employees</div>
            <div className="stat-value">{stats.activeCount}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">30-Day Reply Rate</div>
            <div className={`stat-value ${stats.replyRate >= 80 ? "green" : stats.replyRate < 50 ? "red" : ""}`}>
              {stats.replyRate}%
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Missed Today</div>
            <div className={`stat-value ${stats.missedToday > 0 ? "red" : "green"}`}>{stats.missedToday}</div>
          </div>
        </div>
      )}

      <div className="grid-wrap">
        <table className="grid-table">
          <thead>
            <tr>
              <th className="emp-col">Employee</th>
              {dates.map((date) => (
                <th key={date}>{date.slice(5)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.employees.map((employee) => (
              <tr key={employee.id}>
                <td className="emp-col">
                  <div className="emp-row-name">
                    <span className="emp-avatar">{initials(employee.name)}</span>
                    <span className="emp-name-text">{employee.name}</span>
                    {employee.status === "leave" && <span className="badge badge-leave">leave</span>}
                    <button className="btn btn-secondary btn-sm report-btn" onClick={() => onSelectEmployee(employee)}>
                      <IconSparkles size={12} />
                      Report
                    </button>
                  </div>
                </td>
                {dates.map((date) => {
                  const morning = logMap.get(`${employee.id}|${date}|morning`);
                  const evening = logMap.get(`${employee.id}|${date}|evening`);
                  return (
                    <td key={date}>
                      <div className="slot-pair">
                        <Cell log={morning} label="AM" onClick={setSelectedLog} />
                        <Cell log={evening} label="PM" onClick={setSelectedLog} />
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="legend">
        <div className="legend-item">
          <span className="legend-swatch" style={{ background: "var(--green)" }} />
          Replied
        </div>
        <div className="legend-item">
          <span className="legend-swatch" style={{ background: "var(--red)" }} />
          No reply
        </div>
        <div className="legend-item">
          <span className="legend-swatch" style={{ background: "var(--border-soft)" }} />
          No check-in
        </div>
      </div>

      {selectedLog && <LogDetailModal log={selectedLog} onClose={() => setSelectedLog(null)} />}
    </div>
  );
}

function Cell({ log, label, onClick }: { log?: DailyLog; label: string; onClick: (log: DailyLog) => void }) {
  if (!log) {
    return (
      <span className="cell-wrap">
        <span className="cell cell-empty" />
      </span>
    );
  }
  return (
    <span className="cell-wrap" onClick={() => onClick(log)}>
      <span className={`cell ${log.replied ? "cell-green" : "cell-red"}`} />
      <span className="cell-tooltip">
        {label} — {log.replied ? "replied" : "no reply"}
      </span>
    </span>
  );
}

function LogDetailModal({ log, onClose }: { log: DailyLog; onClose: () => void }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>
            {log.log_date} — {log.slot}
          </h2>
          <span className={`badge ${log.replied ? "badge-active" : "badge-leave"}`}>
            {log.replied ? "replied" : "no reply"}
          </span>
        </div>
        <p className="muted">Question</p>
        <p>{log.question_text}</p>
        <p className="muted">Reply</p>
        <p>{log.replied ? log.reply_text : "No reply received."}</p>
        <div className="close-row">
          <button className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
