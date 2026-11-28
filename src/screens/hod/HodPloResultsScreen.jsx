import React, { useContext, useEffect, useMemo, useState } from "react";
import { AuthContext } from "../../context/AuthContext.jsx";
import { useHodProgram } from "../../context/HodProgramContext.jsx";
import { getStudentsByProgram } from "../../api/studentsApi";
import { getStudentProgramPloSummary } from "../../api/cloAttainmentApi";
import { showAlert } from "../../utils/dialogs";
import HodMintHeader from "../../components/HodMintHeader.jsx";

function formatPct(value) {
  if (value == null || value === "") return "—";
  const n = Number(value);
  return Number.isFinite(n) ? `${n.toFixed(n % 1 === 0 ? 0 : 1)}%` : "—";
}

function formatMarks(obtained, maximum) {
  const got = Number(obtained) || 0;
  const max = Number(maximum) || 0;
  if (max <= 0 && got <= 0) return "0/0";
  return `${got}/${max}`;
}

function getPloFailedClosAlert(plo) {
  if (!plo) return null;
  if (plo.alertMessage || plo.AlertMessage) {
    return plo.alertMessage || plo.AlertMessage;
  }

  const failed = Boolean(plo.failed ?? plo.Failed);
  if (!failed) return null;

  const courses = plo.courses ?? plo.Courses ?? [];
  const failedClos = [];

  for (const course of courses) {
    const clos = course.clos ?? course.Clos ?? [];
    for (const clo of clos) {
      const got = Number(clo.obtained ?? clo.Obtained) || 0;
      const max = Number(clo.maximum ?? clo.Maximum) || 0;
      const pct = clo.percentage ?? clo.Percentage;
      const isCloFailed = (pct != null && Number(pct) < 50) || (max > 0 && got / max < 0.5);
      if (isCloFailed) {
        const code = clo.cloCode || clo.CloCode || `CLO-${clo.cloId || clo.CloId}`;
        if (!failedClos.includes(code)) {
          failedClos.push(code);
        }
      }
    }
  }

  if (failedClos.length === 0) {
    let lowestClo = null;
    let lowestPct = 100;
    for (const course of courses) {
      for (const clo of (course.clos ?? course.Clos ?? [])) {
        const got = Number(clo.obtained ?? clo.Obtained) || 0;
        const max = Number(clo.maximum ?? clo.Maximum) || 0;
        const pct = max > 0 ? (got / max) * 100 : 100;
        if (pct < lowestPct) {
          lowestPct = pct;
          lowestClo = clo.cloCode || clo.CloCode;
        }
      }
    }
    if (lowestClo) failedClos.push(lowestClo);
  }

  const ploCode = plo.ploCode || plo.PloCode || "this PLO";
  if (failedClos.length === 0) {
    return `Mapped CLOs should be repeated to pass ${ploCode}`;
  }

  let joined;
  if (failedClos.length === 1) {
    joined = failedClos[0];
  } else if (failedClos.length === 2) {
    joined = `${failedClos[0]} and ${failedClos[1]}`;
  } else {
    joined = `${failedClos.slice(0, -1).join(", ")} and ${failedClos[failedClos.length - 1]}`;
  }

  return `${joined} should be repeated to pass ${ploCode}`;
}

export default function HodPloResultsScreen() {
  const { user } = useContext(AuthContext);
  const { selectedProgramId, selectedProgram } = useHodProgram();

  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [query, setQuery] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [isSearching, setIsSearching] = useState(false);

  // Student's overall PLO summary state
  const [summary, setSummary] = useState(null);
  const [loadingSummary, setLoadingSummary] = useState(false);

  // 2nd view drilldown: selected PLO (null = 1st view, non-null = 2nd view)
  const [selectedPloId, setSelectedPloId] = useState(null);

  // Load students for active program
  useEffect(() => {
    if (!selectedProgramId) {
      setStudents([]);
      setSelectedStudent(null);
      setSummary(null);
      setSelectedPloId(null);
      setLoadingStudents(false);
      return;
    }

    let cancelled = false;
    setLoadingStudents(true);
    setSelectedStudent(null);
    setSummary(null);
    setSelectedPloId(null);
    setQuery("");

    getStudentsByProgram(selectedProgramId)
      .then((items) => {
        if (!cancelled) {
          setStudents(items || []);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          showAlert("Students", error.message || "Failed to load students for this program.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingStudents(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedProgramId]);

  // Load PLO summary when a student is selected
  useEffect(() => {
    if (!selectedProgramId || !selectedStudent?.studentId) {
      setSummary(null);
      setSelectedPloId(null);
      return;
    }

    let cancelled = false;
    setLoadingSummary(true);
    setSelectedPloId(null);

    getStudentProgramPloSummary(selectedProgramId, selectedStudent.studentId)
      .then((res) => {
        if (!cancelled) {
          setSummary(res);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          showAlert("PLO Summary", error.message || "Could not calculate PLO summary for this student.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSummary(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedProgramId, selectedStudent]);

  // Filter students by Name or ARID Number
  const filteredStudents = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return students;
    return students.filter((s) => {
      const name = (s.fullName || s.name || "").toLowerCase();
      const arid = (s.aridNo || s.aridNumber || "").toLowerCase();
      const sec = (s.sectionName || "").toLowerCase();
      return name.includes(q) || arid.includes(q) || sec.includes(q);
    });
  }, [students, query]);

  const onSelectStudent = (student) => {
    setSelectedStudent(student);
    setIsSearching(false);
    setSelectedPloId(null);
  };

  const plosList = summary?.plos || summary?.Plos || [];
  const selectedPlo = useMemo(() => {
    if (!selectedPloId) return null;
    return plosList.find((p) => String(p.ploId || p.PloId) === String(selectedPloId));
  }, [plosList, selectedPloId]);

  // Calculate summary badges
  const stats = useMemo(() => {
    let passed = 0;
    let failed = 0;
    let pending = 0;
    plosList.forEach((p) => {
      const max = Number(p.maximum ?? p.Maximum) || 0;
      if (max <= 0) {
        pending += 1;
      } else if (p.failed ?? p.Failed) {
        failed += 1;
      } else {
        passed += 1;
      }
    });
    return { passed, failed, pending, total: plosList.length };
  }, [plosList]);

  return (
    <div className="min-h-full bg-page pb-16">
      <HodMintHeader
        title="PLO Results"
        subtitle={
          selectedProgram
            ? `Student PLO achievement for ${selectedProgram.programCode || selectedProgram.programName}. Search by student name or ARID number.`
            : "Select a program from the top bar to view PLO results."
        }
      />

      <div className="w-full max-w-6xl mx-auto space-y-6 px-4 pt-4 sm:px-6 lg:px-8">
        {/* STUDENT SEARCH SECTION */}
        <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-[#1b2c2e] dark:bg-[#0c181a]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-2">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">
                Find Student
              </h2>
              <p className="text-xs text-gray-400">
                Search by student's full name or ARID number (e.g. Ammar, 23-ARID-4502)
              </p>
            </div>
            {selectedStudent && !isSearching && (
              <button
                type="button"
                onClick={() => {
                  setIsSearching(true);
                  setQuery("");
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
              >
                <span>🔍 Search Another Student</span>
              </button>
            )}
          </div>

          {/* Search Input */}
          {(!selectedStudent || isSearching) && (
            <div>
              <div className="relative">
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Type student name or ARID number..."
                  autoFocus={isSearching}
                  className="w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 pl-10 text-sm font-medium text-gray-900 outline-none ring-emerald-600/20 placeholder:text-gray-400 focus:border-emerald-500 focus:bg-white focus:ring-2 dark:border-[#1b2c2e] dark:bg-[#071113] dark:text-white"
                />
                <span className="pointer-events-none absolute left-3.5 top-3.5 text-gray-400">
                  🔍
                </span>
                {isSearching && selectedStudent && (
                  <button
                    type="button"
                    onClick={() => setIsSearching(false)}
                    className="absolute right-3 top-2.5 rounded-md px-2 py-1 text-xs font-semibold text-gray-500 hover:bg-gray-200 dark:hover:bg-[#122225]"
                  >
                    Cancel
                  </button>
                )}
              </div>

              {/* Student Results List */}
              <div className="mt-3 max-h-[19rem] space-y-1.5 overflow-y-auto pr-1">
                {loadingStudents ? (
                  <div className="flex min-h-24 items-center justify-center">
                    <div className="h-7 w-7 animate-spin rounded-full border-3 border-gray-200 border-t-emerald-600" />
                  </div>
                ) : filteredStudents.length === 0 ? (
                  <p className="rounded-xl bg-gray-50 px-3 py-6 text-center text-sm font-medium text-gray-500 dark:bg-[#122225]">
                    No students match "{query}".
                  </p>
                ) : (
                  filteredStudents.slice(0, 50).map((st) => {
                    const id = st.studentId;
                    const active = selectedStudent?.studentId === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onSelectStudent(st)}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                          active
                            ? "border-emerald-500 bg-emerald-50/80 dark:border-emerald-600 dark:bg-emerald-950/40"
                            : "border-gray-100 bg-white hover:border-emerald-200 hover:bg-emerald-50/30 dark:border-[#1b2c2e] dark:bg-[#071113] dark:hover:border-emerald-800"
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200">
                            {(st.fullName || "S").charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0 truncate">
                            <p className="truncate text-sm font-bold text-gray-900 dark:text-white">
                              {st.fullName}
                            </p>
                            <p className="font-mono text-xs text-gray-500 dark:text-gray-400">
                              {st.aridNo} {st.sectionName ? `· ${st.sectionName}` : ""}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                          Select →
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
              {!loadingStudents && (
                <p className="mt-2 text-xs font-medium text-gray-400">
                  Showing {Math.min(filteredStudents.length, 50)} of {filteredStudents.length} students
                </p>
              )}
            </div>
          )}

          {/* ACTIVE STUDENT BANNER (when selected and not searching) */}
          {selectedStudent && !isSearching && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/20">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-base font-black text-white shadow-sm">
                  {(selectedStudent.fullName || "S").charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-extrabold text-gray-900 dark:text-white truncate">
                      {selectedStudent.fullName}
                    </h3>
                    <span className="rounded-md bg-emerald-100 px-2 py-0.5 font-mono text-xs font-bold text-emerald-900 dark:bg-emerald-900 dark:text-emerald-200">
                      {selectedStudent.aridNo}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                    Section: {selectedStudent.sectionName || summary?.sectionName || "—"}
                    {selectedProgram ? ` · Program: ${selectedProgram.programCode || selectedProgram.programName}` : ""}
                  </p>
                </div>
              </div>

              {/* Badges / Stats */}
              {!loadingSummary && summary && (
                <div className="flex items-center gap-2 flex-wrap text-xs font-bold">
                  <span className="rounded-lg bg-white px-2.5 py-1 text-gray-700 shadow-xs dark:bg-[#102023] dark:text-gray-200">
                    {stats.total} PLOs
                  </span>
                  <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                    {stats.passed} Passed
                  </span>
                  {stats.failed > 0 && (
                    <span className="rounded-lg bg-red-100 px-2.5 py-1 text-red-800 dark:bg-red-950 dark:text-red-300">
                      {stats.failed} Failed
                    </span>
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        {/* LOADING INDICATOR */}
        {loadingSummary && (
          <div className="flex min-h-[30vh] flex-col items-center justify-center gap-3">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-emerald-600" />
            <p className="text-sm font-semibold text-gray-500 dark:text-gray-400">
              Calculating student PLO scores across all courses...
            </p>
          </div>
        )}

        {/* MAIN VIEWS (WHEN SUMMARY LOADED) */}
        {!loadingSummary && selectedStudent && summary && (
          <>
            {/* VIEW 1: ROW-WISE PLO OVERVIEW (When no PLO is selected) */}
            {!selectedPloId && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-extrabold text-gray-900 dark:text-white">
                      Program Learning Outcomes (PLOs)
                    </h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      Combined total score across all mapped courses for {selectedStudent.fullName}. Click any PLO to view course details.
                    </p>
                  </div>
                </div>

                {plosList.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-8 text-center text-sm font-medium text-gray-500 dark:border-[#1b2c2e] dark:bg-[#0c181a]">
                    No PLOs found for this program.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {plosList.map((plo) => {
                      const id = plo.ploId ?? plo.PloId;
                      const code = plo.ploCode ?? plo.PloCode;
                      const desc = plo.ploDescription ?? plo.PloDescription;
                      const obtained = Number(plo.obtained ?? plo.Obtained) || 0;
                      const maximum = Number(plo.maximum ?? plo.Maximum) || 0;
                      const pct = plo.percentage ?? plo.Percentage;
                      const failed = Boolean(plo.failed ?? plo.Failed);
                      const courseCount = Number(plo.courseCount ?? plo.CourseCount ?? plo.courses?.length ?? plo.Courses?.length ?? 0);
                      const hasMarks = maximum > 0;

                      return (
                        <div
                          key={id}
                          onClick={() => setSelectedPloId(id)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              setSelectedPloId(id);
                            }
                          }}
                          className={`group cursor-pointer rounded-2xl border bg-white p-4 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md dark:bg-[#0c181a] ${
                            failed
                              ? "border-red-200 hover:border-red-400 dark:border-red-900/40"
                              : "border-gray-200 hover:border-emerald-400 dark:border-[#1b2c2e] dark:hover:border-emerald-600"
                          }`}
                        >
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            {/* Left: PLO Code & Description */}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2.5 flex-wrap">
                                <span
                                  className={`rounded-lg px-2.5 py-1 text-xs font-black tracking-wide ${
                                    failed
                                      ? "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300"
                                      : "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                  }`}
                                >
                                  {code}
                                </span>
                                <h4 className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition">
                                  {desc || code}
                                </h4>
                              </div>
                              <p className="mt-1 text-xs font-medium text-gray-500 dark:text-gray-400">
                                {courseCount === 0
                                  ? "No courses mapped"
                                  : courseCount === 1
                                  ? "1 mapped course"
                                  : `${courseCount} mapped courses`}
                              </p>
                            </div>

                            {/* Center/Right: Combined Score (e.g. 40/63) & Percentage */}
                            <div className="flex items-center gap-6 shrink-0">
                              <div className="text-right">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                                  Combined Score
                                </p>
                                <p className="font-mono text-lg font-black text-gray-900 dark:text-white">
                                  {formatMarks(obtained, maximum)}
                                </p>
                              </div>

                              <div className="text-right min-w-[5rem]">
                                <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                                  Attainment
                                </p>
                                <span
                                  className={`inline-block font-mono text-sm font-black ${
                                    hasMarks
                                      ? failed
                                        ? "text-red-600 dark:text-red-400"
                                        : "text-emerald-600 dark:text-emerald-400"
                                      : "text-gray-400"
                                  }`}
                                >
                                  {formatPct(pct)}
                                </span>
                              </div>

                              {/* Status Badge */}
                              <div className="shrink-0">
                                {hasMarks ? (
                                  failed ? (
                                    <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-extrabold text-red-800 dark:bg-red-950 dark:text-red-300">
                                      Fail
                                    </span>
                                  ) : (
                                    <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                      Pass
                                    </span>
                                  )
                                ) : (
                                  <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-500 dark:bg-[#122225]">
                                    No marks
                                  </span>
                                )}
                              </div>

                              {/* Arrow Chevron */}
                              <div className="hidden sm:flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-600 group-hover:bg-emerald-600 group-hover:text-white transition dark:bg-[#122225] dark:text-gray-300">
                                →
                              </div>
                            </div>
                          </div>

                          {/* Mini Progress Bar */}
                          {hasMarks && (
                            <div className="mt-3.5 h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-[#142326]">
                              <div
                                className={`h-full transition-all duration-300 ${
                                  failed ? "bg-red-500" : "bg-emerald-500"
                                }`}
                                style={{ width: `${Math.min(100, Math.max(0, Number(pct) || 0))}%` }}
                              />
                            </div>
                          )}

                          {/* Failure Advisory Alert */}
                          {failed && getPloFailedClosAlert(plo) && (
                            <div className="mt-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-2 text-xs font-bold text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
                              <span className="text-sm shrink-0">⚠️</span>
                              <span>{getPloFailedClosAlert(plo)}</span>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* VIEW 2: DRILLDOWN INTO SELECTED PLO */}
            {selectedPloId && selectedPlo && (
              <div className="space-y-4">
                {/* Back button and Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-[#1b2c2e] dark:bg-[#0c181a]">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedPloId(null)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-bold text-gray-700 hover:bg-gray-100 dark:border-[#1b2c2e] dark:bg-[#102023] dark:text-gray-200 dark:hover:bg-[#152a2d] transition"
                    >
                      <span>← Back to all PLOs</span>
                    </button>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-black text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          {selectedPlo.ploCode || selectedPlo.PloCode}
                        </span>
                        <h3 className="text-base font-extrabold text-gray-900 dark:text-white">
                          {selectedPlo.ploDescription || selectedPlo.PloDescription || selectedPlo.ploCode}
                        </h3>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                        Course breakdown and individual scores for {selectedStudent.fullName}
                      </p>
                    </div>
                  </div>

                  {/* Combined Score Badge for this PLO */}
                  <div className="flex items-center gap-3 rounded-xl bg-emerald-50 px-3.5 py-2 dark:bg-emerald-950/40">
                    <div className="text-right">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                        Combined Total
                      </p>
                      <p className="font-mono text-base font-black text-emerald-900 dark:text-white">
                        {formatMarks(selectedPlo.obtained ?? selectedPlo.Obtained, selectedPlo.maximum ?? selectedPlo.Maximum)}
                      </p>
                    </div>
                    <div className="h-7 w-px bg-emerald-200 dark:bg-emerald-800" />
                    <div className="text-right">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                        Score
                      </p>
                      <p className="font-mono text-base font-black text-emerald-900 dark:text-white">
                        {formatPct(selectedPlo.percentage ?? selectedPlo.Percentage)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Failure Advisory Alert in Drilldown */}
                {Boolean(selectedPlo.failed ?? selectedPlo.Failed) && getPloFailedClosAlert(selectedPlo) && (
                  <div className="rounded-2xl border border-red-300 bg-red-50/95 p-4 text-red-900 shadow-xs dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
                    <div className="flex items-center gap-2 text-sm font-black">
                      <span className="text-base shrink-0">⚠️</span>
                      <span>Action Required: {getPloFailedClosAlert(selectedPlo)}</span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-red-700 dark:text-red-300">
                      The student scored below 50% on these learning outcomes. Repeating or improving these CLOs will bring the overall {selectedPlo.ploCode || selectedPlo.PloCode} attainment above the passing threshold.
                    </p>
                  </div>
                )}

                {/* PLO Switcher Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {plosList.map((p) => {
                    const id = p.ploId ?? p.PloId;
                    const code = p.ploCode ?? p.PloCode;
                    const active = String(id) === String(selectedPloId);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSelectedPloId(id)}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition whitespace-nowrap ${
                          active
                            ? "bg-emerald-600 text-white shadow-xs"
                            : "bg-white text-gray-600 hover:bg-gray-100 border border-gray-200 dark:bg-[#0c181a] dark:text-gray-300 dark:border-[#1b2c2e]"
                        }`}
                      >
                        {code}
                      </button>
                    );
                  })}
                </div>

                {/* 2nd View Course List */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                    Mapped Courses ({((selectedPlo.courses ?? selectedPlo.Courses) || []).length})
                  </h4>

                  {((selectedPlo.courses ?? selectedPlo.Courses) || []).length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-8 text-center text-sm font-medium text-gray-500 dark:border-[#1b2c2e] dark:bg-[#0c181a]">
                      No courses are currently mapped to {selectedPlo.ploCode || selectedPlo.PloCode} for this student.
                    </div>
                  ) : (
                    ((selectedPlo.courses ?? selectedPlo.Courses) || []).map((course, idx) => {
                      const cTitle = course.courseTitle || course.CourseTitle || "Course";
                      const cCode = course.courseCode || course.CourseCode || "";
                      const cSec = course.sectionName || course.SectionName || "";
                      const cTeacher = course.teacherName || course.TeacherName || "";
                      const obtained = Number(course.obtained ?? course.Obtained) || 0;
                      const maximum = Number(course.maximum ?? course.Maximum) || 0;
                      const pct = course.percentage ?? course.Percentage;
                      const failed = Boolean(course.failed ?? course.Failed);
                      const clos = course.clos ?? course.Clos ?? [];
                      const hasMarks = maximum > 0;

                      return (
                        <div
                          key={course.offeredCourseId || course.OfferedCourseId || idx}
                          className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs dark:border-[#1b2c2e] dark:bg-[#0c181a]"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                {cCode && (
                                  <span className="rounded-md bg-gray-100 px-2 py-0.5 font-mono text-xs font-bold text-gray-700 dark:bg-[#122225] dark:text-gray-300">
                                    {cCode}
                                  </span>
                                )}
                                <h5 className="text-sm font-black text-gray-900 dark:text-white">
                                  {cTitle}
                                </h5>
                              </div>
                              <p className="mt-0.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                                {[cSec, cTeacher].filter(Boolean).join(" · ") || "—"}
                              </p>
                            </div>

                            {/* Course Score (e.g. machine learning 20/23) */}
                            <div className="flex items-center gap-4 shrink-0">
                              <div className="text-right">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                  Score
                                </p>
                                <p className="font-mono text-base font-black text-gray-900 dark:text-white">
                                  {formatMarks(obtained, maximum)}
                                </p>
                              </div>

                              <div className="text-right min-w-[4rem]">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                                  Percent
                                </p>
                                <span
                                  className={`font-mono text-sm font-black ${
                                    hasMarks
                                      ? failed
                                        ? "text-red-600 dark:text-red-400"
                                        : "text-emerald-600 dark:text-emerald-400"
                                      : "text-gray-400"
                                  }`}
                                >
                                  {formatPct(pct)}
                                </span>
                              </div>

                              <div className="shrink-0">
                                {hasMarks ? (
                                  failed ? (
                                    <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-extrabold text-red-800 dark:bg-red-950 dark:text-red-300">
                                      Fail
                                    </span>
                                  ) : (
                                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-extrabold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                                      Pass
                                    </span>
                                  )
                                ) : (
                                  <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-500 dark:bg-[#122225]">
                                    No marks
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Mini Progress Bar */}
                          {hasMarks && (
                            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-[#142326]">
                              <div
                                className={`h-full transition-all duration-300 ${
                                  failed ? "bg-red-500" : "bg-emerald-500"
                                }`}
                                style={{ width: `${Math.min(100, Math.max(0, Number(pct) || 0))}%` }}
                              />
                            </div>
                          )}

                          {/* Mapped CLOs inside this course */}
                          {clos.length > 0 && (
                            <div className="mt-3 pt-3 border-t border-gray-100 dark:border-[#142326]">
                              <p className="text-[11px] font-bold uppercase tracking-wide text-gray-400 mb-1.5">
                                Mapped CLOs
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                {clos.map((clo, cIdx) => {
                                  const cloGot = Number(clo.obtained ?? clo.Obtained) || 0;
                                  const cloMax = Number(clo.maximum ?? clo.Maximum) || 0;
                                  const cloPct = clo.percentage ?? clo.Percentage;
                                  const cloFailed = Boolean(clo.failed ?? clo.Failed) || (cloMax > 0 && cloGot / cloMax < 0.5);

                                  return (
                                    <div
                                      key={clo.cloId || clo.CloId || cIdx}
                                      className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs transition ${
                                        cloFailed
                                          ? "border border-red-300 bg-red-50 text-red-900 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200"
                                          : "bg-gray-50 text-gray-700 dark:bg-[#102023] dark:text-gray-300"
                                      }`}
                                    >
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        <span className="font-bold">
                                          {clo.cloCode || clo.CloCode || `CLO-${cIdx + 1}`}
                                        </span>
                                        {cloFailed && (
                                          <span className="rounded bg-red-200 px-1 py-0.5 text-[10px] font-bold text-red-800 dark:bg-red-900 dark:text-red-200">
                                            &lt; 50%
                                          </span>
                                        )}
                                      </div>
                                      <span className="font-mono font-bold">
                                        {formatMarks(cloGot, cloMax)}
                                      </span>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {/* Empty state when no student selected */}
        {!selectedStudent && !loadingStudents && (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center dark:border-[#1b2c2e] dark:bg-[#0c181a]">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-2xl dark:bg-emerald-950/40">
              🎓
            </div>
            <h3 className="mt-3 text-base font-extrabold text-gray-900 dark:text-white">
              No Student Selected
            </h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400 max-w-md mx-auto">
              Search and select a student above by name or ARID number to view their PLO attainment and drill-down into course scores.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
