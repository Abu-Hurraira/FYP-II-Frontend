import React, { useCallback, useContext, useEffect, useState } from "react";
import { AuthContext } from "../../context/AuthContext.jsx";
import { useHodProgram } from "../../context/HodProgramContext.jsx";
import { getTeacherAllocatedTasks } from "../../api/hodUploadAllocationApi";
import PageBackButton from "../../components/PageBackButton.jsx";
import theme from "../../styles/theme";
import { showAlert } from "../../utils/dialogs";

/** Same task names as the HOD Allocation page. */
const TASKS = [
  { key: "clos", doneKey: "closDone", label: "CLOs", hint: "CLOs, CLO-PLO map and Task-CLO map", doneHint: "approved by HOD" },
  { key: "mid", doneKey: "midDone", label: "Mid", hint: "Mid term exam paper", doneHint: "paper approved by HOD" },
  { key: "final", doneKey: "finalDone", label: "Final", hint: "Final term exam paper", doneHint: "paper approved by HOD" },
  { key: "folderContents", doneKey: "folderContentsDone", label: "Folder Contents", hint: "Weekly content and folder contents", doneHint: "approved by HOD" },
];

const PENDING_BADGE =
  "rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-bold text-gray-600 dark:border-[#1b2c2e] dark:bg-[#122427] dark:text-gray-300";
const DONE_BADGE =
  "rounded-full border border-emerald-300 bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-800/40 dark:bg-emerald-950/50 dark:text-emerald-300";

/** Page listing the tasks the HOD allocated to this teacher per course. */
export default function TeacherTasksScreen() {
  const { user } = useContext(AuthContext);
  const teacherUserId = user?.userId;
  const { selectedProgramId, selectedProgram, loading: programsLoading } = useHodProgram();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  const programLabel = selectedProgram
    ? selectedProgram.programCode || selectedProgram.programName
    : "";

  // Loads the teacher's allocated tasks for the selected program.
  const loadTasks = useCallback(async () => {
    if (!teacherUserId) {
      setLoading(false);
      return;
    }
    if (programsLoading) return;
    try {
      setLoading(true);
      setCourses([]);
      setCourses(await getTeacherAllocatedTasks(teacherUserId, selectedProgramId));
    } catch (error) {
      showAlert("Error", error.message);
    } finally {
      setLoading(false);
    }
  }, [teacherUserId, selectedProgramId, programsLoading]);

  // Loads tasks when the page opens.
  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  return (
    <div className="min-h-full bg-page">
      <div className="flex flex-wrap items-start gap-3 border-b border-gray-200 bg-white px-4 py-3.5 sm:px-6 lg:px-8">
        <PageBackButton className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-semibold text-gray-900">View Tasks</h1>
          <p className="mt-0.5 text-xs text-gray-500">
            {programLabel
              ? `Tasks allocated to you by the HOD in ${programLabel}`
              : "Tasks allocated to you by the HOD"}
          </p>
        </div>
      </div>

      <div className="w-full px-4 pb-8 pt-4 sm:px-6 lg:px-8">
        {loading ? (
          <div className="flex justify-center py-20">
            <div
              className="h-12 w-12 animate-spin rounded-full border-4 border-gray-200 border-t-transparent"
              style={{ borderTopColor: theme.colors.primary }}
            />
          </div>
        ) : courses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-white px-6 py-12 text-center shadow-card dark:border-[#1b2c2e] dark:bg-[#0c181a]">
            <p className="text-base font-bold text-gray-800 dark:text-gray-100">No tasks allocated to you</p>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              The HOD has not allocated any task to you
              {programLabel ? ` in ${programLabel}` : ""} yet. You can still work on your courses;
              tasks such as CLOs, Mid and Final papers and folder contents will appear here once the
              HOD allocates them to you.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {courses.map((course) => {
              const assigned = TASKS.filter((task) => course[task.key]);
              const doneCount = assigned.filter((task) => course[task.doneKey]).length;
              return (
                <div
                  key={course.courseId}
                  className="rounded-2xl border border-gray-100 bg-white p-4 shadow-card shadow-sm dark:border-[#1b2c2e] dark:bg-[#0c181a]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-base font-extrabold text-gray-900 dark:text-white">{course.courseTitle}</p>
                      <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                        {course.courseCode}
                        {course.sections.length ? ` · Your sections: ${course.sections.join(", ")}` : ""}
                      </p>
                    </div>
                    <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-black text-emerald-800 dark:border-emerald-800/40 dark:bg-emerald-950/50 dark:text-emerald-300">
                      {doneCount}/{assigned.length} done
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {assigned.map((task) => {
                      const done = Boolean(course[task.doneKey]);
                      return (
                        <span
                          key={task.key}
                          title={done ? `${task.hint} — ${task.doneHint}` : `${task.hint} — not completed yet`}
                          className={done ? DONE_BADGE : PENDING_BADGE}
                        >
                          {done ? `✓ ${task.label}` : task.label}
                        </span>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
