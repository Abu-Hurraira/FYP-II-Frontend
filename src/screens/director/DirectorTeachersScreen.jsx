/** Director: list of HODs, and every teacher with their courses, progress and folder status (read only). */
import React, { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { getDirectorHods, getDirectorTeachers } from "../../api/directorApi";
import { showAlert } from "../../utils/dialogs";
import useDirectorPrograms from "./useDirectorPrograms";
import { Card, DirectorHeader, ProgramSelect, ProgressBar, Spinner, StatusChip } from "./DirectorUi.jsx";

export default function DirectorTeachersScreen() {
  const location = useLocation();
  const { programs } = useDirectorPrograms();
  const [tab, setTab] = useState("teachers");
  const [programId, setProgramId] = useState(location.state?.programId ?? null);
  const [teachers, setTeachers] = useState([]);
  const [hods, setHods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(null);

  // HODs are loaded once.
  useEffect(() => {
    getDirectorHods().then((rows) => setHods(rows || [])).catch((e) => showAlert("HODs", e.message));
  }, []);

  // Teachers are loaded again when the program filter changes.
  useEffect(() => {
    setLoading(true);
    getDirectorTeachers(programId)
      .then((rows) => setTeachers(rows || []))
      .catch((e) => showAlert("Teachers", e.message))
      .finally(() => setLoading(false));
  }, [programId]);

  // Search by name or course.
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        t.fullName.toLowerCase().includes(q) ||
        t.courses.some((c) => `${c.courseCode} ${c.courseTitle}`.toLowerCase().includes(q))
    );
  }, [teachers, query]);

  const tabClass = (name) =>
    `rounded-lg px-3 py-1.5 text-sm font-bold ${tab === name ? "border border-emerald-600 bg-emerald-50 text-emerald-800" : "border border-transparent text-gray-500 hover:text-gray-800"}`;

  return (
    <div className="min-h-full bg-page pb-16">
      <DirectorHeader
        title="HODs & Teachers"
        subtitle="Who heads each program, and what every teacher is teaching."
        right={
          <div className="flex gap-2">
            <button type="button" className={tabClass("teachers")} onClick={() => setTab("teachers")}>Teachers</button>
            <button type="button" className={tabClass("hods")} onClick={() => setTab("hods")}>HODs</button>
          </div>
        }
      />
      <div className="w-full space-y-3 px-4 pt-4 sm:px-6 lg:px-8">
        {tab === "hods" ? (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {hods.map((h) => (
              <Card key={h.userId}>
                <p className="font-extrabold text-gray-900 dark:text-white">{h.fullName}</p>
                <p className="text-xs text-gray-500">{h.email}</p>
                <p className="mt-2 text-sm">
                  Programs: <b>{h.programs.length ? h.programs.join(", ") : "none yet"}</b>
                </p>
              </Card>
            ))}
          </div>
        ) : (
          <>
            <div className="flex flex-col gap-2 sm:flex-row">
              <ProgramSelect programs={programs} value={programId} onChange={setProgramId} allowAll />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search teacher or course..."
                className="w-full flex-1 rounded-xl sm:min-w-[14rem] border border-gray-200 bg-white px-3 py-2 text-sm dark:border-[#1b2c2e] dark:bg-[#071113]"
              />
            </div>
            {loading ? (
              <Spinner />
            ) : (
              shown.map((t) => {
                const isOpen = open === t.teacherUserId;
                return (
                  <Card key={t.teacherUserId}>
                    <button type="button" onClick={() => setOpen(isOpen ? null : t.teacherUserId)} className="flex w-full flex-wrap items-center justify-between gap-3 text-left">
                      <div>
                        <p className="font-extrabold text-gray-900 dark:text-white">
                          {t.fullName} <span className="text-xs font-semibold text-gray-500">({t.roleName})</span>
                        </p>
                        <p className="text-xs text-gray-500">{t.courses.length} course sections</p>
                      </div>
                      <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end">
                        <ProgressBar value={t.averageProgress} />
                        <span className="text-xs font-bold text-emerald-700">{isOpen ? "Hide ▲" : "Courses ▼"}</span>
                      </div>
                    </button>
                    {isOpen && (
                      <div className="mt-3 space-y-2">
                        {t.courses.map((c) => (
                          <div key={c.offeredCourseId} className="flex flex-col gap-1.5 rounded-xl bg-gray-50 px-3 py-2 sm:flex-row sm:items-center sm:justify-between dark:bg-[#071113]">
                            <p className="text-sm font-semibold">
                              {c.courseCode} · {c.courseTitle} <span className="text-gray-500">({c.programCode} {c.sectionName})</span>
                            </p>
                            <div className="flex items-center justify-between gap-3 sm:justify-end">
                              <ProgressBar value={c.progressPercentage} />
                              <StatusChip status={c.folderStatus} />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                );
              })
            )}
          </>
        )}
      </div>
    </div>
  );
}
