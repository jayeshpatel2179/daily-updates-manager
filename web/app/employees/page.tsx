"use client";

import { useEffect, useState } from "react";
import EmployeeForm from "@/components/EmployeeForm";
import EmployeeTable from "@/components/EmployeeTable";
import RunFlowPanel from "@/components/RunFlowPanel";
import type { Employee } from "@/lib/types";

export default function EmployeesPage() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/employees")
      .then((res) => res.json())
      .then((data) => setEmployees(data))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      <div className="page-head">
        <h1>Employees</h1>
        <p>Add or remove employees and toggle Active/Leave — the bot only messages employees marked Active.</p>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>Add employee</h2>
        </div>
        <EmployeeForm
          onCreated={(emp) =>
            setEmployees((prev) => [...prev, emp].sort((a, b) => a.name.localeCompare(b.name)))
          }
        />
      </div>

      <div className="panel">
        <div className="panel-head">
          <h2>All employees ({employees.length})</h2>
        </div>
        {loading ? (
          <p className="muted">Loading...</p>
        ) : (
          <EmployeeTable
            employees={employees}
            onUpdated={(updated) =>
              setEmployees((prev) => prev.map((e) => (e.id === updated.id ? updated : e)))
            }
            onDeleted={(id) => setEmployees((prev) => prev.filter((e) => e.id !== id))}
          />
        )}
      </div>

      {!loading && <RunFlowPanel employees={employees} />}
    </div>
  );
}
