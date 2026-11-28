import React from "react";
import AppSelect from "./AppSelect.jsx";

export function programOptionLabel(program) {
  const code = String(program.programCode || "").trim();
  const name = String(program.programName || "").trim();
  if (code && name) return `${code} — ${name}`;
  return name || code || `Program ${program.programId}`;
}

/**
 * "Active Program" selector shown in the top bar (HOD, Teacher, Admin).
 * Presentational only — selection state lives in HodProgramContext.
 */
export default function ProgramSwitcher({ programs, selectedProgramId, loading, onChange }) {
  return (
    <div className="flex min-w-0 items-center">
      <div className="group flex items-center rounded-xl border border-gray-200/90 bg-white/95 shadow-xs transition hover:border-emerald-500/60 hover:shadow-sm dark:border-[#1b2c2e] dark:bg-[#0c181a] dark:hover:border-emerald-600/70">
        {/* Left Badge with Dot & Label */}
        <div className="flex items-center gap-1.5 border-r border-gray-200/70 bg-gray-50/80 px-2.5 py-1.5 rounded-l-xl dark:border-[#1b2c2e] dark:bg-[#071113]">
          <span className="flex h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.7)] animate-pulse" />
          <span className="text-[10px] font-black uppercase tracking-wider text-gray-500 dark:text-gray-400 whitespace-nowrap hidden sm:inline">
            Active Program
          </span>
        </div>

        {/* Professional Select */}
        <div className="min-w-0">
          <AppSelect
            value={selectedProgramId ?? ""}
            onChange={onChange}
            disabled={loading || programs.length === 0}
            className="app-select--program-switcher w-auto min-w-[10rem] sm:min-w-[15rem] md:min-w-[19rem] max-w-[24rem] text-xs sm:text-sm font-bold text-gray-900 dark:text-white"
            emptyLabel="No programs"
          >
            {programs.map((p) => (
              <option key={p.programId} value={p.programId}>
                {programOptionLabel(p)}
              </option>
            ))}
          </AppSelect>
        </div>
      </div>
    </div>
  );
}
