/**
 * Teacher's "Grader" tab: create grader accounts, pick graders and courses, tick the tasks they may do
 * (marks, samples, solutions, attendance, custom tasks), choose all or only some papers, and save.
 */
import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AuthContext } from "../../context/AuthContext.jsx";
import PageBackButton from "../../components/PageBackButton.jsx";
import GraderPaperPicker from "../../components/GraderPaperPicker.jsx";
import { getTeacherGraderTasks, saveGraderTasks } from "../../api/graderTasksApi";
import { useHodProgram } from "../../context/HodProgramContext.jsx";
import { createTeacherGrader, deleteGraderAllocation } from "../../api/graderAllocationsApi";
import { getAuthUserId } from "../../utils/helpers";
import { showAlert, showConfirm } from "../../utils/dialogs";
import { isPaperTask, pickKey, taskCoversPaper } from "../../utils/graderPapers";

const SYSTEM_CODES = new Set([
  "Attendance",
  "AssignmentMarks",
  "QuizMarks",
  "ExamMarks",
  "ComponentMarks",
  "Assignment",
  "Quiz",
  "ExamSamples",
  "AssignmentSolution",
  "QuizSolution",
  "ExamSolution",
]);

const DEFAULT_SYSTEM_TASKS = [
  { taskCode: "Attendance", label: "Attendance", progressText: "Not allowed yet" },
  { taskCode: "AssignmentMarks", label: "Assignment marks", progressText: "Not allowed yet" },
  { taskCode: "QuizMarks", label: "Quiz marks", progressText: "Not allowed yet" },
  { taskCode: "ExamMarks", label: "Exam marks", progressText: "Not allowed yet" },
  { taskCode: "ComponentMarks", label: "Component marks", progressText: "Not allowed yet" },
  { taskCode: "Assignment", label: "Assignment samples", progressText: "Not allowed yet" },
  { taskCode: "Quiz", label: "Quiz samples", progressText: "Not allowed yet" },
  { taskCode: "ExamSamples", label: "Exam samples", progressText: "Not allowed yet" },
  { taskCode: "AssignmentSolution", label: "Assignment solution", progressText: "Not allowed yet" },
  { taskCode: "QuizSolution", label: "Quiz solution", progressText: "Not allowed yet" },
  { taskCode: "ExamSolution", label: "Exam solution", progressText: "Not allowed yet" },
];

/** Ticked system tasks and custom tasks of a course, ready for editing. */
function draftFromCourse(course) {
  const tasks = course?.tasks || [];
  return {
    codes: new Set(tasks.filter((t) => t.assigned && SYSTEM_CODES.has(t.taskCode)).map((t) => t.taskCode)),
    custom: tasks
      .filter((t) => !SYSTEM_CODES.has(t.taskCode))
      .map((t) => ({ taskCode: t.taskCode, title: t.label, selected: Boolean(t.assigned) })),
  };
}

/** Picked papers of a grader by course and task. No entry means the task covers all papers. */
function picksFromCourses(courses) {
  const picks = {};
  for (const course of courses || []) {
    for (const task of course.tasks || []) {
      if (task.assigned && task.limitToSelected) {
        picks[pickKey(course.offeredCourseId, task.taskCode)] = task.assessmentIds;
      }
    }
  }
  return picks;
}

const EMPTY_GRADER_FORM = { graderType: "Student", fullName: "", aridNo: "", email: "", password: "" };
const ARID_PATTERN = /^\s*\d{4}-arid-\d{4}\s*$/i;

/** Manual "Create grader account" form: the account is allocated to the signed-in teacher. */
function CreateGraderModal({ teacherUserId, onClose, onCreated }) {
  const [form, setForm] = useState(EMPTY_GRADER_FORM);
  const [saving, setSaving] = useState(false);
  const isStudent = form.graderType === "Student";
  // Returns an input change handler that updates one form field.
  const set = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  // Checks the form (name, ARID format for students, email, password 6+) and creates the grader account.
  const submit = async (e) => {
    e.preventDefault();
    const fullName = form.fullName.trim();
    const email = form.email.trim();
    const aridNo = form.aridNo.trim();
    if (!fullName) return showAlert("Validation Error", "Full name is required.");
    if (isStudent && !ARID_PATTERN.test(aridNo)) {
      return showAlert("Validation Error", "Enter the student's ARID number, e.g. 2023-Arid-0184.");
    }
    if (!isStudent && aridNo && !ARID_PATTERN.test(aridNo)) {
      return showAlert("Validation Error", "ARID number must look like 2023-Arid-0184, or leave it empty.");
    }
    if (!email || !email.includes("@")) return showAlert("Validation Error", "A valid email is required.");
    if (form.password.trim().length < 6) return showAlert("Validation Error", "Password must be at least 6 characters.");
    try {
      setSaving(true);
      const result = await createTeacherGrader({
        teacherUserId,
        fullName,
        email,
        password: form.password,
        graderType: form.graderType,
        aridNo: aridNo || null,
      });
      onCreated(result, { email, fullName });
    } catch (error) {
      showAlert("Error", error.message);
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "mb-3 mt-1 min-h-[40px] w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 dark:border-[#1b2c2e] dark:bg-[#122427] dark:text-white";
  const labelClass = "text-sm font-extrabold text-gray-700 dark:text-gray-300";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs sm:p-4" onClick={onClose} role="presentation">
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[calc(100dvh-1.5rem)] w-full max-w-lg overflow-y-auto rounded-2xl bg-[#f8fafc] p-4 shadow-xl sm:max-h-[90vh] sm:p-6 dark:bg-[#0c181a] dark:text-white"
      >
        <div className="relative mb-4 text-center">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Create Grader Account</h2>
          <p className="mt-0.5 text-xs text-gray-500">The grader is added to your graders and can sign in with this email and password.</p>
          <button type="button" className="absolute right-0 top-0 text-3xl text-gray-500 hover:text-gray-800 dark:hover:text-gray-200" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>

        <p className={labelClass}>Grader is a</p>
        <div className="mb-3 mt-1 grid grid-cols-2 gap-2">
          {["Student", "Junior Lecturer"].map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => setForm((prev) => ({ ...prev, graderType: type }))}
              className={`min-h-[40px] rounded-lg border px-3 py-2 text-sm font-bold transition ${
                form.graderType === type
                  ? "border-emerald-600 bg-emerald-700 text-white"
                  : "border-gray-200 bg-white text-gray-800 hover:bg-gray-50 dark:border-[#1b2c2e] dark:bg-[#122427] dark:text-gray-100"
              }`}
            >
              {type}
            </button>
          ))}
        </div>

        <label className={labelClass}>Full Name</label>
        <input className={inputClass} value={form.fullName} onChange={set("fullName")} placeholder="e.g. Ali Raza" autoFocus />

        <label className={labelClass}>ARID No.{isStudent ? "" : " (optional)"}</label>
        <input className={inputClass} value={form.aridNo} onChange={set("aridNo")} placeholder="e.g. 2023-Arid-0184" />

        <label className={labelClass}>Email</label>
        <input className={inputClass} type="email" value={form.email} onChange={set("email")} placeholder="e.g. ali.raza@biit.edu.pk" />

        <label className={labelClass}>Password</label>
        <input className={inputClass} type="password" value={form.password} onChange={set("password")} placeholder="At least 6 characters" autoComplete="new-password" />

        <button type="submit" disabled={saving} className="app-btn-primary app-btn-primary-block min-h-[44px] w-full py-3 font-extrabold disabled:opacity-60">
          {saving ? "Creating…" : "Create account"}
        </button>
      </form>
    </div>
  );
}

/** The grader tasks page. */
export default function TeacherGraderTasksScreen() {
  const { user } = useContext(AuthContext);
  const teacherUserId = getAuthUserId(user);
  const [page, setPage] = useState({ catalog: [], graders: [] });
  const [selectedAllocationIds, setSelectedAllocationIds] = useState(() => new Set());
  const [selectedCourseIds, setSelectedCourseIds] = useState(() => new Set());
  const [selectedCodes, setSelectedCodes] = useState(() => new Set());
  const [paperPicks, setPaperPicks] = useState({});
  const [customTasks, setCustomTasks] = useState([]);
  const [newTask, setNewTask] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [createVisible, setCreateVisible] = useState(false);
  const pendingSelectId = useRef(null);

  const lastSingleLoadedId = useRef(null);

  const { selectedProgramId, loading: programsLoading } = useHodProgram();

  // Loads the teacher's graders, their courses and tasks.
  const load = useCallback(async () => {
    if (!teacherUserId) {
      setLoading(false);
      return;
    }
    if (programsLoading) return;
    try {
      setLoading(true);
      // Reset course selection so courses of the previous program are not kept.
      setSelectedCourseIds(new Set());
      lastSingleLoadedId.current = null;
      setPage(await getTeacherGraderTasks(teacherUserId, selectedProgramId));
    } catch (error) {
      showAlert("Error", error.message);
    } finally {
      setLoading(false);
    }
  }, [teacherUserId, selectedProgramId, programsLoading]);

  // Loads data when the page opens.
  useEffect(() => {
    load();
  }, [load]);

  const graders = page.graders || [];

  // Maintain valid selected grader allocation IDs
  useEffect(() => {
    if (graders.length === 0) {
      setSelectedAllocationIds(new Set());
      return;
    }
    const wanted = pendingSelectId.current;
    if (wanted && graders.some((g) => String(g.graderAllocationId) === wanted)) {
      pendingSelectId.current = null;
      setSelectedAllocationIds(new Set([wanted]));
      return;
    }
    setSelectedAllocationIds((prev) => {
      const valid = new Set([...prev].filter((id) => graders.some((g) => String(g.graderAllocationId) === id)));
      if (valid.size > 0) return valid;
      return new Set([String(graders[0].graderAllocationId)]);
    });
  }, [graders]);

  // Graders currently selected.
  const selectedGraders = useMemo(
    () => graders.filter((g) => selectedAllocationIds.has(String(g.graderAllocationId))),
    [graders, selectedAllocationIds]
  );

  // Courses of the selected grader (or the first grader).
  const courses = useMemo(() => {
    return selectedGraders[0]?.courses || graders[0]?.courses || [];
  }, [selectedGraders, graders]);

  // Courses currently selected.
  const selectedCourses = useMemo(() => {
    return courses.filter((c) => selectedCourseIds.has(String(c.offeredCourseId)));
  }, [courses, selectedCourseIds]);

  const taskSource = selectedCourses[0] || courses[0] || null;

  // When switching to a single grader, load their assigned course tasks draft
  useEffect(() => {
    if (selectedGraders.length !== 1) {
      if (selectedGraders.length === 0) {
        lastSingleLoadedId.current = null;
      }
      return;
    }
    const singleGrader = selectedGraders[0];
    const singleId = String(singleGrader.graderAllocationId);
    if (lastSingleLoadedId.current === singleId) return;
    lastSingleLoadedId.current = singleId;

    const list = singleGrader.courses || [];
    const already = list.filter((c) => (c.tasks || []).some((t) => t.assigned));
    const ids = (already.length ? already : list.slice(0, 1)).map((c) => String(c.offeredCourseId));
    setSelectedCourseIds(new Set(ids));
    const source = list.find((c) => String(c.offeredCourseId) === ids[0]) || list[0];
    const draft = draftFromCourse(source);
    setSelectedCodes(draft.codes);
    setCustomTasks(draft.custom);
    setPaperPicks(picksFromCourses(list));
  }, [selectedGraders]);

  // Task list to show: the default system tasks plus any custom tasks.
  const displaySystemTasks = useMemo(() => {
    const byCode = new Map();
    for (const task of DEFAULT_SYSTEM_TASKS) {
      byCode.set(task.taskCode, { ...task });
    }
    for (const item of page.catalog || []) {
      if (SYSTEM_CODES.has(item.taskCode)) {
        byCode.set(item.taskCode, {
          taskCode: item.taskCode,
          label: item.label || byCode.get(item.taskCode)?.label || item.taskCode,
          progressText: "Not allowed yet",
        });
      }
    }
    for (const task of taskSource?.tasks || []) {
      if (SYSTEM_CODES.has(task.taskCode)) {
        byCode.set(task.taskCode, {
          taskCode: task.taskCode,
          label: task.label || byCode.get(task.taskCode)?.label || task.taskCode,
          progressText: task.progressText || "Not allowed yet",
        });
      }
    }
    return DEFAULT_SYSTEM_TASKS.map((task) => byCode.get(task.taskCode) || task);
  }, [taskSource, page.catalog]);

  // Selects or unselects one grader.
  const toggleGrader = (id) => {
    const key = String(id);
    setSelectedAllocationIds((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  // Selects all graders.
  const selectAllGraders = () => {
    setSelectedAllocationIds(new Set(graders.map((g) => String(g.graderAllocationId))));
  };

  // Unselects all graders.
  const deselectAllGraders = () => {
    setSelectedAllocationIds(new Set());
  };

  // Ticks or unticks one task.
  const toggle = (code) => {
    setSelectedCodes((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  };

  // Sets the picked papers of one course and task (null = all papers).
  const changePicks = (key, ids) => {
    setPaperPicks((prev) => {
      const next = { ...prev };
      if (ids) next[key] = ids;
      else delete next[key];
      return next;
    });
  };

  // Names of graders outside the current selection who already have this paper for this task.
  const otherGradersFor = (course, taskCode, paperId) =>
    graders
      .filter((g) => !selectedAllocationIds.has(String(g.graderAllocationId)))
      .filter((g) => {
        const sameCourse = (g.courses || []).find((c) => c.offeredCourseId === course.offeredCourseId);
        return taskCoversPaper((sameCourse?.tasks || []).find((t) => t.taskCode === taskCode), paperId);
      })
      .map((g) => g.graderName);

  // Selects or unselects one course.
  const toggleCourse = (id) => {
    setSelectedCourseIds((prev) => {
      const next = new Set(prev);
      const key = String(id);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  // Selects all courses.
  const selectAllCourses = () => {
    setSelectedCourseIds(new Set(courses.map((c) => String(c.offeredCourseId))));
  };

  // Unselects all courses.
  const deselectAllCourses = () => {
    setSelectedCourseIds(new Set());
  };

  // Adds a custom task with the typed title.
  const addCustomTask = () => {
    const title = newTask.trim();
    if (!title) return;
    setCustomTasks((prev) => [...prev, { taskCode: "", title, selected: true }]);
    setNewTask("");
  };

  // After creating a grader: closes the popup, reloads and selects the new grader.
  const handleGraderCreated = async (result, { email, fullName }) => {
    setCreateVisible(false);
    const id = result?.graderAllocationId ?? result?.GraderAllocationId;
    if (id) pendingSelectId.current = String(id);
    await load();
    showAlert("Grader created", `${fullName} can now sign in with ${email}. Select courses and tasks below, then save.`);
  };

  // Removes the selected grader(s) from this teacher after confirmation.
  const handleRemoveAllocation = async () => {
    if (selectedGraders.length === 0) return;
    const isSingle = selectedGraders.length === 1;
    const title = isSingle ? `Remove ${selectedGraders[0].graderName}?` : `Remove ${selectedGraders.length} graders?`;
    const message = isSingle
      ? `${selectedGraders[0].graderName} will lose the tasks you assigned.`
      : `The selected graders (${selectedGraders.map((g) => g.graderName).join(", ")}) will lose the tasks you assigned.`;

    if (!(await showConfirm(title, message))) {
      return;
    }
    try {
      for (const grader of selectedGraders) {
        await deleteGraderAllocation(grader.graderAllocationId);
      }
      setSelectedAllocationIds(new Set());
      await load();
    } catch (error) {
      showAlert("Error", error.message);
    }
  };

  // Saves the ticked tasks for the selected graders and courses.
  const handleSave = async () => {
    if (selectedGraders.length === 0) {
      showAlert("Missing", "Select at least one grader first.");
      return;
    }
    if (selectedCourses.length === 0) {
      showAlert("Missing", "Select one or more courses first.");
      return;
    }
    const system = displaySystemTasks
      .filter((t) => SYSTEM_CODES.has(t.taskCode) && selectedCodes.has(t.taskCode))
      .map((t) => ({ taskCode: t.taskCode, title: t.label }));
    const tasks = [...system, ...customTasks.filter((t) => t.selected && t.title.trim())];
    if (tasks.length === 0) {
      showAlert("Missing", "Select at least one task before saving.");
      return;
    }
    // "Choose" with nothing ticked would give the grader no paper at all.
    for (const course of selectedCourses) {
      const empty = system.find((t) => paperPicks[pickKey(course.offeredCourseId, t.taskCode)]?.length === 0);
      if (empty) {
        showAlert("Missing", `Select at least one paper for "${empty.title}" on ${course.courseCode} ${course.sectionName}, or choose All.`);
        return;
      }
    }
    try {
      setSaving(true);
      let data = page;
      for (const grader of selectedGraders) {
        for (const course of selectedCourses) {
          data = await saveGraderTasks({
            teacherUserId,
            graderAllocationId: grader.graderAllocationId,
            offeredCourseId: course.offeredCourseId,
            programId: selectedProgramId || null,
            tasks: tasks.map((t) => {
              const ids = paperPicks[pickKey(course.offeredCourseId, t.taskCode)];
              return ids ? { ...t, limitToSelected: true, assessmentIds: ids } : t;
            }),
          });
        }
      }
      setPage(data);
      const graderMsg =
        selectedGraders.length === 1
          ? selectedGraders[0].graderName
          : `${selectedGraders.length} graders`;
      const courseMsg = `${selectedCourses.length} course${selectedCourses.length === 1 ? "" : "s"}`;
      showAlert("Saved", `Task list saved for ${graderMsg} across ${courseMsg}.`);
    } catch (error) {
      showAlert("Error", error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-full bg-page">
      <div className="flex flex-wrap items-start gap-3 border-b border-gray-200 bg-white px-4 py-3.5 sm:px-6 lg:px-8 dark:border-[#1b2c2e] dark:bg-[#071113]">
        <PageBackButton className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white">My Graders</h1>
          <p className="mt-0.5 text-xs text-gray-500">
            Create a grader account, or pick graders allocated to you. Select one or more graders and courses, then save their allowed tasks.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateVisible(true)}
          className="app-btn-primary shrink-0 px-4 py-2 text-sm font-extrabold"
        >
          + Create grader account
        </button>
      </div>
      {createVisible && (
        <CreateGraderModal
          teacherUserId={teacherUserId}
          onClose={() => setCreateVisible(false)}
          onCreated={handleGraderCreated}
        />
      )}

      <div className="w-full space-y-4 px-4 py-6 sm:px-6 lg:px-8">
        {loading ? (
          <div className="flex justify-center py-16">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-brand" />
          </div>
        ) : graders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-white px-6 py-12 text-center shadow-card dark:border-[#1b2c2e] dark:bg-[#0c181a]">
            <p className="text-sm font-medium text-gray-700 dark:text-gray-200">You have no graders yet.</p>
            <p className="mt-1 text-sm text-gray-500">Create an account for a student or junior lecturer, or ask Admin to allocate a grader to you.</p>
            <button
              type="button"
              onClick={() => setCreateVisible(true)}
              className="app-btn-primary mt-4 px-4 py-2 text-sm font-extrabold"
            >
              + Create grader account
            </button>
          </div>
        ) : (
          <>
            <div>
              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-extrabold uppercase tracking-wide text-gray-500">
                  Allocated to you {selectedGraders.length > 0 && `(${selectedGraders.length}/${graders.length} selected)`}
                </p>
                {graders.length > 1 && (
                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      onClick={selectAllGraders}
                      className="font-bold text-emerald-700 hover:underline dark:text-emerald-400"
                    >
                      Select all
                    </button>
                    <span className="text-gray-300 dark:text-gray-600">·</span>
                    <button
                      type="button"
                      onClick={deselectAllGraders}
                      className="font-medium text-gray-500 hover:underline dark:text-gray-400"
                    >
                      Clear
                    </button>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {graders.map((g) => {
                  const active = selectedAllocationIds.has(String(g.graderAllocationId));
                  return (
                    <button
                      key={g.graderAllocationId}
                      type="button"
                      onClick={() => toggleGrader(g.graderAllocationId)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-bold transition-all ${
                        active
                          ? "bg-emerald-700 text-white shadow-sm ring-2 ring-emerald-600/30"
                          : "border border-gray-200 bg-white text-gray-800 hover:border-gray-300 hover:bg-gray-50 dark:border-[#1b2c2e] dark:bg-[#0c181a] dark:text-gray-100 dark:hover:bg-[#122225]"
                      }`}
                    >
                      <span
                        className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-xs font-black ${
                          active ? "bg-white/20 text-white" : "bg-gray-100 text-gray-400 dark:bg-gray-800"
                        }`}
                      >
                        {active ? "✓" : "+"}
                      </span>
                      <span>{g.graderName}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {selectedGraders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-8 text-center shadow-card dark:border-[#1b2c2e] dark:bg-[#0c181a]">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                </div>
                <p className="text-sm font-bold text-gray-800 dark:text-gray-200">No grader selected</p>
                <p className="mt-1 text-xs text-gray-500">
                  Select one or more graders above to view their courses and configure allowed tasks.
                </p>
              </div>
            ) : (
              <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-card dark:border-[#1b2c2e] dark:bg-[#0c181a]">
                {selectedGraders.length === 1 ? (
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-extrabold text-gray-900 dark:text-white">{selectedGraders[0].graderName}</p>
                      <p className="text-xs text-gray-500">{selectedGraders[0].graderEmail}</p>
                    </div>
                    <button type="button" onClick={handleRemoveAllocation} className="text-xs font-bold text-red-600 hover:text-red-700">
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-4 dark:border-[#1b2c2e]">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                          {selectedGraders.length} Graders Selected
                        </span>
                        <span className="text-xs text-gray-500">Applying tasks in bulk</span>
                      </div>
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {selectedGraders.map((g) => (
                          <span
                            key={g.graderAllocationId}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs font-semibold text-gray-800 dark:border-gray-700 dark:bg-[#122225] dark:text-gray-200"
                          >
                            <span>{g.graderName}</span>
                            <span className="text-[11px] text-gray-400">({g.graderEmail})</span>
                            <button
                              type="button"
                              title={`Deselect ${g.graderName}`}
                              onClick={() => toggleGrader(g.graderAllocationId)}
                              className="ml-0.5 text-gray-400 hover:text-red-500"
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleRemoveAllocation}
                      className="text-xs font-bold text-red-600 hover:text-red-700"
                    >
                      Remove selected ({selectedGraders.length})
                    </button>
                  </div>
                )}

                <div className="mt-4 grid gap-5 lg:grid-cols-2 lg:items-start">
                  <div className="min-w-0">
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold text-gray-700 dark:text-gray-300">
                          Courses {selectedCourses.length > 0 && `(${selectedCourses.length} selected)`}
                        </p>
                        <p className="text-xs text-gray-500">Select every course this task list should apply to.</p>
                      </div>
                      {courses.length > 1 && (
                        <div className="flex shrink-0 items-center gap-2 text-xs">
                          <button
                            type="button"
                            onClick={selectAllCourses}
                            className="font-bold text-emerald-700 hover:underline dark:text-emerald-400"
                          >
                            Select all
                          </button>
                          <span className="text-gray-300 dark:text-gray-600">·</span>
                          <button
                            type="button"
                            onClick={deselectAllCourses}
                            className="font-medium text-gray-500 hover:underline dark:text-gray-400"
                          >
                            Clear
                          </button>
                        </div>
                      )}
                    </div>
                    {courses.length === 0 ? (
                      <p className="text-xs text-gray-400 italic">No offered courses found.</p>
                    ) : (
                      <ul className="max-h-80 space-y-2 overflow-y-auto pr-1">
                        {courses.map((course) => {
                          const id = String(course.offeredCourseId);
                          const checked = selectedCourseIds.has(id);
                          return (
                            <li key={id}>
                              <label
                                className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2 transition-colors ${
                                  checked
                                    ? "border-emerald-300 bg-emerald-50/40 dark:border-emerald-800/60 dark:bg-emerald-950/20"
                                    : "border-gray-100 hover:bg-gray-50 dark:border-[#1b2c2e] dark:hover:bg-[#122225]"
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  className="mt-1 h-4 w-4 accent-emerald-600"
                                  checked={checked}
                                  onChange={() => toggleCourse(course.offeredCourseId)}
                                />
                                <span>
                                  <span className="block text-sm font-bold text-gray-900 dark:text-white">
                                    {course.courseTitle}
                                  </span>
                                  <span className="text-xs text-gray-500">
                                    {course.courseCode} · {course.sectionName}
                                  </span>
                                </span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-gray-900 dark:text-white">Allowed tasks</p>
                    <p className="mt-0.5 text-xs text-gray-500">
                      Tick built-in work, or add your own lines. For marks, samples and solutions you can give all papers or only some. Save applies this list to every selected course and grader.
                    </p>

                    <ul className="mt-3 max-h-[32rem] space-y-2.5 overflow-y-auto pr-1">
                      {displaySystemTasks.map((task) => (
                        <li key={task.taskCode}>
                          <label className="flex cursor-pointer items-start gap-3">
                            <input
                              type="checkbox"
                              className="mt-1 h-4 w-4 accent-emerald-600"
                              checked={selectedCodes.has(task.taskCode)}
                              onChange={() => toggle(task.taskCode)}
                            />
                            <span>
                              <span className="block text-sm font-bold text-gray-900 dark:text-white">{task.label}</span>
                              <span className="mt-0.5 block text-xs text-gray-500">
                                {selectedCodes.has(task.taskCode)
                                  ? selectedGraders.length > 1 || selectedCourses.length > 1
                                    ? "Allowed"
                                    : task.progressText || "Allowed"
                                  : "Not allowed yet"}
                              </span>
                            </span>
                          </label>
                          {isPaperTask(task.taskCode) && selectedCodes.has(task.taskCode) && selectedCourses.length > 0 && (
                            <GraderPaperPicker
                              taskCode={task.taskCode}
                              courses={selectedCourses}
                              picks={paperPicks}
                              onChange={changePicks}
                              otherGradersFor={otherGradersFor}
                            />
                          )}
                        </li>
                      ))}
                    </ul>

                    <ul className="mt-3 space-y-2">
                      {customTasks.map((task, index) => (
                        <li
                          key={`${task.taskCode}-${index}`}
                          className="flex items-center justify-between gap-2 rounded-xl bg-gray-50 px-3 py-2 dark:bg-[#122225]"
                        >
                          <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                            <input
                              type="checkbox"
                              className="h-4 w-4 accent-emerald-600"
                              checked={Boolean(task.selected)}
                              onChange={() =>
                                setCustomTasks((prev) =>
                                  prev.map((item, i) => (i === index ? { ...item, selected: !item.selected } : item))
                                )
                              }
                            />
                            <span className="truncate text-sm font-semibold text-gray-900 dark:text-white">{task.title}</span>
                          </label>
                          <button
                            type="button"
                            className="text-xs font-bold text-red-600"
                            onClick={() => setCustomTasks((prev) => prev.filter((_, i) => i !== index))}
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-3 flex gap-2">
                      <input
                        value={newTask}
                        onChange={(e) => setNewTask(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addCustomTask();
                          }
                        }}
                        placeholder="Add your own task"
                        className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-[#1b2c2e] dark:bg-[#071113]"
                      />
                      <button
                        type="button"
                        onClick={addCustomTask}
                        className="shrink-0 rounded-xl border border-emerald-300 px-3 py-2 text-sm font-bold text-emerald-800 dark:border-emerald-700 dark:text-emerald-300"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving || selectedGraders.length === 0 || selectedCourses.length === 0}
                  className="mt-5 w-full rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white transition-opacity disabled:opacity-50"
                >
                  {saving
                    ? "Saving…"
                    : selectedGraders.length > 1
                    ? `Save task list for ${selectedGraders.length} graders (${selectedCourses.length} course${selectedCourses.length === 1 ? "" : "s"})`
                    : `Save task list (${selectedCourses.length} course${selectedCourses.length === 1 ? "" : "s"})`}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
