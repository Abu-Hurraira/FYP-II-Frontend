/** Director: courses of one program with every section, its teacher and weekly progress (read only). */
import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { getDirectorProgramCourses } from "../../api/directorApi";
import { showAlert } from "../../utils/dialogs";
import useDirectorPrograms from "./useDirectorPrograms";
import { Card, DirectorHeader, ProgramSelect, ProgressBar, Spinner } from "./DirectorUi.jsx";
// Sync Insights (optional view behind the button): sync of every course on one page.
import SyncInsightsToggle from "../../components/SyncInsightsToggle.jsx";
import SyncOverviewPanel from "../../components/SyncOverviewPanel.jsx";

export default function DirectorCoursesScreen() {
  const location = useLocation();
  const navigate = useNavigate();
  const { programs } = useDirectorPrograms();
  const [programId, setProgramId] = useState(location.state?.programId ?? null);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(null);
  const [insights, setInsights] = useState(false); // OFF = the normal page

  // Pick the first program when none is chosen yet.
  useEffect(() => {
    if (!programId && programs.length > 0) setProgramId(programs[0].programId);
  }, [programs, programId]);

  // Load the courses of the chosen program.
  useEffect(() => {
    if (!programId) return;
    setLoading(true);
    getDirectorProgramCourses(programId)
      .then((res) => setCourses(res?.courses || []))
      .catch((e) => showAlert("Courses", e.message))
      .finally(() => setLoading(false));
  }, [programId]);

  return (
    <div className="min-h-full bg-page pb-16">
      <DirectorHeader
        title="Courses"
        subtitle="Each course with its sections, teachers and weekly content progress."
        right={
          <div className="flex flex-wrap items-center gap-2">
            <ProgramSelect programs={programs} value={programId} onChange={setProgramId} />
            <SyncInsightsToggle on={insights} onChange={setInsights} />
          </div>
        }
      />
      <div className="w-full space-y-3 px-4 pt-4 sm:px-6 lg:px-8">
        {insights ? (
          <SyncOverviewPanel programId={programId} basePath="/director" />
        ) : loading ? (
          <Spinner />
        ) : courses.length === 0 ? (
          <Card>No offered courses in this program.</Card>
        ) : (
          courses.map((c) => {
            const sections = c.sections || [];
            const avg = sections.length ? sections.reduce((t, s) => t + Number(s.progressPercentage || 0), 0) / sections.length : 0;
            const isOpen = open === c.courseId;
            return (
              <Card key={c.courseId}>
                <button type="button" onClick={() => setOpen(isOpen ? null : c.courseId)} className="flex w-full flex-wrap items-center justify-between gap-3 text-left">
                  <div className="min-w-0">
                    <p className="font-extrabold text-gray-900 dark:text-white">
                      {c.courseCode} · {c.courseTitle}
                    </p>
                    <p className="text-xs text-gray-500">
                      {c.sectionCount} sections · {c.teacherCount} teachers · {(c.teacherNames || []).join(", ")}
                    </p>
                  </div>
                  <div className="flex w-full items-center justify-between gap-3 sm:w-auto sm:justify-end">
                    <ProgressBar value={avg} />
                    <span className="text-xs font-bold text-emerald-700">{isOpen ? "Hide ▲" : "Sections ▼"}</span>
                  </div>
                </button>
                {isOpen && (
                  <div className="mt-3 space-y-2 sm:hidden">
                    {/* Phone: one small card per section */}
                    {sections.map((s) => (
                      <div key={s.offeredCourseId} className="rounded-xl bg-gray-50 px-3 py-2 dark:bg-[#071113]">
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => navigate(`/director/offered-course/${s.offeredCourseId}/weekly`)}
                            className="text-sm font-bold text-emerald-700"
                          >
                            {s.sectionName} ›
                          </button>
                          <p className="truncate text-xs text-gray-600">{s.teacherName}</p>
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-2 text-xs text-gray-600">
                          <span>Topics {s.coveredTopics} / {s.totalTopics}</span>
                          <ProgressBar value={s.progressPercentage} />
                        </div>
                        {s.deviationLabel ? <p className="mt-1 text-xs text-gray-500">{s.deviationLabel}</p> : null}
                      </div>
                    ))}
                  </div>
                )}
                {isOpen && (
                  <div className="mt-3 hidden overflow-x-auto sm:block">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-xs uppercase text-gray-500">
                          <th className="py-1">Section</th>
                          <th>Teacher</th>
                          <th>Topics covered</th>
                          <th>Progress</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {sections.map((s) => (
                          <tr key={s.offeredCourseId} className="border-t border-gray-100 dark:border-[#1b2c2e]">
                            <td className="py-2 font-semibold">
                              <button
                                type="button"
                                onClick={() => navigate(`/director/offered-course/${s.offeredCourseId}/weekly`)}
                                className="text-left text-emerald-700 hover:underline"
                                title="Open weekly status"
                              >
                                {s.sectionName}
                              </button>
                            </td>
                            <td>{s.teacherName}</td>
                            <td>
                              {s.coveredTopics} / {s.totalTopics}
                            </td>
                            <td>
                              <ProgressBar value={s.progressPercentage} />
                            </td>
                            <td className="text-xs text-gray-600">{s.deviationLabel || "—"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
