"use client";

import { useState } from "react";
import type { Employee, EmployeeStatus } from "@/lib/types";
import { IconSwap, IconTrash } from "./icons";

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] || "") + (parts[1]?.[0] || "")).toUpperCase() || "?";
}

export default function EmployeeTable({
  employees,
  onUpdated,
  onDeleted,
}: {
  employees: Employee[];
  onUpdated: (employee: Employee) => void;
  onDeleted: (id: string) => void;
}) {
  const [busyId, setBusyId] = useState<string | null>(null);

  async function toggleStatus(employee: Employee) {
    const nextStatus: EmployeeStatus = employee.status === "active" ? "leave" : "active";
    setBusyId(employee.id);
    try {
      const res = await fetch(`/api/employees/${employee.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (res.ok) onUpdated(data as Employee);
    } finally {
      setBusyId(null);
    }
  }

  async function remove(employee: Employee) {
    if (!confirm(`Remove ${employee.name}? This deletes their check-in history.`)) return;
    setBusyId(employee.id);
    try {
      const res = await fetch(`/api/employees/${employee.id}`, { method: "DELETE" });
      if (res.ok) onDeleted(employee.id);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <table>
      <thead>
        <tr>
          <th>Employee</th>
          <th>Employee ID</th>
          <th>Discord User ID</th>
          <th>Status</th>
          <th></th>
        </tr>
      </thead>
      <tbody>
        {employees.map((employee) => (
          <tr key={employee.id}>
            <td>
              <div className="name-cell">
                <span className="emp-avatar">{initials(employee.name)}</span>
                {employee.name}
              </div>
            </td>
            <td className="mono">{employee.employee_code}</td>
            <td className="mono">{employee.discord_user_id}</td>
            <td>
              <span className={`badge ${employee.status === "active" ? "badge-active" : "badge-leave"}`}>
                {employee.status}
              </span>
            </td>
            <td>
              <div style={{ display: "flex", gap: 8, justifyContent: "flex-end" }}>
                <button
                  className="btn btn-secondary btn-sm"
                  disabled={busyId === employee.id}
                  onClick={() => toggleStatus(employee)}
                >
                  <IconSwap size={13} />
                  Mark {employee.status === "active" ? "Leave" : "Active"}
                </button>
                <button
                  className="btn btn-danger btn-sm"
                  disabled={busyId === employee.id}
                  onClick={() => remove(employee)}
                >
                  <IconTrash size={13} />
                  Remove
                </button>
              </div>
            </td>
          </tr>
        ))}
        {employees.length === 0 && (
          <tr>
            <td colSpan={5} className="empty-row">
              No employees yet — add your first one above.
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
