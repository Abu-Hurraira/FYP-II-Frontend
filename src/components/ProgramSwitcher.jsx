/** Dropdown to switch between programs (shows "CODE - Name"). */
import React from "react";
import AppSelect from "./AppSelect.jsx";

/** Label for a program option: "CODE - Name", or whichever is available. */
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
  const byId = new Map(programs.map((p) => [String(p.programId), p]));
  // Phones show just the program code in the bar; the open menu lists full names.
  const renderValue = (opt) => {
    const p = byId.get(String(opt.value));
    const code = String(p?.programCode || "").trim();
    return (
      <>
        <span className="sm:hidden">{code || opt.label}</span>
        <span className="hidden sm:inline">{opt.label}</span>
      </>
    );
  };

  return (
    <div className="flex min-w-0 shrink-0 items-center sm:shrink">
      <div className="group flex min-w-0 items-center rounded-xl border border-gray-200/90 bg-white/95 shadow-xs transition hover:border-emerald-500/60 hover:shadow-sm dark:border-[#1b2c2e] dark:bg-[#0c181a] dark:hover:border-emerald-600/70">
        {/* Left Badge with Dot & Label */}
        <div className="hidden items-center gap-1.5 border-r border-gray-200/70 bg-gray-50/80 px-2.5 py-1.5 sm:flex rounded-l-xl dark:border-[#1b2c2e] dark:bg-[#071113]">
          <span className="flex h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.7)] animate-pulse" />
          <span className="text-[10px] font-black uppercase tracking-wider text-gray-500 dark:text-gray-400 whitespace-nowrap hidden sm:inline">
            Active Program
          </span>
        </div>

        {/* Professional Select */}
        {/* Phones: only the program code (e.g. "BSSS") so the bar fits 320px. */}
        <div className="min-w-0 max-w-[7rem] sm:max-w-none">
          <AppSelect
            value={selectedProgramId ?? ""}
            onChange={onChange}
            disabled={loading || programs.length === 0}
            className="app-select--program-switcher w-full min-w-0 sm:min-w-[15rem] md:min-w-[19rem] max-w-[24rem] text-xs sm:text-sm font-bold text-gray-900 dark:text-white"
            emptyLabel="No programs"
            menuMinWidth={288}
            renderValue={renderValue}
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
