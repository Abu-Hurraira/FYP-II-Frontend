/**
 * Teacher page "Fail Students":
 *  1) all my courses with the number of fail students
 *  2) click a course -> only its fail students
 *  3) click a student -> failed PLO -> failed CLOs -> topics to revise (same answer the student sees)
 * Fail = a PLO below its pass target, or final grade D / F.
 */
import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getFailStudentCourses, getFailStudents } from "../../api/failStudentsApi";
import { Card, SimplePage, inputClass, useApiData } from "../../components/SimplePage.jsx";
import { CloTopics, countTopics, pct } from "../student/StudentTopicsToStudy.jsx";

const redChip = "rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-800 dark:bg-red-950 dark:text-red-300";
const ploChip =
  "rounded-lg border border-gray-300 bg-white px-2.5 py-0.5 text-xs font-black text-gray-900 dark:border-gray-600 dark:bg-[#0a1517] dark:text-white";

/** One course card. */
function CourseCard({ course, selected, onClick }) {
  const noResult = course.studentsWithResult === 0;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`w-full rounded-2xl border bg-white p-4 text-left transition hover:border-emerald-500 dark:bg-[#0c181a] ${
        selected ? "border-emerald-600 ring-2 ring-emerald-600/30" : "border-gray-200 dark:border-[#1b2c2e]"
      }`}
    >
      <span className="block text-sm font-bold text-gray-900 dark:text-white">{course.courseTitle}</span>
      <span className="mt-0.5 block text-xs text-gray-500 dark:text-gray-400">
        {[course.courseCode, course.sectionName, course.programCode].filter(Boolean).join(" · ")}
      </span>
      <span className="mt-3 block text-xs font-bold">
        {noResult ? (
          <span className="text-gray-500 dark:text-gray-400">No marks yet</span>
        ) : course.failCount > 0 ? (
          <span className={redChip}>
            {course.failCount} of {course.studentsWithResult} fail
          </span>
        ) : (
          <span className="text-emerald-700 dark:text-emerald-400">No fail students</span>
        )}
      </span>
    </button>
  );
}

/** One fail student. Click to open the PLOs, CLOs and topics. */
function StudentRow({ student }) {
  const [open, setOpen] = useState(false);
  const plos = student.plos ?? [];
  return (
    <Card>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex w-full flex-wrap items-center justify-between gap-2 text-left"
      >
        <span>
          <span className="block text-sm font-bold text-gray-900 dark:text-white">{student.fullName}</span>
          <span className="block text-xs text-gray-500 dark:text-gray-400">{student.aridNo}</span>
        </span>
        <span className="flex flex-wrap items-center gap-2">
          {student.grade ? (
            <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
              Grade {student.grade} ({pct(student.percentage)})
            </span>
          ) : null}
          {plos.map((p) => (
            <span key={p.ploId} className={redChip}>
              {p.ploCode} {pct(p.percent)}
            </span>
          ))}
          <span aria-hidden className="text-gray-500">{open ? "▲" : "▼"}</span>
        </span>
      </button>

      {open ? (
        <div className="mt-4 space-y-5 border-t border-gray-100 pt-4 dark:border-[#1b2c2e]">
          {plos.length === 0 ? (
            <p className="text-sm text-gray-600 dark:text-gray-400">
              The final grade is low, but no PLO is below its pass target, so there are no topics to show.
            </p>
          ) : null}
          {plos.map((p) => (
            <section key={p.ploId}>
              <div className="flex flex-wrap items-center gap-2">
                <span className={ploChip}>{p.ploCode}</span>
                <span className={redChip}>
                  {pct(p.percent)} · below {pct(p.passTargetPercent)}
                </span>
                <span className="text-xs text-gray-600 dark:text-gray-300">{countTopics(p.clos)} topic(s) to revise</span>
              </div>
              {p.ploDescription ? <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{p.ploDescription}</p> : null}
              <div className="mt-3 space-y-4 border-l-2 border-amber-200 pl-4 dark:border-amber-900/50">
                {p.clos.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400">No single CLO is below 50% for this PLO.</p>
                ) : (
                  p.clos.map((c) => (
                    <CloTopics key={c.cloId} clo={c} emptyText="No approved topics are mapped to this CLO yet." />
                  ))
                )}
              </div>
            </section>
          ))}
        </div>
      ) : null}
    </Card>
  );
}

/** The fail students of the chosen course. */
function FailStudentList({ offeredCourseId }) {
  const { data, error, loading } = useApiData(() => getFailStudents(offeredCourseId), offeredCourseId);
  const [search, setSearch] = useState("");

  if (error) return <p className="text-sm text-red-600">{error}</p>;
  if (loading) return <p className="text-sm">Loading fail students...</p>;

  const word = search.trim().toLowerCase();
  const students = data.students.filter((s) => `${s.fullName} ${s.aridNo}`.toLowerCase().includes(word));
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold">
            {data.courseTitle} · {data.sectionName}
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {data.failCount} fail student(s). Click a student to see the topics to revise.
          </p>
        </div>
        {data.students.length > 0 ? (
          <input
            className={`${inputClass} sm:!w-64`}
            placeholder="Search name or ARID no"
            aria-label="Search name or ARID no"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        ) : null}
      </div>
      {(data.warnings ?? []).map((w) => (
        <p key={w} className="text-sm text-amber-700 dark:text-amber-400">{w}</p>
      ))}
      {students.length === 0 ? (
        <Card>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {word ? "No student matches your search." : data.studentsWithResult === 0 ? "No marks yet." : "No fail students in this course."}
          </p>
        </Card>
      ) : (
        students.map((s) => <StudentRow key={s.studentId} student={s} />)
      )}
    </section>
  );
}

export default function TeacherFailStudentsScreen() {
  const { data: courses, error, loading } = useApiData(getFailStudentCourses, "courses");
  const [params, setParams] = useSearchParams();
  const selectedId = Number(params.get("course")) || null; // kept in the address, so refresh keeps the course

  // Opens the first course that has fail students.
  useEffect(() => {
    if (!courses || selectedId) return;
    const first = courses.find((c) => c.failCount > 0);
    if (first) setParams({ course: first.offeredCourseId }, { replace: true });
  }, [courses, selectedId, setParams]);

  return (
    <SimplePage title="Fail Students" loading={loading} error={error}>
      <p className="text-sm text-gray-600 dark:text-gray-400">
        All your courses. A student is listed when a PLO is below its pass target, or the final grade is D or F.
      </p>
      {courses?.length === 0 ? <Card>You have no courses yet.</Card> : null}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {(courses ?? []).map((c) => (
          <CourseCard
            key={c.offeredCourseId}
            course={c}
            selected={c.offeredCourseId === selectedId}
            onClick={() => setParams({ course: c.offeredCourseId }, { replace: true })}
          />
        ))}
      </div>
      {selectedId ? <FailStudentList key={selectedId} offeredCourseId={selectedId} /> : null}
    </SimplePage>
  );
}
