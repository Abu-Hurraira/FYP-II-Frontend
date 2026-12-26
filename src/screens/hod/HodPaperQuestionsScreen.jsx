/**
 * HOD "Paper Questions" (optional): the same "Question Allocation" box the Main Teacher has.
 * Step 1: the courses of the selected program. Step 2: Mid or Final of that course. Step 3: the paper's
 * "Question Allocation" card — the HOD can plan the questions (marks, CLO %) and choose who writes each one.
 * If the HOD does nothing here, the Main Teacher allocates the questions as usual.
 * The step is kept in the URL (?course=…&exam=…) so refresh / back work.
 * Courses whose teacher was given Mid / Final but has not made the paper yet are listed as "Waiting for teacher"
 * (assessmentId 0); their box opens once the teacher creates the paper.
 */
import React, { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext.jsx";
import { useHodProgram } from "../../context/HodProgramContext.jsx";
import HodMintHeader from "../../components/HodMintHeader.jsx";
import QuestionAllocationLauncher from "../../components/QuestionAllocationBox.jsx";
import { getHodPapers } from "../../api/examQuestionAllocationApi";
import { showAlert } from "../../utils/dialogs";
import theme from "../../styles/theme";

const PAPER_STATUS = {
  Draft: { label: "Being made", cls: "border-gray-200 bg-gray-50 text-gray-600" },
  Rejected: { label: "Rejected", cls: "border-red-200 bg-red-50 text-red-700" },
  PendingReview: { label: "With you for review", cls: "border-amber-300 bg-amber-50 text-amber-900" },
  Approved: { label: "Approved", cls: "border-emerald-300 bg-emerald-50 text-emerald-800" },
  NotCreated: { label: "Waiting for teacher", cls: "border-orange-300 bg-orange-50 text-orange-800" },
};
const EXAMS = ["Mid", "Final"];

const courseKey = (p) => `${p.courseCode}|${p.sessionTitle}`;
/** True for an allocated paper the teacher has not created yet (no box to open). */
const notCreated = (p) => !p.assessmentId;

function StatusChip({ status }) {
  const st = PAPER_STATUS[status] || PAPER_STATUS.Draft;
  return <span className={`whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-bold ${st.cls}`}>{st.label}</span>;
}

const cardCls =
  "w-full rounded-2xl border border-gray-200 bg-white p-4 text-left shadow-card transition hover:border-emerald-400 hover:bg-emerald-50/40 dark:border-[#1b2c2e] dark:bg-[#0c181a]";

/** "Courses › CSC-204 › Mid" with clickable steps. */
function Crumbs({ course, exam, onCourses, onCourse }) {
  return (
    <nav className="flex flex-wrap items-center gap-1 text-sm" aria-label="Steps">
      <button type="button" onClick={onCourses} className="rounded-lg px-2 py-1 font-semibold text-emerald-800 hover:bg-emerald-50">
        Courses
      </button>
      {course ? (
        <>
          <span className="text-gray-400">›</span>
          {exam ? (
            <button type="button" onClick={onCourse} className="rounded-lg px-2 py-1 font-semibold text-emerald-800 hover:bg-emerald-50">
              {course.courseCode}
            </button>
          ) : (
            <span className="px-2 py-1 font-semibold text-gray-800">{course.courseCode}</span>
          )}
        </>
      ) : null}
      {exam ? (
        <>
          <span className="text-gray-400">›</span>
          <span className="px-2 py-1 font-semibold text-gray-800">{exam}</span>
        </>
      ) : null}
    </nav>
  );
}

export default function HodPaperQuestionsScreen() {
  const { user } = useContext(AuthContext);
  const hodUserId = user?.userId;
  const { selectedProgramId, selectedProgram, loading: programsLoading } = useHodProgram();
  const [papers, setPapers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();

  const selectedCourseKey = params.get("course") || "";
  const selectedExam = EXAMS.includes(params.get("exam")) ? params.get("exam") : "";

  const go = (course, exam) => {
    const next = {};
    if (course) next.course = course;
    if (course && exam) next.exam = exam;
    setParams(next);
  };

  // Loads the program's papers. quiet = no spinner (after "Allocate").
  const load = useCallback(
    async (quiet = false) => {
      if (!hodUserId || !selectedProgramId || programsLoading) return;
      try {
        if (!quiet) setLoading(true);
        setPapers((await getHodPapers(hodUserId, selectedProgramId)) || []);
      } catch (err) {
        showAlert("Paper Questions", err.message);
      } finally {
        setLoading(false);
      }
    },
    [hodUserId, selectedProgramId, programsLoading]
  );

  useEffect(() => {
    load();
  }, [load]);

  // Courses (one per course + session), each with its Mid / Final papers.
  const courses = useMemo(() => {
    const map = new Map();
    papers.forEach((p) => {
      const key = courseKey(p);
      if (!map.has(key)) {
        map.set(key, {
          key,
          courseCode: p.courseCode,
          courseTitle: p.courseTitle,
          sessionTitle: p.sessionTitle,
          mainTeacherName: p.mainTeacherName,
          sectionName: p.sectionName,
          papers: [],
        });
      }
      const c = map.get(key);
      // Prefer the teacher / section of a real paper over a "waiting" one.
      if (!notCreated(p) && c.papers.every(notCreated)) {
        c.mainTeacherName = p.mainTeacherName;
        c.sectionName = p.sectionName;
      }
      c.papers.push(p);
    });
    // Courses with a real paper first, then the ones still waiting for the teacher.
    return [...map.values()].sort((a, b) => Number(a.papers.every(notCreated)) - Number(b.papers.every(notCreated)));
  }, [papers]);

  const course = courses.find((c) => c.key === selectedCourseKey) || null;
  const examPapers = course && selectedExam ? course.papers.filter((p) => p.examType === selectedExam && !notCreated(p)) : [];
  const waitingCount = courses.filter((c) => c.papers.every(notCreated)).length;

  const q = search.trim().toLowerCase();
  const shownCourses = q
    ? courses.filter((c) => `${c.courseCode} ${c.courseTitle} ${c.mainTeacherName}`.toLowerCase().includes(q))
    : courses;

  const sum = (list, f) => list.reduce((s, p) => s + (p[f] || 0), 0);

  return (
    <div className="min-h-full bg-page pb-12">
      <HodMintHeader
        title="Paper Questions"
        subtitle={`Optional: choose a course, then Mid or Final, then plan its questions (marks, CLO %) and who writes each one${
          selectedProgram ? ` in ${selectedProgram.programCode || selectedProgram.programName}` : ""
        }. If you leave it, the Main Teacher decides.`}
      />

      <div className="w-full space-y-4 px-4 pt-4 sm:px-6 lg:px-8">
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-gray-200 border-t-transparent" style={{ borderTopColor: theme.colors.primary }} />
          </div>
        ) : courses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-white px-6 py-12 text-center shadow-card dark:border-[#1b2c2e] dark:bg-[#0c181a]">
            <p className="text-base font-bold text-gray-800 dark:text-gray-100">No Mid / Final allocation yet</p>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              A course appears here when you tick a teacher for Mid / Final on the Allocation page.
            </p>
          </div>
        ) : (
          <>
            <Crumbs course={course} exam={course ? selectedExam : ""} onCourses={() => go()} onCourse={() => go(course?.key)} />

            {/* ---------- Step 1: courses ---------- */}
            {!course ? (
              <>
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search course or teacher"
                  className="w-full max-w-md rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm"
                  aria-label="Search course"
                />
                {waitingCount > 0 ? (
                  <p className="text-xs text-gray-500">
                    {courses.length} courses · {waitingCount} waiting: the teacher has not created the Mid / Final paper on their course yet.
                    You can open those once the paper is created.
                  </p>
                ) : null}
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {shownCourses.map((c) => (
                    <button key={c.key} type="button" onClick={() => go(c.key)} className={cardCls}>
                      <p className="text-base font-black text-gray-900 dark:text-white">{c.courseCode}</p>
                      <p className="truncate text-sm font-semibold text-gray-700 dark:text-gray-200">{c.courseTitle}</p>
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        {c.sessionTitle} · Main Teacher: {c.mainTeacherName} ({c.sectionName})
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-bold text-gray-700">
                        {EXAMS.map((ex) => {
                          const all = c.papers.filter((p) => p.examType === ex);
                          const list = all.filter((p) => !notCreated(p));
                          if (all.length && !list.length) {
                            return (
                              <span key={ex} className="rounded-lg border border-orange-300 bg-orange-50 px-2 py-0.5 text-orange-800">
                                {ex}: waiting for teacher
                              </span>
                            );
                          }
                          return list.length ? (
                            <span key={ex} className="rounded-lg border border-gray-200 px-2 py-0.5">
                              {ex}: {sum(list, "questionCount")} questions
                              {sum(list, "allocatedCount") ? ` · ${sum(list, "allocatedCount")} given out` : ""}
                            </span>
                          ) : null;
                        })}
                      </div>
                    </button>
                  ))}
                  {shownCourses.length === 0 ? <p className="text-sm text-gray-500">No course matches “{search}”.</p> : null}
                </div>
              </>
            ) : null}

            {/* ---------- Step 2: Mid or Final ---------- */}
            {course && !selectedExam ? (
              <div className="space-y-3">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                    {course.courseCode} · {course.courseTitle}
                  </h2>
                  <p className="text-xs text-gray-500">
                    {course.sessionTitle} · Main Teacher: {course.mainTeacherName} ({course.sectionName})
                  </p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {EXAMS.map((ex) => {
                    const waiting = course.papers.find((p) => p.examType === ex && notCreated(p));
                    const list = course.papers.filter((p) => p.examType === ex && !notCreated(p));
                    return (
                      <button
                        key={ex}
                        type="button"
                        disabled={list.length === 0}
                        onClick={() => go(course.key, ex)}
                        className={`${cardCls} disabled:cursor-not-allowed disabled:opacity-50`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xl font-black text-gray-900 dark:text-white">{ex === "Mid" ? "Mid Term" : "Final Term"}</span>
                          {list[0] ? <StatusChip status={list[0].paperStatus} /> : waiting ? <StatusChip status="NotCreated" /> : null}
                        </div>
                        <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                          {list.length === 0
                            ? waiting
                              ? `${waiting.mainTeacherName} (${waiting.sectionName}) has the ${ex} allocation but has not created the ${ex} paper yet. It opens here once they create it.`
                              : `No ${ex} allocation on this course.`
                            : `${list.length > 1 ? `${list.length} papers · ` : ""}${sum(list, "questionCount")} questions · ${
                                sum(list, "allocatedCount") ? `${sum(list, "allocatedCount")} given out · ${sum(list, "submittedCount")} submitted` : "none given out"
                              }`}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {/* ---------- Step 3: the box (same as the Main Teacher's) ---------- */}
            {course && selectedExam ? (
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                    {course.courseCode} · {selectedExam === "Mid" ? "Mid Term" : "Final Term"}
                  </h2>
                  <p className="text-xs text-gray-500">
                    {course.courseTitle} · {course.sessionTitle} · Main Teacher: {course.mainTeacherName} ({course.sectionName})
                  </p>
                </div>
                {examPapers.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-gray-200 bg-white p-6 text-sm text-gray-500">No {selectedExam} paper on this course.</p>
                ) : (
                  examPapers.map((p) => (
                    <div key={p.assessmentId} className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {examPapers.length > 1 ? <p className="text-sm font-bold text-gray-800">{p.paperTitle}</p> : null}
                          <StatusChip status={p.paperStatus} />
                        </div>
                        <button
                          type="button"
                          onClick={() => navigate(`/hod/exam-coverage/${p.assessmentId}`)}
                          className="rounded-xl border border-sky-300 px-3 py-1.5 text-xs font-semibold text-sky-800"
                        >
                          Topic coverage →
                        </button>
                      </div>
                      <QuestionAllocationLauncher
                        assessmentId={p.assessmentId}
                        teacherUserId={hodUserId}
                        mode="hod"
                        onSaved={() => load(true)}
                      />
                    </div>
                  ))
                )}
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
