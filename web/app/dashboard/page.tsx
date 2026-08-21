"use client";

import { useState } from "react";
import AttendanceGrid from "@/components/AttendanceGrid";
import ReportModal from "@/components/ReportModal";
import type { Employee } from "@/lib/types";

export default function DashboardPage() {
  const [reportEmployee, setReportEmployee] = useState<Employee | null>(null);

  return (
    <div>
      <div className="page-head">
        <h1>Check-in Activity</h1>
        <p>
          Last 30 days, two cells per day (AM / PM). Green = replied, red = no reply. Click a cell for the
          full Q&amp;A, or hover an employee's name to generate an AI performance report.
        </p>
      </div>

      <div className="panel">
        <AttendanceGrid onSelectEmployee={setReportEmployee} />
      </div>

      {reportEmployee && <ReportModal employee={reportEmployee} onClose={() => setReportEmployee(null)} />}
    </div>
  );
}
