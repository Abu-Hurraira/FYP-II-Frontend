/**
 * Director / HOD: sync of every course of one program on one page (Sync Insights overview).
 * Shown only when the "Sync Insights" button is ON on the Director Courses page.
 */
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getSyncOverview } from "../api/syncInsightsApi";
import { PlanChip, SyncChip, SyncLegend } from "./SyncInsightsPanel.jsx";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "red", label: "Red only" },
  { id: "alert", label: "Need alert" },
];

/** One summary card. */
function Stat({ label, value, tone = "text-gray-900 dark:text-white" }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-[#1b2c2e] dark:bg-[#0c181a]">
      <p className="text-xs text-gray-500">{label}</p>
      <p className={`mt-1 text-2xl font-extrabold ${tone}`}>{value ?? 0}</p>
    </div>
  );
}

export default function SyncOverviewPanel({ programId, basePath = "/director" }) {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [session, setSession] = useState("");

  // Loads the overview of the chosen program.
  useEffect(() => {
    if (!programId) return;
    let cancelled = false;
    setLoading(true);
    setError("");
    getSyncOverview(programId)
      .then((res) => !cancelled && setData(res))
      .catch((e) => !cancelled && setError(e.message || "Could not load the sync overview."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [programId]);

  const sessions = useMemo(() => [...new Set((data?.courses ?? []).map((c) => c.sessionTitle))], [data]);

  // Courses after the filters (search, session, colour / alert).
  const courses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data?.courses ?? [])
      .filter((c) => !session || c.sessionTitle === session)
      .filter((c) => !q || `${c.courseCode} ${c.courseTitle} ${c.sections.map((s) => s.teacherName).join(" ")}`.toLowerCase().includes(q))
      .map((c) => ({
        ...c,
        shown: c.sections.filter((s) => filter === "all" || (filter === "red" ? s.band === "red" : s.needsAlert)),
      }))
      .filter((c) => c.shown.length > 0);
  }, [data, filter, search, session]);

  if (loading) return <p className="py-10 text-center text-sm text-gray-500">Loading sync of all courses…</p>;
  if (error) return <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>;
  if (!data) return null;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Sections" value={data.totalSections} />
        <Stat label="Green (≥ 80%)" value={data.greenSections} tone="text-emerald-700" />
        <Stat label="Amber (50–79%)" value={data.amberSections} tone="text-amber-600" />
        <Stat label="Red (< 50%)" value={data.redSections} tone="text-red-600" />
        <Stat label="No weekly topics yet" value={data.noTopicSections} tone="text-gray-500" />
        <Stat label={`Need alert (> ${data.alertThreshold} behind)`} value={data.sectionsNeedingAlert} tone="text-red-700" />
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-gray-200 bg-white p-3 dark:border-[#1b2c2e] dark:bg-[#0c181a]">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search course or teacher"
          className="min-w-[180px] flex-1 rounded-lg border border-gray-300 px-3 py-1.5 text-sm dark:border-[#1b2c2e] dark:bg-[#071113]"
        />
        <select
          value={session}
          onChange={(e) => setSession(e.target.value)}
          className="rounded-lg border border-gray-300 px-2 py-1.5 text-sm dark:border-[#1b2c2e] dark:bg-[#071113]"
        >
          <option value="">All sessions</option>
          {sessions.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold ${filter === f.id ? "bg-emerald-600 text-white" : "border border-gray-300 text-gray-700 hover:bg-gray-50 dark:text-gray-200"}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {courses.length === 0 ? (
        <p className="rounded-xl border border-dashed border-gray-300 bg-white p-6 text-center text-sm text-gray-500 dark:bg-[#0c181a]">
          No sections match these filters.
        </p>
      ) : null}

      {courses.map((c) => {
        const leader = c.sections.find((s) => s.offeredCourseId === c.leaderOfferedCourseId);
        return (
          <section key={`${c.courseId}-${c.sessionId}`} className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-[#1b2c2e] dark:bg-[#0c181a]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 bg-gray-50 px-4 py-2.5 dark:border-[#1b2c2e] dark:bg-[#071113]">
              <div className="min-w-0">
                <p className="font-extrabold text-gray-900 dark:text-white">{c.courseCode} · {c.courseTitle}</p>
                <p className="text-xs text-gray-500">
                  {c.sessionTitle} · {c.sections.length} sections · {c.totalTopics} topics
                  {leader ? ` · Leader: ${leader.sectionName} (${leader.teacherName})` : ""}
                  {c.currentWeek != null ? ` · Week ${c.currentWeek}` : ""}
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs text-gray-500">
                Average <SyncChip value={c.averageSyncScore} band={c.hasTopics ? undefined : "none"} />
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="text-left text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-2">#</th>
                    <th className="px-2 py-2">Section · Teacher</th>
                    <th className="px-2 py-2">Covered</th>
                    <th className="px-2 py-2 text-center">Sync %</th>
                    <th className="px-2 py-2 text-center">Missing</th>
                    <th className="px-2 py-2 text-center">Behind leader</th>
                    <th className="px-2 py-2">Plan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-[#1b2c2e]">
                  {c.shown.map((s) => (
                    <tr key={s.offeredCourseId}>
                      <td className="px-4 py-2 font-bold text-gray-600">#{s.rank}</td>
                      <td className="px-2 py-2">
                        <button
                          type="button"
                          onClick={() => navigate(`${basePath}/offered-course/${s.offeredCourseId}/progress`)}
                          className="text-left font-bold text-emerald-700 hover:underline"
                          title="Open this section (turn on Sync Insights there to see the missing topics)"
                        >
                          {s.sectionName}
                        </button>
                        {s.isLeader ? <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">LEADER</span> : null}
                        {s.needsAlert ? <span className="ml-1 rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold text-white">ALERT</span> : null}
                        <span className="block text-xs text-gray-500">{s.teacherName}</span>
                      </td>
                      <td className="px-2 py-2 text-xs">{s.coveredTopics}/{s.totalTopics}</td>
                      <td className="px-2 py-2 text-center"><SyncChip value={s.syncScore} band={s.band} /></td>
                      <td className="px-2 py-2 text-center">{s.missingCount}</td>
                      <td className="px-2 py-2 text-center">{s.behindLeader}</td>
                      <td className="px-2 py-2"><PlanChip section={s} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}

      <SyncLegend threshold={data.alertThreshold} />
    </div>
  );
}
