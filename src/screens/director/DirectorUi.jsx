/** Small shared pieces for Director pages: page header, card, spinner, program dropdown, status chip. */
import React from "react";

/** Page title and subtitle. */
export function DirectorHeader({ title, subtitle, right = null }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 bg-white px-4 py-4 sm:px-6 lg:px-8 dark:border-[#1b2c2e] dark:bg-[#0c181a]">
      <div className="min-w-0">
        <h1 className="text-xl font-semibold text-gray-900 dark:text-white">{title}</h1>
        {subtitle ? <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{subtitle}</p> : null}
      </div>
      {right ? <div className="w-full sm:w-auto">{right}</div> : null}
    </div>
  );
}

/** White rounded box. */
export function Card({ children, className = "" }) {
  return (
    <div className={`rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-[#1b2c2e] dark:bg-[#0c181a] ${className}`}>
      {children}
    </div>
  );
}

/** Loading spinner. */
export function Spinner() {
  return (
    <div className="flex min-h-32 items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-emerald-600" />
    </div>
  );
}

/** Dropdown of programs. allowAll adds "All programs" (value ""). */
export function ProgramSelect({ programs, value, onChange, allowAll = false }) {
  return (
    <select
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
      className="w-full max-w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-800 sm:w-auto dark:border-[#1b2c2e] dark:bg-[#071113] dark:text-white"
    >
      {allowAll && <option value="">All programs</option>}
      {programs.map((p) => (
        <option key={p.programId} value={p.programId}>
          {p.programCode} — {p.programName}
        </option>
      ))}
    </select>
  );
}

const STATUS_STYLE = {
  Approved: "bg-emerald-100 text-emerald-800",
  Submitted: "bg-amber-100 text-amber-800",
  Rejected: "bg-red-100 text-red-800",
  Open: "bg-gray-100 text-gray-700",
};

/** Small coloured label for a folder status. */
export function StatusChip({ status }) {
  const s = status || "Open";
  return <span className={`rounded-full px-2 py-0.5 text-xs font-bold ${STATUS_STYLE[s] || STATUS_STYLE.Open}`}>{s}</span>;
}

/** Thin progress bar with the % number. */
export function ProgressBar({ value }) {
  const v = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 w-24 overflow-hidden rounded-full bg-gray-200 dark:bg-[#1b2c2e]">
        <div className="h-full rounded-full bg-emerald-600" style={{ width: `${v}%` }} />
      </div>
      <span className="text-xs font-bold text-gray-700 dark:text-gray-300">{v.toFixed(0)}%</span>
    </div>
  );
}
