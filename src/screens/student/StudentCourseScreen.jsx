import React, { useContext, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext.jsx";
import { downloadStudentPaper, getStudentCoursePlo, getStudentMarks, getStudentPapers, getStudentResult } from "../../api/studentPortalApi";
import { showAlert } from "../../utils/dialogs";
import { CloTopics, countTopics, pct as topicPct, scrollToId, useTopicsToStudy } from "./StudentTopicsToStudy.jsx";
import StudentCourseExtras from "../../components/StudentCourseExtras.jsx";

/*
 * Student course pages
 *   /student/course/:id                     → menu (Assignments, Quizzes, Mid, Final, Component Marks, Result)
 *   /student/course/:id/:section            → graded (concluded) items of that type
 *   /student/course/:id/:section/:assessId  → the student's marks in that assessment, per question
 * Only assessments the teacher has marked for this student are listed.
 */

/** Outline icon drawn from the given SVG paths. */
function Icon({ d }) {
  return (
    <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} aria-hidden="true">
      {d.map((path) => (
        <path key={path} strokeLinecap="round" strokeLinejoin="round" d={path} />
      ))}
    </svg>
  );
}

const ICONS = {
  assignments: ["M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"],
  quizzes: ["M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01", "M21 12a9 9 0 11-18 0 9 9 0 0118 0z"],
  mid: ["M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"],
  final: ["M12 14l9-5-9-5-9 5 9 5z", "M12 14l6.16-3.422A12.083 12.083 0 0112 21.5c-2.305 0-4.463-.65-6.16-1.922L12 14z"],
  components: ["M4 6h16M4 12h16M4 18h7"],
  plo: ["M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"],
  result: ["M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z"],
};

const SECTIONS = {
  assignments: { type: "Assignment", title: "Assignments", single: "Assignment" },
  quizzes: { type: "Quiz", title: "Quizzes", single: "Quiz" },
  mid: { type: "Mid", title: "Mid Exam", single: "Mid Exam" },
  final: { type: "Final", title: "Final Exam", single: "Final Exam" },
  components: { title: "Component Marks" },
  plo: { title: "PLO Attainment" },
  result: { title: "Result" },
};

/** Formats a number (dash when empty). */
function num(value) {
  if (value == null || value === "") return "–";
  const n = Number(value);
  if (!Number.isFinite(n)) return "–";
  return Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2)));
}

/** Obtained as a percentage of max (null when max is 0). */
function percentOf(obtained, max) {
  const o = Number(obtained);
  const m = Number(max);
  return m > 0 && Number.isFinite(o) ? (o / m) * 100 : null;
}

/** Display title of an assessment (e.g. "Mid Exam", "Final Lab Exam"). */
function assessmentTitle(item) {
  if (item.type === "Final" && Number(item.assessmentNo) === 2) return "Final Lab Exam";
  if (item.type === "Final") return "Final Exam";
  if (item.type === "Mid") return "Mid Exam";
  return `${item.type} ${item.assessmentNo ?? ""}`.trim();
}

/** Colours by score: red below 50%, amber below 70%, green otherwise. */
function tone(p) {
  if (p == null) return { text: "text-gray-500", bar: "bg-gray-300", chip: "bg-gray-100 text-gray-600" };
  if (p < 50) return { text: "text-red-600 dark:text-red-400", bar: "bg-red-500", chip: "bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300" };
  if (p < 70) return { text: "text-amber-600 dark:text-amber-400", bar: "bg-amber-500", chip: "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300" };
  return { text: "text-emerald-700 dark:text-emerald-400", bar: "bg-emerald-500", chip: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300" };
}

/** Progress bar coloured by the percentage. */
function ProgressBar({ percent }) {
  const t = tone(percent);
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
      <div className={`h-2 rounded-full transition-all duration-500 ${t.bar}`} style={{ width: `${Math.min(100, Math.max(0, percent ?? 0))}%` }} />
    </div>
  );
}

/** Empty-state box with a message. */
function Empty({ children }) {
  return (
    <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm font-medium text-gray-500 dark:border-[#1b2c2e] dark:bg-[#0c181a]">
      {children}
    </div>
  );
}

/** Loading spinner. */
function Spinner() {
  return (
    <div className="flex min-h-[30vh] items-center justify-center">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-emerald-600" />
    </div>
  );
}

/* ---------- Menu ---------- */
function CourseMenu({ marks, papers, plo, onOpen }) {
  const assessments = marks?.assessments ?? [];
  const components = marks?.components ?? [];
  // Number of assessments of a type.
  const countOf = (type) => assessments.filter((a) => a.type === type).length;
  // Number of question papers of a type.
  const papersOf = (type) => (papers?.papers ?? []).filter((p) => p.type === type).length;

  const tiles = ["assignments", "quizzes", "mid", "final"].map((key) => {
    const cfg = SECTIONS[key];
    const graded = countOf(cfg.type);
    const items = assessments.filter((a) => a.type === cfg.type);
    const got = items.reduce((s, a) => s + (Number(a.obtained) || 0), 0);
    const max = items.reduce((s, a) => s + (Number(a.totalMarks) || 0), 0);
    return {
      key,
      cfg,
      line: graded > 0 ? `${graded} graded${papersOf(cfg.type) > graded ? ` of ${papersOf(cfg.type)}` : ""}` : "Not graded yet",
      percent: graded > 0 ? percentOf(got, max) : null,
      score: graded > 0 ? `${num(got)} / ${num(max)}` : null,
    };
  });
  tiles.push({
    key: "components",
    cfg: SECTIONS.components,
    line: components.length > 0 ? `${components.length} item${components.length === 1 ? "" : "s"} entered` : "Not entered yet",
  });
  const coursePlos = (plo?.plos ?? []).filter((p) => p.percent != null);
  const ploFailed = coursePlos.filter((p) => p.failed).length;
  tiles.push({
    key: "plo",
    cfg: SECTIONS.plo,
    line:
      (plo?.plos ?? []).length === 0
        ? "No PLO mapped to this course yet"
        : coursePlos.length === 0
          ? `${plo.plos.map((p) => p.ploCode).join(", ")} · no marks yet`
          : coursePlos.map((p) => `${p.ploCode} ${Math.round(Number(p.percent))}%`).join(" · ") +
            (ploFailed > 0 ? ` · ${ploFailed} below ${plo.failThresholdPercent ?? 50}%` : ""),
    percent: coursePlos.length > 0 ? coursePlos.reduce((s, p) => s + Number(p.percent), 0) / coursePlos.length : null,
    score: coursePlos.length > 0 ? `${coursePlos.length} PLO${coursePlos.length === 1 ? "" : "s"}` : null,
  });
  tiles.push({ key: "result", cfg: SECTIONS.result, line: "Grade and total marks" });

  return (
    <div className="space-y-3">
      {tiles.map((t) => (
        <button
          key={t.key}
          type="button"
          onClick={() => onOpen(t.key)}
          className="group flex w-full items-center gap-4 rounded-2xl border border-gray-200 bg-white px-4 py-4 text-left shadow-card transition hover:border-gray-900/30 hover:bg-gray-50 sm:px-5 dark:border-[#1b2c2e] dark:bg-[#0d181a] dark:hover:border-white/30 dark:hover:bg-[#122225]"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-gray-300 bg-white text-gray-900 dark:border-gray-600 dark:bg-[#0a1517] dark:text-white">
            <Icon d={ICONS[t.key]} />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold text-gray-900 dark:text-white">{t.cfg.title}</h3>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">{t.line}</p>
          </div>
          {t.score && (
            <div className="hidden w-56 shrink-0 sm:block md:w-72">
              <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
                <span className="font-mono text-gray-700 dark:text-gray-200">{t.score}</span>
                <span className={tone(t.percent).text}>{t.percent == null ? "–" : `${Math.round(t.percent)}%`}</span>
              </div>
              <ProgressBar percent={t.percent} />
            </div>
          )}
          {t.score && (
            <span className={`shrink-0 text-sm font-black sm:hidden ${tone(t.percent).text}`}>
              {t.percent == null ? "–" : `${Math.round(t.percent)}%`}
            </span>
          )}
          <span className="shrink-0 text-xl font-bold text-gray-400 transition group-hover:translate-x-0.5 group-hover:text-gray-900 dark:group-hover:text-white">›</span>
        </button>
      ))}
    </div>
  );
}

/* ---------- Graded list of one type ---------- */
function AssessmentList({ section, marks, papers, onOpen }) {
  const cfg = SECTIONS[section];
  const items = (marks?.assessments ?? []).filter((a) => a.type === cfg.type);
  const pendingCount = Math.max(0, (papers?.papers ?? []).filter((p) => p.type === cfg.type).length - items.length);

  if (items.length === 0) {
    return <Empty>No {cfg.title.toLowerCase()} have been graded for you yet.</Empty>;
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {items.map((a) => {
          const p = percentOf(a.obtained, a.totalMarks);
          const t = tone(p);
          return (
            <button
              key={a.assessmentId}
              type="button"
              onClick={() => onOpen(a.assessmentId)}
              className="group flex flex-col rounded-2xl border border-gray-200 bg-white p-5 text-left shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500/40 hover:shadow-lg dark:border-[#1b2c2e] dark:bg-[#0d181a]"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-bold text-gray-900 group-hover:text-emerald-700 dark:text-white dark:group-hover:text-emerald-400">
                  {assessmentTitle(a)}
                </h3>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${t.chip}`}>Graded</span>
              </div>
              <p className="mt-4 font-mono text-3xl font-black text-gray-900 dark:text-white">
                {num(a.obtained)}
                <span className="text-base font-bold text-gray-400"> / {num(a.totalMarks)}</span>
              </p>
              <div className="mt-3">
                <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
                  <span className="text-gray-500 dark:text-gray-400">{(a.questions ?? []).length} questions</span>
                  <span className={t.text}>{p == null ? "–" : `${Math.round(p)}%`}</span>
                </div>
                <ProgressBar percent={p} />
              </div>
              <span className="mt-4 text-xs font-bold text-emerald-700 dark:text-emerald-400">View marks →</span>
            </button>
          );
        })}
      </div>
      {pendingCount > 0 && (
        <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
          {pendingCount} more {pendingCount === 1 ? cfg.single.toLowerCase() : cfg.title.toLowerCase()} not graded yet.
        </p>
      )}
    </div>
  );
}

/* ---------- One assessment: per-question marks ---------- */
function AssessmentDetail({ assessment, paper }) {
  const [downloading, setDownloading] = useState(false);
  if (!assessment) return <Empty>This assessment has not been graded for you.</Empty>;
  const p = percentOf(assessment.obtained, assessment.totalMarks);
  const t = tone(p);

  // Downloads the question paper of this assessment.
  const download = async () => {
    setDownloading(true);
    try {
      await downloadStudentPaper(paper.fileId, paper.fileName || assessmentTitle(assessment));
    } catch (error) {
      showAlert("Download", error.message);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[20rem_1fr]">
      <div className="space-y-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 text-center shadow-card dark:border-[#1b2c2e] dark:bg-[#0d181a]">
          <p className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Your marks</p>
          <p className="mt-2 font-mono text-5xl font-black text-gray-900 dark:text-white">{num(assessment.obtained)}</p>
          <p className="mt-1 text-sm font-bold text-gray-500 dark:text-gray-400">out of {num(assessment.totalMarks)}</p>
          <div className="mt-4">
            <ProgressBar percent={p} />
            <p className={`mt-2 text-lg font-black ${t.text}`}>{p == null ? "–" : `${p.toFixed(1)}%`}</p>
          </div>
        </div>
        {paper?.visible && paper?.fileId ? (
          <button
            type="button"
            onClick={download}
            disabled={downloading}
            className="w-full rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-60 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
          >
            {downloading ? "Downloading…" : "Download question paper"}
          </button>
        ) : null}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-card dark:border-[#1b2c2e] dark:bg-[#0d181a]">
        <table className="w-full text-sm sm:min-w-[26rem]">
          <thead>
            <tr className="bg-emerald-50/70 text-left text-[11px] font-black uppercase tracking-wide text-gray-600 dark:bg-emerald-950/20 dark:text-gray-300">
              <th className="px-4 py-3">Question</th>
              <th className="px-4 py-3 text-right">Obtained</th>
              <th className="px-4 py-3 text-right">Marks</th>
              <th className="hidden w-[35%] px-4 py-3 sm:table-cell">Score</th>
            </tr>
          </thead>
          <tbody>
            {(assessment.questions ?? []).map((q) => {
              const qp = percentOf(q.obtained, q.marks);
              return (
                <tr key={q.questionNo} className="border-t border-gray-100 dark:border-[#1b2c2e]">
                  <td className="px-4 py-3 font-bold text-gray-900 dark:text-white">{q.questionNo}</td>
                  <td className={`px-4 py-3 text-right font-mono font-bold ${tone(qp).text}`}>{num(q.obtained)}</td>
                  <td className="px-4 py-3 text-right font-mono text-gray-600 dark:text-gray-300">{num(q.marks)}</td>
                  <td className="hidden px-4 py-3 sm:table-cell">
                    <ProgressBar percent={qp} />
                  </td>
                </tr>
              );
            })}
            <tr className="border-t-2 border-gray-200 bg-gray-50 dark:border-[#1b2c2e] dark:bg-[#0a1517]">
              <td className="px-4 py-3 font-black text-gray-900 dark:text-white">Total</td>
              <td className="px-4 py-3 text-right font-mono font-black text-gray-900 dark:text-white">{num(assessment.obtained)}</td>
              <td className="px-4 py-3 text-right font-mono font-bold text-gray-700 dark:text-gray-200">{num(assessment.totalMarks)}</td>
              <td className={`hidden px-4 py-3 text-sm font-black sm:table-cell ${t.text}`}>{p == null ? "–" : `${p.toFixed(1)}%`}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------- Component marks ---------- */
function ComponentMarks({ marks }) {
  const components = marks?.components ?? [];
  if (components.length === 0) return <Empty>Your teacher has not entered component marks (attendance, lab tasks, project) yet.</Empty>;
  return (
    <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {components.map((c) => {
        const p = c.unit === "%" ? Number(c.obtained) : percentOf(c.obtained, c.max);
        return (
          <div key={c.label} className="rounded-2xl border border-gray-200 bg-white p-5 shadow-card dark:border-[#1b2c2e] dark:bg-[#0d181a]">
            <p className="text-sm font-bold text-gray-700 dark:text-gray-200">{c.label}</p>
            <p className="mt-3 font-mono text-3xl font-black text-gray-900 dark:text-white">
              {c.unit === "%" ? `${num(c.obtained)}%` : num(c.obtained)}
              {c.unit !== "%" && <span className="text-base font-bold text-gray-400"> / {num(c.max)}</span>}
            </p>
            <div className="mt-3">
              <ProgressBar percent={p} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- PLO attainment in this course ---------- */
function CoursePlo({ plo, onOverall, offeredCourseId }) {
  const plos = plo?.plos ?? [];
  const threshold = Number(plo?.failThresholdPercent ?? 50) || 50;
  // Topics to study: failed PLO -> failed CLOs -> topics (only HOD-approved Topic-CLO mappings).
  const topicsState = useTopicsToStudy(offeredCourseId);
  const topicPlos = topicsState.data?.plos ?? [];
  const topicClosOf = (ploId) => topicPlos.find((x) => String(x.ploId) === String(ploId))?.clos ?? [];
  const topicCountOfClo = (ploId, cloId) =>
    topicClosOf(ploId).find((c) => String(c.cloId) === String(cloId))?.topics?.length ?? 0;
  const totalTopics = topicPlos.reduce((n, x) => n + countTopics(x.clos ?? []), 0);
  const failedCount = plos.filter((p) => p.failed).length;
  const passedCount = plos.filter((p) => !p.failed && p.percent != null).length;

  if (plos.length === 0) {
    return <Empty>This course has no approved CLO-PLO mapping yet, so it does not contribute to any PLO.</Empty>;
  }

  return (
    <div className="space-y-5">
      {/* Summary: counts + jump to topics */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-card dark:border-[#1b2c2e] dark:bg-[#0d181a]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            <span className="rounded-lg bg-gray-100 px-2.5 py-1 text-gray-700 dark:bg-[#102023] dark:text-gray-200">
              {plos.length} PLO{plos.length === 1 ? "" : "s"} in this course
            </span>
            <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              {passedCount} achieved
            </span>
            {failedCount > 0 && (
              <span className="rounded-lg bg-red-100 px-2.5 py-1 text-red-800 dark:bg-red-950 dark:text-red-300">
                {failedCount} below {threshold}%
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {failedCount > 0 && (
              <button
                type="button"
                onClick={() => scrollToId("topics-to-study")}
                className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-amber-600"
              >
                ↓ Topics to study{totalTopics > 0 ? ` (${totalTopics})` : ""}
              </button>
            )}
            <button
              type="button"
              onClick={onOverall}
              className="rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-xs font-bold text-gray-800 transition hover:bg-gray-50 dark:border-gray-600 dark:bg-[#0a1517] dark:text-gray-100"
            >
              Overall PLO results (all courses) →
            </button>
          </div>
        </div>
        <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
          Your attainment of each PLO <b>in this course only</b>. Course PLO % = Σ (CLO attainment × CLO→PLO mapping %).
          A value below {threshold}% is shown in red.
        </p>
      </div>

      {plos.map((p) => {
        const value = p.percent == null ? null : Number(p.percent);
        const t = value == null ? tone(null) : value < (p.passTargetPercent ?? threshold) ? tone(0) : tone(100);
        const clos = p.clos ?? [];
        return (
          <section
            key={p.ploId}
            id={`plo-card-${p.ploId}`}
            className={`scroll-mt-24 overflow-hidden rounded-2xl border bg-white shadow-card transition-shadow dark:bg-[#0d181a] ${
              p.failed ? "border-red-200 dark:border-red-900/50" : "border-gray-200 dark:border-[#1b2c2e]"
            }`}
          >
            <div className="flex flex-col gap-3 border-b border-gray-100 p-5 sm:flex-row sm:items-center dark:border-[#1b2c2e]">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg border border-gray-300 px-2.5 py-0.5 text-xs font-black text-gray-900 dark:border-gray-600 dark:text-white">
                    {p.ploCode}
                  </span>
                  {value != null && (
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${t.chip}`}>{p.failed ? "Below pass" : "Achieved"}</span>
                  )}
                </div>
                <p className="mt-2 text-sm font-semibold text-gray-800 dark:text-gray-100">{p.ploDescription}</p>
              </div>
              <div className="w-full shrink-0 sm:w-64">
                <div className="mb-1.5 flex items-end justify-between">
                  <span className="text-xs font-bold text-gray-500 dark:text-gray-400">Attainment in this course</span>
                  <span className={`text-2xl font-black ${t.text}`}>{value == null ? "–" : `${num(value)}%`}</span>
                </div>
                <ProgressBar percent={value} />
              </div>
            </div>

            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 text-left text-[11px] font-black uppercase tracking-wide text-gray-500 dark:bg-[#0a1517] dark:text-gray-400">
                      <th className="px-5 py-2.5">CLO</th>
                      <th className="px-3 py-2.5 text-right">Attainment</th>
                      <th className="px-3 py-2.5 text-right">Maps to {p.ploCode}</th>
                      <th className="px-5 py-2.5 text-right">Contribution</th>
                    </tr>
                  </thead>
                  <tbody>
                    {clos.map((c) => {
                      const att = c.attainmentPercent == null ? null : Math.round(Number(c.attainmentPercent) * 10) / 10;
                      const w = Number(c.mappingPercent) || 0;
                      return (
                        <tr key={c.cloId} className="border-t border-gray-100 dark:border-[#1b2c2e]">
                          <td className="px-5 py-2.5 font-bold text-gray-900 dark:text-white" title={c.cloDescription}>
                            {c.cloCode || c.label}
                            {p.failed && topicCountOfClo(p.ploId, c.cloId) > 0 && (
                              <button
                                type="button"
                                onClick={() => scrollToId(`topics-plo-${p.ploId}`)}
                                className="ml-2 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-900 hover:bg-amber-200 dark:bg-amber-950 dark:text-amber-200"
                              >
                                {topicCountOfClo(p.ploId, c.cloId)} topics ↓
                              </button>
                            )}
                          </td>
                          <td className={`px-3 py-2.5 text-right font-mono font-bold ${att == null ? "text-gray-400" : att < threshold ? "text-red-600 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400"}`}>
                            {att == null ? "–" : `${num(att)}%`}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-gray-600 dark:text-gray-300">{num(w)}%</td>
                          <td className="px-5 py-2.5 text-right font-mono font-bold text-gray-900 dark:text-white">
                            {c.attainmentPercent == null ? "–" : (Math.round(Number(c.attainmentPercent) * w) / 100).toFixed(1).replace(/\.0$/, "")}
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="border-t-2 border-gray-200 bg-gray-50 dark:border-[#1b2c2e] dark:bg-[#0a1517]">
                      <td colSpan={3} className="px-5 py-2.5 text-right text-xs font-black uppercase text-gray-600 dark:text-gray-300">
                        {p.ploCode} in this course
                      </td>
                      <td className={`px-5 py-2.5 text-right font-mono font-black ${t.text}`}>{value == null ? "–" : `${num(value)}%`}</td>
                    </tr>
                  </tbody>
                </table>
            </div>

            {/* One line under the CLO table: what to improve + jump to the topics */}
            <div className="flex flex-col gap-2 border-t border-gray-100 px-5 py-3 text-sm sm:flex-row sm:items-center sm:justify-between dark:border-[#1b2c2e]">
              {p.failed && (p.suggestions ?? []).length > 0 ? (
                <>
                  <p className="min-w-0 text-amber-950 dark:text-amber-100">
                    <b className="text-amber-900 dark:text-amber-300">To improve:</b> {p.suggestions.join(" ")}
                  </p>
                  <button
                    type="button"
                    onClick={() => scrollToId(`topics-plo-${p.ploId}`)}
                    className="shrink-0 rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-amber-600"
                  >
                    ↓ See {countTopics(topicClosOf(p.ploId)) || ""} topics to revise
                  </button>
                </>
              ) : value == null ? (
                <p className="text-gray-500 dark:text-gray-400">No marks have been entered yet for the CLOs mapped to {p.ploCode}.</p>
              ) : (
                <p className="font-semibold text-emerald-800 dark:text-emerald-300">
                  You achieved {p.ploCode} in this course ({num(value)}%). No improvement needed.
                </p>
              )}
            </div>
          </section>
        );
      })}

      {/* Topics to study: one block per PLO below the pass mark (jumped to by the buttons above) */}
      {failedCount > 0 && (
        <section id="topics-to-study" className="scroll-mt-24 space-y-4 rounded-2xl transition-shadow">
          <div>
            <h2 className="text-lg font-extrabold text-gray-900 dark:text-white">Topics to Study</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Under each PLO below {threshold}% are the CLOs you did not pass and the weekly topics that teach them.{" "}
              <b>Revise these topics</b> to improve the CLO and the PLO.
            </p>
          </div>

          {topicsState.loading ? (
            <div className="flex justify-center py-6">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-emerald-600" />
            </div>
          ) : topicsState.error ? (
            <p className="text-sm font-medium text-red-600 dark:text-red-400">{topicsState.error}</p>
          ) : (
            plos
              .filter((p) => p.failed)
              .map((p) => {
                const clos = topicClosOf(p.ploId);
                return (
                  <div
                    key={p.ploId}
                    id={`topics-plo-${p.ploId}`}
                    className="scroll-mt-24 overflow-hidden rounded-2xl border border-amber-200 bg-white shadow-card transition-shadow dark:border-amber-900/50 dark:bg-[#0d181a]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-100 bg-amber-50/70 px-5 py-3 dark:border-amber-900/40 dark:bg-amber-950/20">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg border border-gray-300 bg-white px-2.5 py-0.5 text-xs font-black text-gray-900 dark:border-gray-600 dark:bg-[#0a1517] dark:text-white">
                          {p.ploCode}
                        </span>
                        <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-bold text-red-800 dark:bg-red-950 dark:text-red-300">
                          {topicPct(p.percent)} · below {p.passTargetPercent ?? threshold}%
                        </span>
                        <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                          {countTopics(clos)} topic{countTopics(clos) === 1 ? "" : "s"} to revise
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => scrollToId(`plo-card-${p.ploId}`)}
                        className="text-xs font-bold text-emerald-800 hover:underline dark:text-emerald-300"
                      >
                        ↑ Back to {p.ploCode}
                      </button>
                    </div>
                    <div className="space-y-5 p-5">
                      {clos.length === 0 ? (
                        <p className="text-sm text-gray-500 dark:text-gray-400">No CLO marks below {threshold}% for this PLO.</p>
                      ) : (
                        clos.map((c) => <CloTopics key={c.cloId} clo={c} />)
                      )}
                    </div>
                  </div>
                );
              })
          )}
        </section>
      )}
    </div>
  );
}

/* ---------- Result ---------- */
function ResultView({ offeredCourseId }) {
  const [state, setState] = useState({ loading: true, data: null });
  // Loads the student's result for the course.
  useEffect(() => {
    let cancelled = false;
    getStudentResult(offeredCourseId)
      .then((data) => !cancelled && setState({ loading: false, data }))
      .catch((error) => {
        if (cancelled) return;
        setState({ loading: false, data: null });
        showAlert("Result", error.message || "Could not load your result.");
      });
    return () => {
      cancelled = true;
    };
  }, [offeredCourseId]);

  if (state.loading) return <Spinner />;
  const data = state.data;
  if (!data?.result) return <Empty>Your teacher has not generated the result for this course yet.</Empty>;
  const r = data.result;
  const s = data.scheme || {};
  const failed = ["D", "F"].includes(String(r.grade || "").toUpperCase());
  const rows = [
    ["Homework (assignments, quizzes, attendance)", r.homeworkMarks, s.homeworkMarks],
    ["Mid exam", r.midMarks, s.midMarks],
    ...(s.hasLab ? [["Lab", r.labMarks, s.labMarks]] : []),
    ["Final exam", r.finalMarks, s.finalMarks],
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_20rem]">
      <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-card dark:border-[#1b2c2e] dark:bg-[#0d181a]">
        <table className="w-full text-sm sm:min-w-[28rem]">
          <thead>
            <tr className="bg-emerald-50/70 text-left text-[11px] font-black uppercase tracking-wide text-gray-600 dark:bg-emerald-950/20 dark:text-gray-300">
              <th className="px-4 py-3">Component</th>
              <th className="px-4 py-3 text-right">Obtained</th>
              <th className="px-4 py-3 text-right">Out of</th>
              <th className="hidden w-[28%] px-4 py-3 sm:table-cell">Score</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, got, max]) => (
              <tr key={label} className="border-t border-gray-100 dark:border-[#1b2c2e]">
                <td className="px-4 py-3 font-semibold text-gray-800 dark:text-gray-200">{label}</td>
                <td className="px-4 py-3 text-right font-mono font-bold text-gray-900 dark:text-white">{num(got)}</td>
                <td className="px-4 py-3 text-right font-mono text-gray-600 dark:text-gray-300">{num(max)}</td>
                <td className="hidden px-4 py-3 sm:table-cell"><ProgressBar percent={percentOf(got, max)} /></td>
              </tr>
            ))}
            <tr className="border-t-2 border-gray-200 bg-gray-50 dark:border-[#1b2c2e] dark:bg-[#0a1517]">
              <td className="px-4 py-3 font-black text-gray-900 dark:text-white">Total</td>
              <td className="px-4 py-3 text-right font-mono font-black text-gray-900 dark:text-white">{num(r.totalObtained)}</td>
              <td className="px-4 py-3 text-right font-mono font-bold text-gray-700 dark:text-gray-200">{num(r.totalMax)}</td>
              <td className="hidden px-4 py-3 sm:table-cell"><ProgressBar percent={Number(r.percentage)} /></td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className={`flex flex-col items-center justify-center rounded-2xl border p-6 text-center shadow-card ${failed ? "border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-950/30" : "border-emerald-200 bg-emerald-50 dark:border-emerald-900/50 dark:bg-emerald-950/30"}`}>
        <p className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">Grade</p>
        <p className={`mt-1 text-6xl font-black ${failed ? "text-red-600 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400"}`}>{r.grade || "–"}</p>
        <p className="mt-2 font-mono text-base font-bold text-gray-700 dark:text-gray-200">{num(r.percentage)}%</p>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Quality points {num(r.qPoint)} · {data.creditHoursDisplay} CH</p>
      </div>
    </div>
  );
}

/** Student course page: menu, marks of each assessment, result and PLO view. */
export default function StudentCourseScreen() {
  const { offeredCourseId, section, assessmentId } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const [marks, setMarks] = useState(null);
  const [papers, setPapers] = useState(null);
  const [plo, setPlo] = useState(null);
  const [loading, setLoading] = useState(true);

  // Loads the student's marks, papers and PLO results for the course.
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    Promise.all([
      getStudentMarks(offeredCourseId),
      getStudentPapers(offeredCourseId),
      getStudentCoursePlo(offeredCourseId).catch(() => null),
    ])
      .then(([m, p, po]) => {
        if (cancelled) return;
        setMarks(m);
        setPapers(p);
        setPlo(po);
      })
      .catch((error) => !cancelled && showAlert("Course", error.message || "Could not load this course."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [offeredCourseId]);

  const cfg = section ? SECTIONS[section] : null;
  const base = `/student/course/${offeredCourseId}`;
  // The assessment opened from the URL.
  const assessment = useMemo(
    () => (marks?.assessments ?? []).find((a) => String(a.assessmentId) === String(assessmentId)) || null,
    [marks, assessmentId]
  );
  // The question paper of that assessment.
  const paper = useMemo(
    () => (papers?.papers ?? []).find((p) => String(p.assessmentId) === String(assessmentId)) || null,
    [papers, assessmentId]
  );

  const studentName = marks?.student?.fullName || user?.fullName || "";
  const courseLabel = marks ? `${marks.courseCode} · ${marks.courseTitle}` : "Course";
  const pageTitle = assessment ? assessmentTitle(assessment) : cfg ? cfg.title : courseLabel;
  const backTo = assessmentId ? `${base}/${section}` : section ? base : "/student";

  // Breadcrumb: My Courses › Course › Section › Assessment
  const crumbs = [
    { label: "My Courses", to: "/student" },
    ...(section ? [{ label: marks?.courseCode || "Course", to: base }] : []),
    ...(assessmentId && cfg ? [{ label: cfg.title, to: `${base}/${section}` }] : []),
  ];

  return (
    <div className="min-h-full bg-page">
      <div className="flex flex-wrap items-center gap-3 border-b border-gray-200 bg-white px-4 py-3.5 sm:px-6 lg:px-8 dark:border-[#1b2c2e] dark:bg-[#071113]">
        <button
          type="button"
          onClick={() => navigate(backTo)}
          aria-label="Back"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-200 bg-gray-50 text-gray-700 transition hover:bg-gray-100 dark:border-[#1b2c2e] dark:bg-[#102023] dark:text-gray-200"
        >
          ←
        </button>
        <div className="min-w-0 flex-1">
          <nav className="flex flex-wrap items-center gap-1 text-[11px] font-semibold text-gray-500 dark:text-gray-400">
            {crumbs.map((c, i) => (
              <React.Fragment key={c.to}>
                {i > 0 && <span>›</span>}
                <button type="button" onClick={() => navigate(c.to)} className="hover:text-emerald-700 hover:underline dark:hover:text-emerald-400">
                  {c.label}
                </button>
              </React.Fragment>
            ))}
          </nav>
          <h1 className="truncate text-xl font-semibold text-gray-900 dark:text-white">{pageTitle}</h1>
          <p className="truncate text-xs text-gray-500 dark:text-gray-400">
            {studentName}
            {marks?.student?.aridNo ? ` · ${marks.student.aridNo}` : ""}
            {marks?.sectionName ? ` · Section ${marks.sectionName}` : ""}
            {section && marks ? ` · ${courseLabel}` : ""}
          </p>
        </div>
      </div>

      <div className="w-full px-4 pb-10 pt-5 sm:px-6 lg:px-8">
        {loading ? (
          <Spinner />
        ) : !section ? (
          <>
            <CourseMenu marks={marks} papers={papers} plo={plo} onOpen={(key) => navigate(`${base}/${key}`)} />
            <StudentCourseExtras offeredCourseId={offeredCourseId} />
          </>
        ) : section === "components" ? (
          <ComponentMarks marks={marks} />
        ) : section === "plo" ? (
          <CoursePlo plo={plo} offeredCourseId={offeredCourseId} onOverall={() => navigate("/student/plo-results")} />
        ) : section === "result" ? (
          <ResultView offeredCourseId={offeredCourseId} />
        ) : !cfg ? (
          <Empty>Page not found.</Empty>
        ) : assessmentId ? (
          <AssessmentDetail assessment={assessment} paper={paper} />
        ) : (
          <AssessmentList section={section} marks={marks} papers={papers} onOpen={(id) => navigate(`${base}/${section}/${id}`)} />
        )}
      </div>
    </div>
  );
}
