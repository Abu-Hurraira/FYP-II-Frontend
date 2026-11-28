import React, { useCallback, useContext, useEffect, useState } from "react";
import { AuthContext } from "../../context/AuthContext.jsx";
import { useHodProgram } from "../../context/HodProgramContext.jsx";
import { getTeacherAllocatedTasks } from "../../api/hodUploadAllocationApi";
import PageBackButton from "../../components/PageBackButton.jsx";
import theme from "../../styles/theme";
import { showAlert } from "../../utils/dialogs";

/** Same task names as the HOD Allocation page. */
const TASKS = [
  { key: "clos", label: "CLOs", hint: "CLOs, CLO-PLO map and Task-CLO map" },
  { key: "mid", label: "Mid", hint: "Mid term exam paper" },
  { key: "final", label: "Final", hint: "Final term exam paper" },
  { key: "folderContents", label: "Folder Contents", hint: "Weekly content and folder contents" },
];

export default function TeacherTasksScreen() {
  const { user } = useContext(AuthContext);
  const teacherUserId = user?.userId;
  const { selectedProgramId, selectedProgram, loading: programsLoading } = useHodProgram();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  const programLabel = selectedProgram
    ? selectedProgram.programCode || selectedProgram.programName
    : "";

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
                      {assigned.length} task{assigned.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {assigned.map((task) => (
                      <span
                        key={task.key}
                        title={task.hint}
                        className="rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-bold text-blue-800 dark:border-blue-800/40 dark:bg-blue-950/50 dark:text-blue-200"
                      >
                        {task.label}
                      </span>
                    ))}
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
