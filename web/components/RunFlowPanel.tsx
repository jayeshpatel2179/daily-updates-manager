"use client";

import { useState } from "react";
import type { Employee, Slot, TriggerResponse } from "@/lib/types";
import { IconSparkles, IconCheckCircle, IconAlertCircle } from "./icons";

export default function RunFlowPanel({ employees }: { employees: Employee[] }) {
  const active = employees.filter((e) => e.status === "active");
  const [slot, setSlot] = useState<Slot>("morning");
  const [mode, setMode] = useState<"all" | "selected">("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TriggerResponse | null>(null);

  function toggle(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function run() {
    if (mode === "selected" && selected.size === 0) {
      setError("Pick at least one employee, or switch to \"All active\".");
      return;
    }
    setRunning(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/trigger", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slot,
          employeeIds: mode === "selected" ? Array.from(selected) : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Trigger failed");
      setResult(data as TriggerResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="panel">
      <div className="panel-head">
        <h2>Run flow manually</h2>
      </div>
      <p className="muted" style={{ marginTop: -8, marginBottom: 16 }}>
        Sends the morning or evening check-in prompt right now, outside the 9am/4pm schedule.
      </p>

      <div className="run-flow-row">
        <div className="run-flow-slot">
          <button
            type="button"
            className={`btn btn-sm ${slot === "morning" ? "" : "btn-secondary"}`}
            onClick={() => setSlot("morning")}
          >
            Morning
          </button>
          <button
            type="button"
            className={`btn btn-sm ${slot === "evening" ? "" : "btn-secondary"}`}
            onClick={() => setSlot("evening")}
          >
            Evening
          </button>
        </div>

        <div className="run-flow-mode">
          <label className="radio-label">
            <input type="radio" checked={mode === "all"} onChange={() => setMode("all")} />
            All active ({active.length})
          </label>
          <label className="radio-label">
            <input type="radio" checked={mode === "selected"} onChange={() => setMode("selected")} />
            Selected only
          </label>
        </div>

        <button className="btn btn-sm" onClick={run} disabled={running}>
          <IconSparkles size={13} />
          {running ? "Running..." : "Run Flow"}
        </button>
      </div>

      {mode === "selected" && (
        <div className="run-flow-checklist">
          {active.map((e) => (
            <label key={e.id} className="checkbox-label">
              <input type="checkbox" checked={selected.has(e.id)} onChange={() => toggle(e.id)} />
              {e.name}
            </label>
          ))}
          {active.length === 0 && <p className="muted">No active employees.</p>}
        </div>
      )}

      {error && <p className="error-text">{error}</p>}

      {result && (
        <div className="run-flow-results">
          {result.results.map((r) => (
            <div key={r.employeeId} className={`run-flow-result-row ${r.ok ? "status-green" : "status-red"}`}>
              {r.ok ? <IconCheckCircle size={13} /> : <IconAlertCircle size={13} />}
              <span>{r.name}</span>
              {!r.ok && <span className="muted">— {r.error}</span>}
            </div>
          ))}
          {result.results.length === 0 && <p className="muted">No matching active employees.</p>}
        </div>
      )}
    </div>
  );
}
