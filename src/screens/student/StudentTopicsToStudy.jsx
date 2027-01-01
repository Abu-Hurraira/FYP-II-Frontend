/**
 * Shared pieces for the student "Topics to Study" lists (only HOD-approved Topic-CLO mappings):
 *   useTopicsToStudy(offeredCourseId)  loads one course: failed PLO -> failed CLOs -> topics
 *   loadTopicsToStudy(offeredCourseId) the same, as a plain promise (for many courses at once)
 *   TopicList / CloTopics              the "Week N  topic -> sub-topic" rows of one CLO
 *   scrollToId(id)                     smooth scroll to a block (used by the "Topics to study" buttons)
 * Used on the course "PLO Attainment" page, the "PLO Results" page and the teacher "Fail Students" page.
 */
import React, { useEffect, useState } from "react";
import { getStudentTopicsToStudy } from "../../api/studentPortalApi";

/** Formats a percentage (dash when empty). */
export function pct(value) {
  if (value == null || value === "") return "–";
  const n = Number(value);
  return Number.isFinite(n) ? `${Number(n.toFixed(1))}%` : "–";
}

/** Loads the topics to study of one course (failed PLOs -> failed CLOs -> topics). */
export function loadTopicsToStudy(offeredCourseId) {
  return getStudentTopicsToStudy(offeredCourseId);
}

/** React hook: { loading, data, error } for one course. */
export function useTopicsToStudy(offeredCourseId) {
  const [state, setState] = useState({ loading: true, data: null, error: "" });
  useEffect(() => {
    if (!offeredCourseId) return undefined;
    let cancelled = false;
    setState({ loading: true, data: null, error: "" });
    loadTopicsToStudy(offeredCourseId)
      .then((data) => !cancelled && setState({ loading: false, data, error: "" }))
      .catch((err) => !cancelled && setState({ loading: false, data: null, error: err?.message || "Could not load topics." }));
    return () => {
      cancelled = true;
    };
  }, [offeredCourseId]);
  return state;
}

/** Smoothly scrolls to a block and briefly highlights it. */
export function scrollToId(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "start" });
  el.classList.add("ring-4", "ring-amber-300");
  window.setTimeout(() => el.classList.remove("ring-4", "ring-amber-300"), 1600);
}

/** Number of topics under a list of CLOs. */
export function countTopics(clos = []) {
  return clos.reduce((n, c) => n + (c.topics?.length ?? 0), 0);
}

/** The topic rows of one CLO. */
export function TopicList({ topics = [], emptyText = "Your teacher has not mapped topics to this CLO yet." }) {
  if (topics.length === 0) {
    return <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">{emptyText}</p>;
  }
  return (
    <ul className="mt-2 space-y-1.5">
      {topics.map((t) => (
        <li
          key={t.topicId ?? `${t.weekNo}-${t.topicTitle}`}
          className="flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-950 dark:bg-amber-950/30 dark:text-amber-100"
        >
          <span className="mt-0.5 shrink-0 rounded bg-white px-1.5 py-0.5 text-[10px] font-black text-gray-700 dark:bg-[#0a1517] dark:text-gray-200">
            Week {t.weekNo ?? "-"}
          </span>
          <span>{t.displayTitle || (t.parentTitle ? `${t.parentTitle} -> ${t.topicTitle}` : t.topicTitle)}</span>
        </li>
      ))}
    </ul>
  );
}

/** One failed CLO with its topics (emptyText: shown when there are none). */
export function CloTopics({ clo, emptyText }) {
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-black text-gray-900 dark:text-white">{clo.cloCode}</span>
        <span className="font-mono text-xs font-bold text-red-600 dark:text-red-400">{pct(clo.attainmentPercent)}</span>
        {clo.cloDescription && <span className="text-xs text-gray-500 dark:text-gray-400">· {clo.cloDescription}</span>}
      </div>
      <TopicList topics={clo.topics ?? []} emptyText={emptyText} />
    </div>
  );
}
