"use client";

import { useEffect, useState } from "react";
import type { Employee } from "@/lib/types";
import { IconSparkles } from "./icons";

export default function ReportModal({ employee, onClose }: { employee: Employee; onClose: () => void }) {
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch("/api/generate-report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employee_id: employee.id, days: 30 }),
    })
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to generate report");
        if (!cancelled) setSummary(data.summary_text);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Something went wrong");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [employee.id]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <IconSparkles size={15} />
              {employee.name} — 30-Day Report
            </span>
          </h2>
        </div>
        {loading && (
          <div className="report-loading">
            <span className="spinner" />
            Generating report with OpenAI...
          </div>
        )}
        {error && <p className="error-text">{error}</p>}
        {summary && <p>{summary}</p>}
        <div className="close-row">
          <button className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
