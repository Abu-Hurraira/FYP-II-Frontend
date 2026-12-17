/** Popup listing every task of one course section (HOD-allocated tasks and course work) with done / not done. */
import React, { useEffect, useState } from "react";
import { getCourseChecklist } from "../api/hodUploadAllocationApi";
import { getCourseFolderOverview } from "../api/teacherApi";

/** Green tick for done tasks, empty circle for open ones. */
function StatusIcon({ done }) {
  return done ? (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
      <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
      </svg>
    </span>
  ) : (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-gray-300 dark:border-gray-600" />
  );
}

/** Folder files (a-o) for the section, from the Submit Folders overview. */
function folderGroup(overview) {
  const folders = overview?.folders ?? overview?.Folders ?? [];
  if (!folders.length) return null;
  return {
    title: "Course folder files",
    items: folders.map((f) => {
      const code = f.templateCode ?? f.TemplateCode ?? "";
      const name = f.folderItemName ?? f.FolderItemName ?? "";
      const done = Boolean(f.isComplete ?? f.IsComplete);
      return {
        key: `folder-${code}`,
        label: `${code ? `${code}. ` : ""}${name}`,
        done,
        detail: f.progressSummary ?? f.ProgressSummary ?? (done ? "Complete" : "Missing"),
      };
    }),
  };
}

/**
 * Popup listing every task/event of one course section and whether it is complete:
 * HOD-allocated tasks, the section's course work, and the course-folder files.
 */
export default function CourseTasksModal({ course, teacherUserId, onClose }) {
  const [groups, setGroups] = useState(null);
  const [error, setError] = useState("");

  // Loads the section's task checklist and folder overview when the popup opens.
  useEffect(() => {
    let cancelled = false;
    Promise.all([
      getCourseChecklist(course.offeredCourseId, teacherUserId),
      getCourseFolderOverview(course.offeredCourseId).catch(() => null),
    ])
      .then(([checklist, overview]) => {
        if (cancelled) return;
        const list = [...(checklist?.groups ?? [])];
        const folder = folderGroup(overview);
        if (folder) list.push(folder);
        setGroups(list);
      })
      .catch((e) => !cancelled && setError(e.message || "Could not load the tasks."));
    return () => {
      cancelled = true;
    };
  }, [course.offeredCourseId, teacherUserId]);

  // Closes the popup on Escape.
  useEffect(() => {
    // Closes on the Escape key.
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const all = (groups ?? []).flatMap((g) => g.items ?? []);
  const doneCount = all.filter((i) => i.done).length;
  const pct = all.length ? Math.round((doneCount * 100) / all.length) : 0;

  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Tasks for ${course.courseTitle} ${course.sectionName}`}
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl dark:bg-[#0c181a]"
      >
        <div className="flex items-start justify-between gap-3 border-b border-gray-100 px-5 py-4 dark:border-[#1b2c2e]">
          <div className="min-w-0">
            <p className="text-[11px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-400">Course tasks</p>
            <h2 className="truncate text-lg font-bold text-gray-900 dark:text-white">{course.courseTitle}</h2>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">Section {course.sectionName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 dark:border-[#1b2c2e] dark:text-gray-300"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {groups && (
          <div className="border-b border-gray-100 px-5 py-3 dark:border-[#1b2c2e]">
            <div className="mb-1.5 flex justify-between text-xs font-bold">
              <span className="text-gray-600 dark:text-gray-300">
                {doneCount} of {all.length} complete
              </span>
              <span style={{ color: "var(--brand)" }}>{pct}%</span>
            </div>
            <div className="app-progress-track">
              <div className="app-progress-fill" style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {error ? (
            <p className="py-10 text-center text-sm font-medium text-red-600">{error}</p>
          ) : !groups ? (
            <div className="flex flex-col items-center gap-3 py-14">
              <div className="h-9 w-9 animate-spin rounded-full border-4 border-gray-200 border-t-emerald-600" />
              <p className="text-sm text-gray-500">Checking this course…</p>
            </div>
          ) : (
            <div className="space-y-5">
              {groups.map((g) => {
                const items = g.items ?? [];
                const done = items.filter((i) => i.done).length;
                return (
                  <section key={g.title}>
                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="text-xs font-black uppercase tracking-wider text-gray-500 dark:text-gray-400">{g.title}</h3>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          done === items.length
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                            : "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                        }`}
                      >
                        {done}/{items.length}
                      </span>
                    </div>
                    <ul className="divide-y divide-gray-100 rounded-xl border border-gray-100 dark:divide-[#1b2c2e] dark:border-[#1b2c2e]">
                      {items.map((item) => (
                        <li key={item.key} className="flex items-center gap-3 px-3.5 py-2.5">
                          <StatusIcon done={item.done} />
                          <span className={`min-w-0 flex-1 text-sm ${item.done ? "text-gray-800 dark:text-gray-100" : "font-semibold text-gray-900 dark:text-white"}`}>
                            {item.label}
                          </span>
                          <span
                            className={`shrink-0 text-right text-xs ${
                              item.done ? "text-emerald-700 dark:text-emerald-400" : "font-semibold text-amber-700 dark:text-amber-400"
                            }`}
                          >
                            {item.detail}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
