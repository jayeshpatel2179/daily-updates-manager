"use client";

import { useCallback, useEffect, useState } from "react";
import AttendanceGrid from "@/components/AttendanceGrid";
import TodayCheckins from "@/components/TodayCheckins";
import ReportModal from "@/components/ReportModal";
import type { Employee, LogsResponse } from "@/lib/types";

function IconRefresh({ spinning }: { spinning: boolean }) {
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={spinning ? "spin-icon" : undefined}
    >
      <path d="M3 12a9 9 0 0 1 15.3-6.4L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-15.3 6.4L3 16" />
      <path d="M3 21v-5h5" />
    </svg>
  );
}

export default function DashboardPage() {
  const [data, setData] = useState<LogsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [reportEmployee, setReportEmployee] = useState<Employee | null>(null);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    try {
      const res = await fetch("/api/logs?days=30", { cache: "no-store" });
      const json = await res.json();
      setData(json);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div>
      <div className="page-head" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        <div>
          <h1>Check-in Activity</h1>
          <p>Today's messages below, full 30-day history further down. Green = replied, red = no reply.</p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => load(true)} disabled={refreshing}>
          <IconRefresh spinning={refreshing} />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {loading || !data ? (
        <p className="muted">Loading...</p>
      ) : (
        <>
          <div className="panel">
            <div className="panel-head">
              <h2>Today — {new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</h2>
            </div>
            <TodayCheckins data={data} />
          </div>

          <div className="panel">
            <div className="panel-head">
              <h2>Last 30 Days</h2>
            </div>
            <AttendanceGrid data={data} onSelectEmployee={setReportEmployee} />
          </div>
        </>
      )}

      {reportEmployee && <ReportModal employee={reportEmployee} onClose={() => setReportEmployee(null)} />}
    </div>
  );
}
