import React, { useMemo, useState } from "react";
import MatrixTools from "./MatrixTools.jsx";

/*
 * Student PLO matrix (shared by HOD PLO Results and the student portal).
 * 1) Student PLO attainment: one row per PLO mapped to the student's courses.
 * 2) PLO course detail: the student's courses × PLOs, the CLO breakdown of the selected PLO
 *    and "CLOs to improve" for every PLO below the pass threshold.
 * All numbers come from the API (/plo-matrix):
 *   CLO % = Σ(assessment-type attainment × type share)
 *   course PLO % = Σ(CLO % × CLO→PLO mapping %)
 *   overall PLO % = average of the course PLO % values that have results.
 */

/** Reads a percentage number (null when empty). */
function pct(value) {
  if (value == null || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Formats a percentage like "75%" or "72.5%" (dash when empty). */
function formatPct(value) {
  const n = pct(value);
  if (n == null) return "–";
  return `${Number.isInteger(n) ? n : n.toFixed(1)}%`;
}

/** Formats a number with at most one decimal (dash when empty). */
function formatNum(value) {
  const n = pct(value);
  if (n == null) return "–";
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

/** Sort key from the number in a PLO code. */
function ploSortKey(code = "") {
  const m = String(code).match(/(\d+)/);
  return m ? Number(m[1]) : Number.MAX_SAFE_INTEGER;
}

/** Cell background: red below the pass threshold, light green when selected. */
function cellTone(value, threshold, { selected = false } = {}) {
  const n = pct(value);
  if (n == null) return selected ? "bg-emerald-50/40 dark:bg-emerald-950/10" : "";
  if (n < threshold) return "bg-red-50 dark:bg-red-950/40";
  return selected ? "bg-emerald-50/60 dark:bg-emerald-950/20" : "";
}

/** Text colour: red below the threshold, green otherwise. */
function valueTone(value, threshold) {
  const n = pct(value);
  if (n == null) return "text-gray-400 dark:text-gray-500";
  return n < threshold ? "text-red-600 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400";
}

/** Counts for summary badges. */
export function summarizePloMatrix(matrix) {
  const plos = (matrix?.plos ?? []).filter((p) => Number(p.mappedCourseCount) > 0);
  return {
    assessed: plos.length,
    passed: plos.filter((p) => pct(p.percent) != null && !p.failed).length,
    failed: plos.filter((p) => p.failed).length,
    threshold: Number(matrix?.failThresholdPercent ?? 50) || 50,
  };
}

/** onCourseClick(course): optional; when given, course names link to that course (student portal). */
export default function PloMatrixView({ matrix, studentName = "", aridNo = "", onCourseClick = null }) {
  const [selectedPloId, setSelectedPloId] = useState(null);

  const threshold = Number(matrix?.failThresholdPercent ?? 50) || 50;
  // All PLOs sorted by number.
  const allPlos = useMemo(
    () => [...(matrix?.plos ?? [])].sort((a, b) => ploSortKey(a.ploCode) - ploSortKey(b.ploCode)),
    [matrix]
  );
  // PLOs this student is assessed on (mapped to at least one of their courses).
  const studentPlos = useMemo(() => allPlos.filter((p) => Number(p.mappedCourseCount) > 0), [allPlos]);
  // PLOs not mapped to any course yet.
  const unmappedPlos = useMemo(() => allPlos.filter((p) => !(Number(p.mappedCourseCount) > 0)), [allPlos]);
  const courses = matrix?.courses ?? [];

  const selectedPlo = studentPlos.find((p) => String(p.ploId) === String(selectedPloId)) || null;
  const failedPlos = studentPlos.filter((p) => p.failed);

  // The cell of a course for one PLO.
  const cellFor = (course, ploId) => (course.cells ?? []).find((c) => String(c.ploId) === String(ploId));

  // CLO breakdown of the selected PLO across the student's courses
  const cloBreakdown = useMemo(() => {
    if (!selectedPlo) return [];
    const rows = [];
    for (const course of courses) {
      const cell = cellFor(course, selectedPlo.ploId);
      if (!cell?.mapped) continue;
      for (const clo of cell.clos ?? []) {
        const attainment = pct(clo.attainmentPercent);
        const weight = pct(clo.mappingPercent) ?? 0;
        rows.push({
          key: `${course.offeredCourseId}-${clo.cloId}`,
          courseCode: course.courseCode,
          courseTitle: course.courseTitle,
          cloCode: clo.cloCode || clo.label,
          cloDescription: clo.cloDescription,
          attainment,
          weight,
          contribution: attainment == null ? null : (attainment * weight) / 100,
          coursePercent: cell.percent,
        });
      }
    }
    return rows;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPlo, courses]);

  const studentLabel = `${studentName}${aridNo ? ` · ${aridNo}` : ""}`;

  // Suggestions panels: selected PLO first, then the other failed PLOs.
  const suggestionPlos = selectedPlo
    ? [selectedPlo, ...failedPlos.filter((p) => p.ploId !== selectedPlo.ploId)].filter((p) => p.failed)
    : failedPlos;

  return (
    <>
    {/* VIEW 1: STUDENT PLO ATTAINMENT MATRIX */}
    {!selectedPlo && (
      <section className="space-y-3">
        <div>
          <h3 className="text-base font-extrabold text-gray-900 dark:text-white">Student PLO attainment</h3>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Click a PLO row to see its course contributions and improvement suggestions. Values below {threshold}% are shown in red.
          </p>
        </div>

        {studentPlos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-white p-8 text-center text-sm font-medium text-gray-500 dark:border-[#1b2c2e] dark:bg-[#0c181a]">
            None of {studentName}&apos;s courses have an approved CLO-PLO mapping yet.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-[#1b2c2e] dark:bg-[#0c181a]">
            <table className="w-full min-w-[40rem] border-collapse text-sm">
              <MatrixTools id="student-plo" />
              <thead>
                <tr className="bg-emerald-50/70 text-left dark:bg-emerald-950/20">
                  <th className="w-[46%] border-b border-r border-gray-200 px-4 py-3 text-xs font-black uppercase tracking-wide text-gray-600 dark:border-[#1b2c2e] dark:text-gray-300">
                    PLO
                  </th>
                  <th className="border-b border-r border-gray-200 px-4 py-3 text-center text-xs font-black uppercase tracking-wide text-gray-600 dark:border-[#1b2c2e] dark:text-gray-300">
                    Courses
                  </th>
                  <th className="border-b border-gray-200 px-4 py-3 text-center dark:border-[#1b2c2e]">
                    <p className="text-sm font-black text-emerald-800 dark:text-emerald-300">{studentName}</p>
                    <p className="font-mono text-[11px] font-semibold text-gray-500 dark:text-gray-400">{aridNo}</p>
                  </th>
                  {/* MATRIX student-plo: new heading goes above this line */}
                </tr>
              </thead>
              <tbody>
                {studentPlos.map((plo) => (
                  <tr
                    key={plo.ploId}
                    onClick={() => setSelectedPloId(plo.ploId)}
                    className="group cursor-pointer transition hover:bg-gray-50 dark:hover:bg-[#102023]"
                  >
                    <td className="border-b border-r border-gray-100 px-4 py-3.5 align-top dark:border-[#1b2c2e]">
                      <p className="text-sm font-black text-gray-900 dark:text-white">{plo.ploCode}</p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-gray-500 dark:text-gray-400">{plo.ploDescription}</p>
                      <p className="mt-1 text-xs font-bold text-emerald-700 group-hover:underline dark:text-emerald-400">View detail ›</p>
                    </td>
                    <td className="border-b border-r border-gray-100 px-4 py-3.5 text-center text-xs font-semibold text-gray-500 dark:border-[#1b2c2e] dark:text-gray-400">
                      {plo.resultCourseCount} of {plo.mappedCourseCount} with results
                    </td>
                    <td
                      className={`border-b border-gray-100 px-4 py-3.5 text-center dark:border-[#1b2c2e] ${cellTone(plo.percent, plo.passTargetPercent ?? threshold)}`}
                    >
                      <span className={`text-lg font-black ${valueTone(plo.percent, plo.passTargetPercent ?? threshold)}`}>{formatPct(plo.percent)}</span>
                      {pct(plo.percent) == null && <p className="text-[11px] font-semibold text-gray-400">No marks yet</p>}
                    </td>
                    {/* MATRIX student-plo: new cell goes above this line */}
                  </tr>
                ))}
                {/* MATRIX student-plo: new row goes above this line */}
              </tbody>
            </table>
          </div>
        )}

        {unmappedPlos.length > 0 && (
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Not assessed in this student&apos;s courses yet: {unmappedPlos.map((p) => p.ploCode).join(", ")}.
          </p>
        )}
      </section>
    )}

    {/* VIEW 2: PLO COURSE DETAIL MATRIX */}
    {selectedPlo && (
      <section className="space-y-5">
        <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-[#1b2c2e] dark:bg-[#0c181a]">
          <button
            type="button"
            onClick={() => setSelectedPloId(null)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
          >
            ← Back
          </button>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-extrabold text-gray-900 dark:text-white">{selectedPlo.ploCode} course detail</h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">{studentLabel}</p>
          </div>
          <div className={`rounded-xl px-4 py-2 text-right ${cellTone(selectedPlo.percent, selectedPlo.passTargetPercent ?? threshold) || "bg-emerald-50 dark:bg-emerald-950/30"}`}>
            <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">{selectedPlo.ploCode} attainment</p>
            <p className={`text-lg font-black ${valueTone(selectedPlo.percent, selectedPlo.passTargetPercent ?? threshold)}`}>{formatPct(selectedPlo.percent)}</p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-[#1b2c2e] dark:bg-[#0c181a]">
          <table className="w-full border-collapse text-sm" style={{ minWidth: `${16 + studentPlos.length * 7}rem` }}>
            <MatrixTools id="course-plo" />
            <thead>
              <tr className="bg-emerald-50/70 dark:bg-emerald-950/20">
                <th className="sticky left-0 z-10 border-b border-r border-gray-200 bg-emerald-50 px-4 py-3 text-left text-xs font-black uppercase tracking-wide text-gray-600 dark:border-[#1b2c2e] dark:bg-[#0d1d1c] dark:text-gray-300">
                  Course
                </th>
                {studentPlos.map((plo) => {
                  const active = plo.ploId === selectedPlo.ploId;
                  return (
                    <th
                      key={plo.ploId}
                      onClick={() => setSelectedPloId(plo.ploId)}
                      title={plo.ploDescription}
                      className={`cursor-pointer border-b border-r border-gray-200 px-3 py-3 text-center text-xs font-black last:border-r-0 dark:border-[#1b2c2e] ${
                        active
                          ? "bg-emerald-600 text-white"
                          : "text-emerald-800 hover:bg-emerald-100/70 hover:underline dark:text-emerald-300 dark:hover:bg-emerald-950/40"
                      }`}
                    >
                      {plo.ploCode}
                    </th>
                  );
                })}
                {/* MATRIX course-plo: new heading goes above this line */}
              </tr>
            </thead>
            <tbody>
              {courses.map((course) => (
                <tr key={course.offeredCourseId}>
                  <td className="sticky left-0 z-10 border-b border-r border-gray-100 bg-white px-4 py-3 dark:border-[#1b2c2e] dark:bg-[#0c181a]">
                    {onCourseClick ? (
                      <button
                        type="button"
                        onClick={() => onCourseClick(course)}
                        title="Open this course's PLO attainment"
                        className="text-left text-sm font-black text-emerald-800 hover:underline dark:text-emerald-300"
                      >
                        {course.courseCode || course.courseTitle} ›
                      </button>
                    ) : (
                      <p className="text-sm font-black text-gray-900 dark:text-white">{course.courseCode || course.courseTitle}</p>
                    )}
                    <p className="truncate text-[11px] font-semibold text-gray-500 dark:text-gray-400">
                      {course.courseTitle} · {course.sectionName}
                    </p>
                  </td>
                  {studentPlos.map((plo) => {
                    const cell = cellFor(course, plo.ploId);
                    const active = plo.ploId === selectedPlo.ploId;
                    return (
                      <td
                        key={plo.ploId}
                        title={cell?.mapped ? (pct(cell.percent) == null ? "Mapped — no marks yet" : undefined) : "Not mapped to this PLO"}
                        className={`border-b border-r border-gray-100 px-3 py-3 text-center last:border-r-0 dark:border-[#1b2c2e] ${cellTone(
                          cell?.mapped ? cell.percent : null,
                          plo.passTargetPercent ?? threshold,
                          { selected: active }
                        )}`}
                      >
                        <span className={`text-base font-black ${valueTone(cell?.mapped ? cell.percent : null, plo.passTargetPercent ?? threshold)}`}>
                          {cell?.mapped ? formatNum(cell.percent) : "–"}
                        </span>
                      </td>
                    );
                  })}
                  {/* MATRIX course-plo: new cell goes above this line */}
                </tr>
              ))}
              {/* MATRIX course-plo: new row goes above this line */}
              <tr className="bg-gray-50 dark:bg-[#0a1517]">
                <td className="sticky left-0 z-10 border-r border-gray-200 bg-gray-50 px-4 py-3 dark:border-[#1b2c2e] dark:bg-[#0a1517]">
                  <p className="text-xs font-black uppercase tracking-wide text-gray-700 dark:text-gray-200">Overall PLO</p>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">Average of courses with results</p>
                </td>
                {studentPlos.map((plo) => (
                  <td
                    key={plo.ploId}
                    className={`border-r border-gray-200 px-3 py-3 text-center last:border-r-0 dark:border-[#1b2c2e] ${cellTone(plo.percent, plo.passTargetPercent ?? threshold)}`}
                  >
                    <span className={`text-base font-black ${valueTone(plo.percent, plo.passTargetPercent ?? threshold)}`}>{formatPct(plo.percent)}</span>
                  </td>
                ))}
                {/* MATRIX course-plo: new total cell goes above this line */}
              </tr>
            </tbody>
          </table>
        </div>
        <p className="-mt-3 text-xs text-gray-500 dark:text-gray-400">
          Each cell is the course&apos;s attainment for that PLO (Σ CLO attainment × CLO→PLO mapping %). “–” means the course is not mapped to that PLO or has no marks yet.
        </p>

        <div className="grid gap-5 lg:grid-cols-2">
          {/* CLO breakdown of the selected PLO */}
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-[#1b2c2e] dark:bg-[#0c181a]">
            <div className="border-b border-gray-100 px-4 py-3 dark:border-[#1b2c2e]">
              <h4 className="text-sm font-extrabold text-gray-900 dark:text-white">CLO breakdown for {selectedPlo.ploCode}</h4>
              <p className="text-xs text-gray-500 dark:text-gray-400">Contribution = CLO attainment × mapping % ÷ 100. A course&apos;s contributions add up to its {selectedPlo.ploCode} value.</p>
            </div>
            {cloBreakdown.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-gray-500">No CLOs mapped to {selectedPlo.ploCode} in these courses.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[30rem] text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-[11px] font-black uppercase tracking-wide text-gray-500 dark:bg-[#0a1517] dark:text-gray-400">
                      <th className="px-4 py-2 text-left">Course</th>
                      <th className="px-3 py-2 text-left">CLO</th>
                      <th className="px-3 py-2 text-right">Attainment</th>
                      <th className="px-3 py-2 text-right">Maps to PLO</th>
                      <th className="px-4 py-2 text-right">Contribution</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cloBreakdown.map((row) => (
                      <tr key={row.key} className="border-t border-gray-100 dark:border-[#1b2c2e]">
                        <td className="whitespace-nowrap px-4 py-2 font-bold text-gray-800 dark:text-gray-200">{row.courseCode}</td>
                        <td className="px-3 py-2" title={row.cloDescription}>
                          <span className="font-bold text-gray-800 dark:text-gray-200">{row.cloCode}</span>
                        </td>
                        <td className={`px-3 py-2 text-right font-mono font-bold ${valueTone(row.attainment, threshold)}`}>
                          {formatPct(row.attainment)}
                        </td>
                        <td className="px-3 py-2 text-right font-mono text-gray-600 dark:text-gray-300">{formatPct(row.weight)}</td>
                        <td className="px-4 py-2 text-right font-mono font-bold text-gray-900 dark:text-white">{formatNum(row.contribution)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* CLOs to improve */}
          <div className="space-y-4">
            {suggestionPlos.length === 0 ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-sm font-semibold text-emerald-800 dark:border-emerald-900/40 dark:bg-emerald-950/30 dark:text-emerald-300">
                {pct(selectedPlo.percent) == null
                  ? `${selectedPlo.ploCode} has no marks yet for this student.`
                  : `${studentName} has passed ${selectedPlo.ploCode} (${formatPct(selectedPlo.percent)}). No improvement needed.`}
              </div>
            ) : (
              suggestionPlos.map((plo) => (
                <div
                  key={plo.ploId}
                  className="rounded-2xl border border-amber-200 bg-amber-50/80 p-4 dark:border-amber-900/50 dark:bg-amber-950/25"
                >
                  <h4 className="text-sm font-extrabold text-amber-900 dark:text-amber-300">
                    CLOs to improve for {plo.ploCode}
                    <span className="ml-2 font-mono text-xs font-bold text-red-600 dark:text-red-400">now {formatPct(plo.percent)}</span>
                  </h4>
                  {(plo.suggestions ?? []).length === 0 ? (
                    <p className="mt-2 text-sm text-amber-900/80 dark:text-amber-200/80">
                      No CLO marks are recorded yet for the mapped courses, so no target can be calculated.
                    </p>
                  ) : (
                    <ul className="mt-2 space-y-2">
                      {plo.suggestions.map((text) => (
                        <li key={text} className="text-sm leading-relaxed text-amber-950 dark:text-amber-100">
                          {text}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    )}

    </>
  );
}
