/**
 * Student home page: cards of the student's courses (grade, progress), with search; failing courses are shown
 * in light red.
 */
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import DashboardWelcomeBanner from "../../components/DashboardWelcomeBanner.jsx";
import { getStudentMe } from "../../api/studentPortalApi";
import { showAlert } from "../../utils/dialogs";

const PALETTES = [
  { gradient: "from-emerald-600 to-teal-500", text: "text-emerald-700 dark:text-emerald-400" },
  { gradient: "from-purple-600 to-indigo-500", text: "text-purple-700 dark:text-purple-400" },
  { gradient: "from-blue-600 to-cyan-500", text: "text-blue-700 dark:text-blue-400" },
  { gradient: "from-amber-600 to-yellow-500", text: "text-amber-700 dark:text-amber-400" },
  { gradient: "from-cyan-600 to-teal-500", text: "text-cyan-700 dark:text-cyan-400" },
  { gradient: "from-pink-600 to-rose-500", text: "text-pink-700 dark:text-pink-400" },
];

/** Picks a colour set from a name (always the same for the same name). */
function paletteFor(name = "") {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return PALETTES[Math.abs(hash) % PALETTES.length];
}

/** Initials from a name. */
function initials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "T";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** One course card (red when the grade is D or F). */
function CourseCard({ course, onOpen }) {
  const palette = paletteFor(course.courseTitle || course.courseCode);
  // Grade D or F = not passed: the whole card turns light red.
  const failing = Boolean(course.isFailing);
  const grade = course.grade;
  return (
    <article
      role="link"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onOpen())}
      className={`group flex cursor-pointer flex-col justify-between rounded-2xl border p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${
        failing
          ? "border-red-300 bg-red-50 hover:border-red-400 dark:border-red-900/60 dark:bg-red-950/30"
          : "border-gray-200 bg-white hover:border-emerald-500/40 dark:border-[#1b2c2e] dark:bg-[#0d181a]"
      }`}
    >
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${palette.gradient} text-sm font-bold text-white shadow-sm`}>
              {initials(course.courseTitle)}
            </div>
            <div className="min-w-0">
              <h3
                title={course.courseTitle}
                className="line-clamp-2 text-base font-bold leading-snug text-gray-900 group-hover:text-emerald-700 dark:text-white dark:group-hover:text-emerald-400"
              >
                {course.courseTitle}
              </h3>
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">{course.sectionName}</p>
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-gray-100 px-2.5 py-0.5 font-mono text-xs font-bold text-gray-700 dark:bg-[#122225] dark:text-gray-300">
            {course.courseCode}
          </span>
        </div>

        <p className="mt-4 flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
          <svg className="h-4 w-4 shrink-0 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          <span className="truncate">
            <span className="font-semibold text-gray-500 dark:text-gray-400">Teacher: </span>
            <span className="font-bold text-gray-800 dark:text-gray-100">{course.teacherName || "—"}</span>
          </span>
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-gray-500 dark:text-gray-400">
          <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300">
            {course.creditHours} credit hours
          </span>
          {course.sessionTitle && <span>{course.sessionTitle}</span>}
          {grade && (
            <span
              className={`rounded-md px-2 py-0.5 font-bold ${
                failing
                  ? "bg-red-100 text-red-800 dark:bg-red-900/60 dark:text-red-200"
                  : "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200"
              }`}
            >
              Grade {grade}
              {failing ? " · Not passed" : ""}
            </span>
          )}
        </div>
      </div>

      <div className={`mt-5 flex items-center justify-between gap-2 border-t pt-3.5 ${failing ? "border-red-200 dark:border-red-900/50" : "border-gray-100 dark:border-gray-800/80"}`}>
        <span className={`text-xs font-semibold ${failing ? "text-red-700 dark:text-red-300" : "text-gray-500 dark:text-gray-400"}`}>
          {failing ? "Not passed — see where to improve" : "Assignments · Quizzes · Exams"}
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpen();
          }}
          className="flex shrink-0 items-center gap-1.5 rounded-xl bg-gray-100 px-3.5 py-1.5 text-xs font-bold text-gray-700 transition hover:bg-emerald-600 hover:text-white dark:border dark:border-[#1b2c2e] dark:bg-[#122023] dark:text-gray-200 dark:hover:bg-emerald-600"
        >
          Open
          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </button>
      </div>
    </article>
  );
}

/** Grey placeholder card shown while loading. */
function CourseCardSkeleton() {
  return (
    <div className="h-[13.5rem] animate-pulse rounded-2xl border border-gray-200 bg-white p-5 dark:border-[#1b2c2e] dark:bg-[#0d181a]">
      <div className="flex items-center gap-3">
        <div className="h-11 w-11 rounded-full bg-gray-200 dark:bg-gray-800" />
        <div className="h-4 w-32 rounded bg-gray-200 dark:bg-gray-800" />
      </div>
      <div className="mt-5 h-4 w-3/4 rounded bg-gray-200 dark:bg-gray-800" />
      <div className="mt-3 h-3 w-1/3 rounded bg-gray-100 dark:bg-gray-800/80" />
      <div className="mt-10 h-8 w-full rounded-xl bg-gray-100 dark:bg-gray-800/80" />
    </div>
  );
}

/** The student home page. */
export default function StudentHomeScreen() {
  const navigate = useNavigate();
  const [me, setMe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Loads the student's profile and courses.
  useEffect(() => {
    let cancelled = false;
    getStudentMe()
      .then((data) => !cancelled && setMe(data))
      .catch((error) => !cancelled && showAlert("My Courses", error.message || "Could not load your courses."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const courses = me?.courses ?? [];
  // Courses filtered by the search text.
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return courses;
    return courses.filter((c) =>
      [c.courseTitle, c.courseCode, c.teacherName].some((v) => String(v || "").toLowerCase().includes(q))
    );
  }, [courses, search]);

  return (
    <div className="min-h-full bg-page">
      <div className="w-full px-4 pb-10 pt-4 sm:px-6 lg:px-8">
        <DashboardWelcomeBanner
          name={me?.fullName || "Student"}
          subtitle="Here are your courses, marks and results for this semester."
        />

        <section className="mt-6">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">My Courses</h2>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-gray-500 dark:text-gray-400">
                <span className="font-bold text-gray-800 dark:text-gray-100">{me?.fullName || "—"}</span>
                {me?.aridNo && (
                  <span className="rounded-md bg-emerald-100 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-900 dark:bg-emerald-900 dark:text-emerald-200">
                    {me.aridNo}
                  </span>
                )}
                {(me?.sections ?? []).length > 0 && <span>Section {me.sections.join(", ")}</span>}
                {(me?.programs ?? []).length > 0 && <span>· {me.programs.map((p) => p.programCode || p.programName).join(", ")}</span>}
                {!loading && <span>· {courses.length} {courses.length === 1 ? "course" : "courses"}</span>}
              </p>
            </div>
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search course or teacher…"
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm text-gray-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-600/20 sm:w-64 dark:border-[#1b2c2e] dark:bg-[#0c181a] dark:text-white"
              />
              <button
                type="button"
                onClick={() => navigate("/student/plo-results")}
                className="whitespace-nowrap rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
              >
                My PLO results →
              </button>
            </div>
          </div>

          {loading ? (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <CourseCardSkeleton key={i} />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm font-medium text-gray-500 dark:border-[#1b2c2e] dark:bg-[#0c181a]">
              {courses.length === 0 ? "You are not enrolled in any course yet." : `No course matches "${search}".`}
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {filtered.map((course) => (
                <CourseCard
                  key={course.offeredCourseId}
                  course={course}
                  onOpen={() => navigate(`/student/course/${course.offeredCourseId}`)}
                />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
