/**
 * Mapping Insights panel (shown only when the "Mapping Insights" button is ON on the CLO-PLO page):
 *  1. Total % and Remaining % under every PLO column
 *  2. PLO columns that are not exactly 100% get a red header
 *  4. CLOs that are not mapped to any PLO
 *  5. Export the matrix to Excel / PDF
 *  6. Copy the mapping of a previous session into this session (rows that already exist are skipped)
 * It shows SAVED data from the server. The normal mapping page is not changed.
 */
import React, { useCallback, useEffect, useState } from "react";
import {
  getMappingInsights,
  getMappingCopyPreview,
  copyMappingFromSession,
  downloadMappingPdf,
} from "../api/mappingInsightsApi";
import { showAlert, showConfirm } from "../utils/dialogs";
import MatrixTools from "./MatrixTools.jsx";

const num = (v) => {
  const n = Number(v ?? 0);
  return Number.isInteger(n) ? String(n) : n.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
};

const statusText = {
  complete: "100% – complete",
  under: "Not 100% yet",
  empty: "No CLO mapped",
  over: "Over 100%",
};

/** A filled button that is not changed by the app's global button styles. */
function SolidButton({ color, children, disabled, onClick, testId }) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      disabled={disabled}
      style={{ backgroundColor: color, borderColor: color, color: "#ffffff" }}
      className="inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-xs sm:text-sm font-bold shadow-sm transition hover:opacity-90 disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function StatCard({ label, value, tone = "gray" }) {
  const tones = {
    green: "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-300",
    red: "border-red-200 bg-red-50 text-red-800 dark:border-red-800/40 dark:bg-red-950/40 dark:text-red-300",
    amber: "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-300",
    gray: "border-gray-200 bg-white text-gray-800 dark:border-[#1b2c2e] dark:bg-[#0c181a] dark:text-gray-200",
  };
  return (
    <div className={`rounded-xl border px-4 py-3 shadow-sm ${tones[tone]}`}>
      <div className="text-[11px] font-semibold uppercase tracking-wide opacity-80">{label}</div>
      <div className="mt-1 text-lg font-black">{value}</div>
    </div>
  );
}

export default function MappingInsightsPanel({
  programCourseId,
  offeredCourseId,
  canManage = false,
  hasUnsavedChanges = false,
  onMappingChanged,
}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  const [plan, setPlan] = useState(null);
  const [fromSessionId, setFromSessionId] = useState("");
  const [planLoading, setPlanLoading] = useState(false);

  const load = useCallback(async () => {
    if (!programCourseId) return;
    try {
      setLoading(true);
      setError("");
      setData(await getMappingInsights(programCourseId, { offeredCourseId }));
    } catch (err) {
      setError(err.message || "Could not load Mapping Insights.");
    } finally {
      setLoading(false);
    }
  }, [programCourseId, offeredCourseId]);

  const loadPlan = useCallback(
    async (from) => {
      if (!programCourseId) return;
      try {
        setPlanLoading(true);
        const res = await getMappingCopyPreview(programCourseId, { offeredCourseId, fromSessionId: from || undefined });
        setPlan(res);
        if (!from && res?.sourceSessionId) setFromSessionId(String(res.sourceSessionId));
      } catch (err) {
        setPlan({ message: err.message || "Could not load the copy preview.", items: [], sessions: [] });
      } finally {
        setPlanLoading(false);
      }
    },
    [programCourseId, offeredCourseId]
  );

  useEffect(() => {
    load();
    loadPlan("");
  }, [load, loadPlan]);

  const plos = data?.plos ?? [];
  const rows = data?.rows ?? [];
  const unmapped = data?.unmappedClos ?? [];
  const unmappedIds = new Set(unmapped.map((c) => c.cloId));
  const cellOf = (row, ploId) => Number(row?.cells?.[ploId] ?? row?.cells?.[String(ploId)] ?? 0);

  // 5a. Excel: matrix sheet (with Total and Remaining rows), PLO summary sheet, unmapped CLOs sheet.
  const exportExcel = async () => {
    try {
      setBusy("excel");
      const XLSX = await import("xlsx");
      const header = ["CLO", "CLO Description", ...plos.map((p) => p.ploCode)];
      const matrix = [
        [`CLO-PLO Mapping – ${data.courseCode} ${data.courseTitle}`],
        [`Program: ${data.programName}`, `Session: ${data.sessionTitle}`, `Status: ${data.mappingStatus}`],
        [],
        header,
        ...rows.map((r) => [r.cloCode, r.cloDescription, ...plos.map((p) => cellOf(r, p.ploId) || "")]),
        ["Total %", "", ...plos.map((p) => Number(p.usedPercentage))],
        ["Remaining %", "", ...plos.map((p) => Number(p.remainingPercentage))],
        ["Status", "", ...plos.map((p) => (p.isComplete ? "OK (100%)" : "NOT 100%"))],
      ];
      const book = XLSX.utils.book_new();
      const sheet = XLSX.utils.aoa_to_sheet(matrix);
      sheet["!cols"] = [{ wch: 10 }, { wch: 45 }, ...plos.map(() => ({ wch: 9 }))];
      XLSX.utils.book_append_sheet(book, sheet, "Matrix");
      XLSX.utils.book_append_sheet(
        book,
        XLSX.utils.json_to_sheet(
          plos.map((p) => ({
            PLO: p.ploCode,
            Description: p.ploDescription,
            "Used %": Number(p.usedPercentage),
            "Remaining %": Number(p.remainingPercentage),
            "CLOs mapped": p.mappedCloCount,
            Status: statusText[p.status] || p.status,
          }))
        ),
        "PLO Summary"
      );
      XLSX.utils.book_append_sheet(
        book,
        XLSX.utils.json_to_sheet(
          unmapped.length
            ? unmapped.map((c) => ({ CLO: c.cloCode, Description: c.cloDescription, "CLO status": c.contentStatus }))
            : [{ CLO: "None", Description: "Every CLO is mapped to a PLO." }]
        ),
        "Unmapped CLOs"
      );
      const safe = `${data.courseCode}_${data.sessionTitle}`.replace(/[^A-Za-z0-9]+/g, "_");
      XLSX.writeFile(book, `CLO_PLO_Matrix_${safe}.xlsx`);
    } catch (err) {
      showAlert("Export", err.message || "Could not make the Excel file.");
    } finally {
      setBusy("");
    }
  };

  // 5b. PDF from the server (QuestPDF).
  const exportPdf = async () => {
    try {
      setBusy("pdf");
      await downloadMappingPdf(programCourseId, { offeredCourseId });
    } catch (err) {
      showAlert("Export", err.message || "Could not make the PDF.");
    } finally {
      setBusy("");
    }
  };

  // 6. Copy from the chosen session.
  const doCopy = async () => {
    if (!plan?.canCopy) return;
    const ok = await showConfirm(
      "Copy CLO-PLO mapping",
      `Copy ${plan.toCopy} row(s) from ${plan.sourceSessionTitle} into ${plan.targetSessionTitle}? ` +
        `${plan.toSkip} row(s) will be skipped. Copied rows are saved as Draft; nothing that already exists is changed.`
    );
    if (!ok) return;
    try {
      setBusy("copy");
      const res = await copyMappingFromSession(programCourseId, {
        offeredCourseId,
        fromSessionId: fromSessionId || undefined,
      });
      showAlert("Copied", res?.message || "Mapping copied.");
      await load();
      await loadPlan(fromSessionId);
      if (onMappingChanged) onMappingChanged();
    } catch (err) {
      showAlert("Copy", err.message || "Could not copy the mapping.");
    } finally {
      setBusy("");
    }
  };

  if (loading && !data) {
    return (
      <div className="flex min-h-[20vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-emerald-600" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-medium text-red-800 dark:border-red-800/40 dark:bg-red-950/40 dark:text-red-300">
        {error}
      </div>
    );
  }

  const otherSessions = plan?.sessions ?? [];

  return (
    <div className="space-y-4" data-testid="mapping-insights-panel">
      {hasUnsavedChanges ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs sm:text-sm font-medium text-amber-900 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-300">
          You have unsaved changes in the mapping. This view shows the <strong>saved</strong> data. Turn Mapping
          Insights off and press <strong>Save Mapping</strong> to include them.
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Session" value={data.sessionTitle || "–"} />
        <StatCard label="Mapping status" value={data.mappingStatus} />
        <StatCard
          label="PLOs at 100%"
          value={`${data.completePlos} / ${data.ploCount}`}
          tone={data.ploCount > 0 && data.incompletePlos === 0 ? "green" : "red"}
        />
        <StatCard
          label="CLOs mapped"
          value={`${data.mappedClos} / ${data.totalClos}`}
          tone={data.unmappedCount === 0 && data.totalClos > 0 ? "green" : "amber"}
        />
      </div>

      {/* 1 + 2: matrix with Total / Remaining footer, red header when a PLO is not 100% */}
      <div className="w-full max-w-full overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm dark:border-[#1b2c2e] dark:bg-[#0c181a]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-4 py-3 dark:border-[#1b2c2e]">
          <div>
            <h2 className="text-sm font-black text-gray-900 dark:text-white">PLO totals</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              A <span className="font-bold text-red-600">red</span> PLO heading means that column is not exactly 100%.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <SolidButton color="#15803d" testId="mi-export-excel" onClick={exportExcel} disabled={!!busy || plos.length === 0}>
              {busy === "excel" ? "Preparing…" : "Export Excel"}
            </SolidButton>
            <SolidButton color="#b91c1c" testId="mi-export-pdf" onClick={exportPdf} disabled={!!busy}>
              {busy === "pdf" ? "Preparing…" : "Export PDF"}
            </SolidButton>
          </div>
        </div>

        {plos.length === 0 || rows.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-gray-600 dark:text-gray-300">
            {rows.length === 0 ? "This course has no CLOs in this session yet." : "No PLOs are linked to this course yet."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-max w-full border-collapse text-left" data-testid="mi-matrix">
              <MatrixTools id="clo-plo-report" />
              <thead>
                <tr>
                  <th className="sticky left-0 z-20 min-w-[5.5rem] bg-[#15803d] px-3 py-3 text-center text-xs font-black uppercase tracking-wider text-white">
                    CLO
                  </th>
                  {plos.map((p) => (
                    <th
                      key={p.ploId}
                      data-testid={`mi-head-${p.ploCode}`}
                      data-complete={p.isComplete ? "yes" : "no"}
                      title={`${p.ploDescription}\nUsed ${num(p.usedPercentage)}%, remaining ${num(p.remainingPercentage)}%`}
                      style={{ backgroundColor: p.isComplete ? "#15803d" : "#dc2626", color: "#ffffff" }}
                      className="min-w-[5.5rem] px-2 py-3 text-center text-xs font-black uppercase tracking-wider"
                    >
                      {p.ploCode}
                      {!p.isComplete ? <span className="block text-[10px] font-bold normal-case">not 100%</span> : null}
                    </th>
                  ))}
                  {/* MATRIX clo-plo-report: new heading goes above this line */}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-[#1b2c2e]">
                {rows.map((r, i) => {
                  const isUnmapped = unmappedIds.has(r.cloId);
                  return (
                    <tr
                      key={r.cloId}
                      className={
                        isUnmapped
                          ? "bg-amber-50 dark:bg-amber-950/30"
                          : i % 2 === 0
                            ? "bg-white dark:bg-[#0c181a]"
                            : "bg-gray-50 dark:bg-[#091517]"
                      }
                    >
                      <td
                        title={r.cloDescription}
                        className="sticky left-0 z-10 bg-inherit px-3 py-2.5 text-center text-xs font-extrabold text-[#15803d] dark:text-[#34d399] sm:text-sm"
                      >
                        {r.cloCode}
                        {isUnmapped ? <span className="block text-[10px] font-bold text-amber-700">not mapped</span> : null}
                      </td>
                      {plos.map((p) => {
                        const v = cellOf(r, p.ploId);
                        return (
                          <td key={p.ploId} className="px-2 py-2.5 text-center text-xs sm:text-sm">
                            {v > 0 ? (
                              <span className="font-extrabold text-gray-900 dark:text-white">{num(v)}</span>
                            ) : (
                              <span className="text-gray-300 dark:text-gray-600">–</span>
                            )}
                          </td>
                        );
                      })}
                      {/* MATRIX clo-plo-report: new cell goes above this line */}
                    </tr>
                  );
                })}
                {/* MATRIX clo-plo-report: new row goes above this line */}
                <tr className="border-t-2 border-gray-300 bg-gray-50 dark:border-gray-600 dark:bg-[#111f21]">
                  <td className="sticky left-0 z-10 bg-gray-50 px-3 py-3 text-center text-xs font-black text-gray-900 dark:bg-[#111f21] dark:text-white">
                    Total %
                  </td>
                  {plos.map((p) => (
                    <td
                      key={p.ploId}
                      data-testid={`mi-total-${p.ploCode}`}
                      className={`px-2 py-3 text-center text-xs font-black sm:text-sm ${
                        p.isComplete ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300"
                      }`}
                    >
                      {num(p.usedPercentage)}%
                    </td>
                  ))}
                  {/* MATRIX clo-plo-report: new total cell goes above this line */}
                </tr>
                <tr className="bg-gray-50 dark:bg-[#111f21]">
                  <td className="sticky left-0 z-10 bg-gray-50 px-3 py-3 text-center text-xs font-black text-gray-900 dark:bg-[#111f21] dark:text-white">
                    Remaining %
                  </td>
                  {plos.map((p) => (
                    <td
                      key={p.ploId}
                      data-testid={`mi-remaining-${p.ploCode}`}
                      className="px-2 py-3 text-center text-xs font-bold text-gray-700 dark:text-gray-300 sm:text-sm"
                    >
                      {num(p.remainingPercentage)}%
                    </td>
                  ))}
                  {/* MATRIX clo-plo-report: new total cell goes above this line */}
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 4: CLOs not mapped to any PLO */}
      <div
        data-testid="mi-unmapped"
        className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-[#1b2c2e] dark:bg-[#0c181a]"
      >
        <h2 className="text-sm font-black text-gray-900 dark:text-white">
          CLOs not mapped to any PLO ({unmapped.length})
        </h2>
        {unmapped.length === 0 ? (
          <p className="mt-2 text-sm font-medium text-emerald-700 dark:text-emerald-300">
            Every CLO of this course is mapped to a PLO.
          </p>
        ) : (
          <ul className="mt-2 space-y-1.5">
            {unmapped.map((c) => (
              <li key={c.cloId} className="flex flex-wrap items-baseline gap-2 text-sm text-gray-800 dark:text-gray-200">
                <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-black text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                  {c.cloCode}
                </span>
                <span className="min-w-0 flex-1">{c.cloDescription}</span>
                <span className="text-xs text-gray-500 dark:text-gray-400">CLO status: {c.contentStatus}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* 6: copy from a previous session */}
      <div
        data-testid="mi-copy"
        className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-[#1b2c2e] dark:bg-[#0c181a]"
      >
        <h2 className="text-sm font-black text-gray-900 dark:text-white">Copy mapping from a previous session</h2>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          CLOs are matched by code (CLO1 → CLO1). Rows that already exist are skipped. The same rules as Save are used:
          the CLO must be approved, one CLO → one PLO, and a PLO total cannot go over 100%. Copied rows are Draft.
        </p>

        {otherSessions.length === 0 ? (
          <p className="mt-3 text-sm text-gray-600 dark:text-gray-300" data-testid="mi-copy-message">
            {plan?.message || "This program has no other session to copy from."}
          </p>
        ) : (
          <>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <label className="text-xs font-semibold text-gray-700 dark:text-gray-300" htmlFor="mi-from-session">
                Copy from
              </label>
              <select
                id="mi-from-session"
                data-testid="mi-from-session"
                value={fromSessionId}
                onChange={(e) => {
                  setFromSessionId(e.target.value);
                  loadPlan(e.target.value);
                }}
                className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm dark:border-gray-700 dark:bg-[#071113] dark:text-white"
              >
                {!fromSessionId ? <option value="">Choose a session</option> : null}
                {otherSessions.map((s) => (
                  <option key={s.sessionId} value={s.sessionId}>
                    {s.sessionTitle} ({s.mappingCount} rows)
                  </option>
                ))}
              </select>
              <span className="text-xs text-gray-500 dark:text-gray-400">into {plan?.targetSessionTitle || "this session"}</span>
              {canManage ? (
                <SolidButton color="#7c3aed" testId="mi-copy-btn" onClick={doCopy} disabled={!!busy || planLoading || !plan?.canCopy}>
                  {busy === "copy" ? "Copying…" : `Copy ${plan?.toCopy ?? 0} row(s)`}
                </SolidButton>
              ) : null}
            </div>

            <p className="mt-2 text-sm text-gray-700 dark:text-gray-300" data-testid="mi-copy-message">
              {planLoading ? "Checking…" : plan?.message}
              {!canManage ? " (Only the teacher allowed to edit CLO-PLO mapping can copy.)" : ""}
            </p>

            {(plan?.items ?? []).length > 0 ? (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[32rem] border-collapse text-left text-xs sm:text-sm" data-testid="mi-copy-table">
                  <thead>
                    <tr className="bg-gray-100 text-gray-700 dark:bg-[#111f21] dark:text-gray-300">
                      <th className="px-3 py-2">CLO</th>
                      <th className="px-3 py-2">PLO</th>
                      <th className="px-3 py-2 text-right">%</th>
                      <th className="px-3 py-2">Action</th>
                      <th className="px-3 py-2">Why</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-[#1b2c2e]">
                    {plan.items.map((it, i) => (
                      <tr key={i} className="text-gray-800 dark:text-gray-200">
                        <td className="px-3 py-1.5 font-bold">{it.cloCode}</td>
                        <td className="px-3 py-1.5">{it.ploCode}</td>
                        <td className="px-3 py-1.5 text-right">{num(it.percentage)}</td>
                        <td className="px-3 py-1.5">
                          <span
                            className={`rounded-md px-2 py-0.5 text-xs font-black ${
                              it.action === "copy"
                                ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
                                : "bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300"
                            }`}
                          >
                            {it.action === "copy" ? "Copy" : "Skip"}
                          </span>
                        </td>
                        <td className="px-3 py-1.5 text-gray-600 dark:text-gray-400">{it.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
