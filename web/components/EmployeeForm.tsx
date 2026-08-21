"use client";

import { useState } from "react";
import type { Employee } from "@/lib/types";
import { IconPlus } from "./icons";

export default function EmployeeForm({ onCreated }: { onCreated: (employee: Employee) => void }) {
  const [employeeCode, setEmployeeCode] = useState("");
  const [name, setName] = useState("");
  const [discordUserId, setDiscordUserId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          employee_code: employeeCode,
          name,
          discord_user_id: discordUserId,
          status: "active",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add employee");
      onCreated(data as Employee);
      setEmployeeCode("");
      setName("");
      setDiscordUserId("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="form-row" onSubmit={handleSubmit}>
      <div className="field">
        <label htmlFor="employee_code">Employee ID</label>
        <input
          id="employee_code"
          value={employeeCode}
          onChange={(e) => setEmployeeCode(e.target.value)}
          required
        />
      </div>
      <div className="field">
        <label htmlFor="name">Name</label>
        <input id="name" value={name} onChange={(e) => setName(e.target.value)} required />
      </div>
      <div className="field">
        <label htmlFor="discord_user_id">Discord User ID</label>
        <input
          id="discord_user_id"
          value={discordUserId}
          onChange={(e) => setDiscordUserId(e.target.value)}
          placeholder="e.g. 123456789012345678"
          required
        />
      </div>
      <button className="btn" type="submit" disabled={submitting}>
        <IconPlus size={15} />
        {submitting ? "Adding..." : "Add Employee"}
      </button>
      {error && <span className="error-text">{error}</span>}
    </form>
  );
}
