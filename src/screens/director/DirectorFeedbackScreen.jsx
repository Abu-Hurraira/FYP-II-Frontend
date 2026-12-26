/**
 * Director "Student Feedback" (module 4): students' ratings and comments about their teachers.
 * Only the Director can open it; it is anonymous (no student names are sent by the API).
 */
import React, { useEffect, useState } from "react";
import { getDirectorTeacherFeedback } from "../../api/qualityApi";
import { Stars } from "../../components/FolderQualityPanels.jsx";
import useDirectorPrograms from "./useDirectorPrograms";
import { Card, DirectorHeader, ProgramSelect, Spinner } from "./DirectorUi.jsx";

export default function DirectorFeedbackScreen() {
  const { programs } = useDirectorPrograms();
  const [programId, setProgramId] = useState(null);
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    setData(null);
    getDirectorTeacherFeedback(programId)
      .then((res) => {
        setData(res);
        setError("");
      })
      .catch((err) => setError(err.message));
  }, [programId]);

  return (
    <div className="min-h-full">
      <DirectorHeader
        title="Student Feedback"
        subtitle="What students say about their teachers. Only you (Director) can see this. Student names are hidden."
        right={<ProgramSelect programs={programs} value={programId} onChange={setProgramId} allowAll />}
      />
      <div className="w-full space-y-3 px-4 pb-8 pt-4 sm:px-6 lg:px-8">
        {error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
        {!data ? (
          <Spinner />
        ) : data.teachers.length === 0 ? (
          <Card>
            <p className="py-6 text-center text-sm text-gray-500">No student feedback yet.</p>
          </Card>
        ) : (
          <>
            <p className="text-xs text-gray-500">{data.totalFeedback} feedback(s) · lowest average first</p>
            {data.teachers.map((t) => (
              <Card key={t.teacherUserId}>
                <button
                  type="button"
                  onClick={() => setOpen(open === t.teacherUserId ? null : t.teacherUserId)}
                  className="flex w-full flex-wrap items-center justify-between gap-2 text-left"
                >
                  <div>
                    <p className="text-base font-semibold text-gray-900 dark:text-white">{t.teacherName}</p>
                    <p className="text-xs text-gray-500">
                      {t.count} feedback(s) · {t.courses.length} course(s)
                    </p>
                  </div>
                  <span className="flex items-center gap-2">
                    <Stars value={Math.round(t.averageRating)} />
                    <span className="text-sm font-bold text-gray-800 dark:text-gray-100">{Number(t.averageRating).toFixed(2)}</span>
                    <span className="text-gray-400">{open === t.teacherUserId ? "▲" : "▼"}</span>
                  </span>
                </button>
                {open === t.teacherUserId ? (
                  <div className="mt-3 space-y-3 border-t border-gray-100 pt-3 dark:border-[#1b2c2e]">
                    {t.courses.map((c) => (
                      <div key={c.offeredCourseId}>
                        <p className="text-sm font-semibold text-gray-900 dark:text-white">
                          {c.courseCode} · {c.courseTitle}
                          <span className="font-normal text-gray-500">
                            {" "}
                            · {c.programCode} {c.sectionName} · {c.sessionTitle} · {Number(c.averageRating).toFixed(2)}★ ({c.count})
                          </span>
                        </p>
                        <ul className="mt-1 space-y-1">
                          {c.comments.map((m, i) => (
                            <li key={i} className="rounded-lg bg-gray-50 px-3 py-1.5 text-sm dark:bg-[#071113]">
                              <span className="mr-2 text-amber-600">{"★".repeat(m.rating)}</span>
                              <span className="text-gray-800 dark:text-gray-200">{m.comment || <em className="text-gray-400">No comment</em>}</span>
                              <span className="ml-2 text-[11px] text-gray-400">{new Date(m.date).toLocaleDateString()}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                ) : null}
              </Card>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
