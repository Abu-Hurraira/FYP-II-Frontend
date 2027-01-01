/**
 * Sync Insights for one course (all sections of the same course in the same session):
 * coloured sync %, leader + rank, missing topics of every section, comparison with the planned
 * week, and a "Notify HOD" button. Shown only when the "Sync Insights" button is ON.
 */
import React, { useCallback, useContext, useEffect, useState } from "react";
import { AuthContext } from "../context/AuthContext.jsx";
import { getSyncInsights, notifyHodAboutSync, saveSessionStartDate } from "../api/syncInsightsApi";
import { showAlert, showConfirm } from "../utils/dialogs";

const BAND = {
  green: { chip: "bg-emerald-100 text-emerald-800 border-emerald-300", bar: "bg-emerald-500", text: "text-emerald-700" },
  amber: { chip: "bg-amber-100 text-amber-800 border-amber-300", bar: "bg-amber-500", text: "text-amber-700" },
  red: { chip: "bg-red-100 text-red-800 border-red-300", bar: "bg-red-500", text: "text-red-700" },
  none: { chip: "bg-gray-100 text-gray-500 border-gray-200", bar: "bg-gray-300", text: "text-gray-500" },
};

/** Band of a sync %: green ≥ 80, amber 50–79, red < 50 (same rule as the API). */
export function bandOf(percent) {
  const p = Number(percent) || 0;
  return p >= 80 ? "green" : p >= 50 ? "amber" : "red";
}

/** Coloured sync % chip. */
export function SyncChip({ value, band }) {
  const b = BAND[band || bandOf(value)];
  return (
    <span className={`inline-flex min-w-[3.5rem] justify-center rounded-full border px-2 py-0.5 text-xs font-extrabold ${b.chip}`}>
      {band === "none" ? "No topics" : `${Math.round(Number(value) || 0)}%`}
    </span>
  );
}

/** Plan chip ("On plan", "3 behind plan", "2 ahead of plan", "No start date"). */
export function PlanChip({ section }) {
  const label = section.planLabel || "No start date";
  const cls =
    section.behindPlan > 0
      ? "bg-red-50 text-red-700 border-red-200"
      : label === "No start date"
        ? "bg-gray-100 text-gray-500 border-gray-200"
        : "bg-emerald-50 text-emerald-700 border-emerald-200";
  return <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold ${cls}`}>{label}</span>;
}

/** Thin progress bar coloured by band. */
function Bar({ value, band }) {
  const v = Math.min(Math.max(Number(value) || 0, 0), 100);
  return (
    <div className="h-2 w-full min-w-[60px] overflow-hidden rounded-full bg-gray-200 dark:bg-[#1b2c2e]">
      <div className={`h-full rounded-full ${BAND[band || bandOf(v)].bar}`} style={{ width: `${v}%` }} />
    </div>
  );
}

/** Colour key shown under the panels. */
export function SyncLegend({ threshold }) {
  return (
    <p className="text-xs text-gray-500">
      <span className="font-semibold text-emerald-700">Green</span> sync ≥ 80% ·{" "}
      <span className="font-semibold text-amber-700">Amber</span> 50–79% ·{" "}
      <span className="font-semibold text-red-700">Red</span> below 50% ·{" "}
      <span className="font-semibold text-gray-500">No topics</span> = weekly topics not uploaded yet. Sync % = topics in line with the other sections ÷ all topics.
      {threshold ? ` "Alert" = more than ${threshold} topics behind the other sections or the plan.` : ""}
    </p>
  );
}

/** List of missing topics of one section. */
function MissingList({ topics }) {
  if (!topics?.length) return <p className="text-xs text-emerald-700">Nothing missing – this section is in line.</p>;
  return (
    <ul className="space-y-1.5">
      {topics.map((t) => (
        <li key={t.topicId} className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs dark:border-[#1b2c2e] dark:bg-[#0c181a]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-gray-100 px-1.5 py-0.5 font-bold text-gray-600 dark:bg-[#122225] dark:text-gray-300">
              Week {t.weekNo ?? "-"}
            </span>
            <span className="font-semibold text-gray-900 dark:text-gray-100">{t.topicTitle}</span>
            {t.dueByPlan ? <span className="rounded-full bg-red-50 px-2 py-0.5 font-semibold text-red-700">Due by plan</span> : null}
          </div>
          {t.coveredBy?.length ? (
            <p className="mt-1 text-gray-500">Covered by: {t.coveredBy.join(", ")}</p>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/** Role number of the logged-in user. */
function roleIdOf(user) {
  return Number(user?.roleId ?? user?.roleID ?? user?.RoleId ?? 0);
}

export default function SyncInsightsPanel({ offeredCourseId }) {
  const { user } = useContext(AuthContext);
  const role = roleIdOf(user);
  const canNotify = role !== 7; // Director is read only
  const canSaveStart = role === 1 || role === 2 || role === 4;

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(null);
  const [tryDate, setTryDate] = useState("");
  const [busy, setBusy] = useState(false);

  // Loads the insights (with an optional "try this start date").
  const load = useCallback(async (date) => {
    setLoading(true);
    setError("");
    try {
      const result = await getSyncInsights(offeredCourseId, date);
      setData(result);
      setOpen((prev) => prev ?? offeredCourseId);
    } catch (e) {
      setError(e.message || "Could not load Sync Insights.");
    } finally {
      setLoading(false);
    }
  }, [offeredCourseId]);

  useEffect(() => {
    load(tryDate);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  const sections = data?.sections ?? [];
  const alerts = sections.filter((s) => s.needsAlert);
  const leader = sections.find((s) => s.offeredCourseId === data?.leaderOfferedCourseId);
  const startText = data?.startDate ? new Date(data.startDate).toLocaleDateString("en-GB") : null;

  // Sends the HOD alert.
  const handleNotify = async () => {
    const ok = await showConfirm(
      "Notify HOD",
      `Send the HOD an alert for ${alerts.length} section(s) that are more than the limit behind?`,
    );
    if (!ok) return;
    setBusy(true);
    try {
      const res = await notifyHodAboutSync(offeredCourseId, tryDate);
      showAlert("Notify HOD", res.alertsSent > 0 ? `Alert sent for: ${res.sections.join(", ")}` : "No section is over the limit, so nothing was sent.");
    } catch (e) {
      showAlert("Notify HOD", e.message || "Could not send the alert.");
    } finally {
      setBusy(false);
    }
  };

  // Saves the start date for this session (everyone will then see the plan).
  const handleSaveStart = async () => {
    if (!tryDate) return;
    setBusy(true);
    try {
      await saveSessionStartDate(data.sessionId, tryDate);
      showAlert("Semester start date", "Saved. Everyone now sees the plan for this session.");
      setTryDate("");
      await load("");
    } catch (e) {
      showAlert("Semester start date", e.message || "Could not save the date.");
    } finally {
      setBusy(false);
    }
  };

  if (loading && !data) return <p className="px-4 py-10 text-center text-sm text-gray-500">Loading Sync Insights…</p>;
  if (error) return <p className="mx-4 my-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sm:mx-6 lg:mx-8">{error}</p>;
  if (!data) return null;

  return (
    <div className="space-y-4 px-4 py-4 sm:px-6 lg:px-8">
      {/* Summary */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-[#1b2c2e] dark:bg-[#0c181a]">
          <p className="text-xs text-gray-500">Leader</p>
          <p className="mt-1 truncate text-sm font-extrabold text-gray-900 dark:text-white">
            {leader ? `${leader.sectionName} · ${leader.teacherName}` : "—"}
          </p>
          {leader ? <p className="text-xs text-gray-500">{leader.coveredTopics}/{leader.totalTopics} topics</p> : null}
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-[#1b2c2e] dark:bg-[#0c181a]">
          <p className="text-xs text-gray-500">Average sync</p>
          <div className="mt-1"><SyncChip value={data.averageSyncScore} /></div>
          <p className="mt-1 text-xs text-gray-500">{sections.length} sections</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-[#1b2c2e] dark:bg-[#0c181a]">
          <p className="text-xs text-gray-500">Plan</p>
          <p className="mt-1 text-sm font-extrabold text-gray-900 dark:text-white">
            {data.currentWeek != null ? `Week ${data.currentWeek} of ${data.maxWeek || "?"}` : "No start date"}
          </p>
          <p className="text-xs text-gray-500">
            {data.currentWeek != null ? `${data.plannedTopicsByNow} of ${data.totalTopics} topics due · start ${startText}` : "Set the semester start date below"}
          </p>
        </div>
        <div className={`rounded-xl border p-3 ${alerts.length ? "border-red-200 bg-red-50" : "border-gray-200 bg-white dark:border-[#1b2c2e] dark:bg-[#0c181a]"}`}>
          <p className="text-xs text-gray-500">Need alert</p>
          <p className={`mt-1 text-2xl font-extrabold ${alerts.length ? "text-red-700" : "text-gray-900 dark:text-white"}`}>{alerts.length}</p>
          {canNotify ? (
            <button
              type="button"
              onClick={handleNotify}
              disabled={busy || alerts.length === 0}
              className="mt-1 rounded-lg bg-red-600 px-3 py-1 text-xs font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
            >
              Notify HOD
            </button>
          ) : null}
        </div>
      </section>

      {/* Start date (for the plan comparison) */}
      <section className="flex flex-wrap items-end gap-2 rounded-xl border border-gray-200 bg-white p-3 text-sm dark:border-[#1b2c2e] dark:bg-[#0c181a]">
        <label className="flex flex-col text-xs font-semibold text-gray-600 dark:text-gray-300">
          Semester start date {startText && !tryDate ? `(saved: ${startText})` : ""}
          <input
            type="date"
            value={tryDate}
            onChange={(e) => setTryDate(e.target.value)}
            className="mt-1 rounded-lg border border-gray-300 px-2 py-1.5 text-sm dark:border-[#1b2c2e] dark:bg-[#071113]"
          />
        </label>
        <button type="button" onClick={() => load(tryDate)} disabled={!tryDate || busy} className="rounded-lg border border-emerald-300 px-3 py-1.5 font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-40">
          Try this date
        </button>
        {canSaveStart ? (
          <button type="button" onClick={handleSaveStart} disabled={!tryDate || busy} className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-40">
            Save for this session
          </button>
        ) : null}
        <span className="text-xs text-gray-500">Week = (today − start date) ÷ 7 + 1. Topics with a week number ≤ this week are "due".</span>
      </section>

      {/* Phones: one card per section */}
      <section className="space-y-2 md:hidden">
        {sections.map((s) => (
          <div key={s.offeredCourseId} className={`rounded-xl border bg-white p-3 dark:bg-[#0c181a] ${s.offeredCourseId === offeredCourseId ? "border-emerald-400" : "border-gray-200 dark:border-[#1b2c2e]"}`}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-gray-900 dark:text-white">
                  #{s.rank} {s.sectionName} {s.isLeader ? <span className="ml-1 rounded bg-amber-100 px-1.5 text-[10px] font-bold text-amber-800">LEADER</span> : null}
                  {s.offeredCourseId === offeredCourseId ? <span className="ml-1 rounded bg-emerald-100 px-1.5 text-[10px] font-bold text-emerald-800">THIS</span> : null}
                </p>
                <p className="truncate text-xs text-gray-500">{s.teacherName}</p>
              </div>
              <SyncChip value={s.syncScore} band={s.band} />
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs text-gray-600">
              <span className="whitespace-nowrap">{s.coveredTopics}/{s.totalTopics}</span>
              <Bar value={s.progressPercentage} band={s.band} />
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
              <PlanChip section={s} />
              {s.behindLeader > 0 ? <span className="text-gray-500">{s.behindLeader} behind leader</span> : null}
              {s.needsAlert ? <span className="rounded-full bg-red-600 px-2 py-0.5 font-bold text-white">Alert</span> : null}
            </div>
            <button type="button" onClick={() => setOpen(open === s.offeredCourseId ? null : s.offeredCourseId)} className="mt-2 text-xs font-bold text-emerald-700">
              {open === s.offeredCourseId ? "Hide" : "Show"} missing topics ({s.missingCount})
            </button>
            {open === s.offeredCourseId ? <div className="mt-2"><MissingList topics={s.missingTopics} /></div> : null}
          </div>
        ))}
      </section>

      {/* Tablet / desktop: table */}
      <section className="hidden overflow-x-auto rounded-xl border border-gray-200 bg-white md:block dark:border-[#1b2c2e] dark:bg-[#0c181a]">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500 dark:bg-[#071113]">
            <tr>
              <th className="px-3 py-2">Rank</th>
              <th className="px-3 py-2">Section · Teacher</th>
              <th className="px-3 py-2">Topics covered</th>
              <th className="px-3 py-2 text-center">Sync %</th>
              <th className="px-3 py-2 text-center">Gaps</th>
              <th className="px-3 py-2 text-center">Behind leader</th>
              <th className="px-3 py-2">Plan</th>
              <th className="px-3 py-2">Missing topics</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-[#1b2c2e]">
            {sections.map((s) => (
              <React.Fragment key={s.offeredCourseId}>
                <tr className={s.offeredCourseId === offeredCourseId ? "bg-emerald-50/60 dark:bg-emerald-950/20" : ""}>
                  <td className="px-3 py-2 font-extrabold text-gray-700 dark:text-gray-200">#{s.rank}</td>
                  <td className="px-3 py-2">
                    <span className="font-bold text-gray-900 dark:text-white">{s.sectionName}</span>
                    {s.isLeader ? <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">LEADER</span> : null}
                    {s.offeredCourseId === offeredCourseId ? <span className="ml-1 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">THIS SECTION</span> : null}
                    {s.needsAlert ? <span className="ml-1 rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">ALERT</span> : null}
                    <span className="block text-xs text-gray-500">{s.teacherName}</span>
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
                      <span className="whitespace-nowrap text-xs">{s.coveredTopics}/{s.totalTopics}</span>
                      <Bar value={s.progressPercentage} band={s.band} />
                    </div>
                  </td>
                  <td className="px-3 py-2 text-center"><SyncChip value={s.syncScore} band={s.band} /></td>
                  <td className="px-3 py-2 text-center">{s.gapTopics}</td>
                  <td className="px-3 py-2 text-center">{s.behindLeader}</td>
                  <td className="px-3 py-2"><PlanChip section={s} /></td>
                  <td className="px-3 py-2">
                    <button type="button" onClick={() => setOpen(open === s.offeredCourseId ? null : s.offeredCourseId)} className="text-xs font-bold text-emerald-700 hover:underline">
                      {s.missingCount} {open === s.offeredCourseId ? "▲" : "▼"}
                    </button>
                  </td>
                </tr>
                {open === s.offeredCourseId ? (
                  <tr>
                    <td colSpan={8} className="bg-gray-50 px-4 py-3 dark:bg-[#071113]">
                      <p className="mb-2 text-xs font-bold text-gray-700 dark:text-gray-200">Missing in {s.sectionName} ({s.teacherName})</p>
                      <MissingList topics={s.missingTopics} />
                    </td>
                  </tr>
                ) : null}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </section>

      <SyncLegend />
    </div>
  );
}
