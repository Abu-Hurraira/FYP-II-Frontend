import React, { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../../context/AuthContext.jsx";
import HodMintHeader from "../../components/HodMintHeader.jsx";
import PloMatrixView, { summarizePloMatrix } from "../../components/PloMatrixView.jsx";
import { getStudentMe, getStudentPloMatrixForMe } from "../../api/studentPortalApi";
import { showAlert } from "../../utils/dialogs";

/** The student's own PLO matrix — the same view and numbers the HOD sees for this student. */
export default function StudentPloResultsScreen() {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const [programs, setPrograms] = useState([]);
  const [programId, setProgramId] = useState(null);
  const [matrix, setMatrix] = useState(null);
  const [loading, setLoading] = useState(true);

  // Loads the student's programs and picks the first one.
  useEffect(() => {
    getStudentMe()
      .then((me) => {
        const list = me?.programs ?? [];
        setPrograms(list);
        setProgramId(list[0]?.programId ?? null);
        if (list.length === 0) setLoading(false);
      })
      .catch((error) => {
        setLoading(false);
        showAlert("PLO Results", error.message || "Could not load your programs.");
      });
  }, []);

  // Loads the student's PLO matrix for the chosen program.
  useEffect(() => {
    if (!programId) return undefined;
    let cancelled = false;
    setLoading(true);
    setMatrix(null);
    getStudentPloMatrixForMe(programId)
      .then((data) => !cancelled && setMatrix(data))
      .catch((error) => !cancelled && showAlert("PLO Results", error.message || "Could not calculate your PLO results."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [programId]);

  const summary = summarizePloMatrix(matrix);
  const name = matrix?.student?.fullName || user?.fullName || "";
  const arid = matrix?.student?.aridNo || user?.aridNo || "";

  return (
    <div className="min-h-full bg-page pb-16">
      <HodMintHeader
        title="My PLO Results"
        subtitle="Overall attainment of each Program Learning Outcome across all your courses. Open a course to see its own PLO attainment."
      />

      <div className="mx-auto w-full max-w-7xl space-y-6 px-4 pt-4 sm:px-6 lg:px-8">
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/20">
          <div className="min-w-0">
            <h2 className="text-base font-extrabold text-gray-900 dark:text-white">{name}</h2>
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              {arid}
              {matrix?.sectionName ? ` · Section ${matrix.sectionName}` : ""}
              {matrix?.programCode ? ` · ${matrix.programCode}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
            {programs.length > 1 && (
              <select
                value={programId ?? ""}
                onChange={(e) => setProgramId(Number(e.target.value))}
                className="rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-bold text-gray-800 dark:border-[#1b2c2e] dark:bg-[#0c181a] dark:text-gray-200"
              >
                {programs.map((p) => (
                  <option key={p.programId} value={p.programId}>
                    {p.programCode || p.programName}
                  </option>
                ))}
              </select>
            )}
            {matrix && (
              <>
                <span className="rounded-lg bg-white px-2.5 py-1 text-gray-700 shadow-xs dark:bg-[#102023] dark:text-gray-200">
                  {summary.assessed} {summary.assessed === 1 ? "PLO" : "PLOs"} assessed
                </span>
                <span className="rounded-lg bg-emerald-100 px-2.5 py-1 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  {summary.passed} Passed
                </span>
                {summary.failed > 0 && (
                  <span className="rounded-lg bg-red-100 px-2.5 py-1 text-red-800 dark:bg-red-950 dark:text-red-300">
                    {summary.failed} Below {summary.threshold}%
                  </span>
                )}
              </>
            )}
          </div>
        </section>

        {loading ? (
          <div className="flex min-h-[30vh] flex-col items-center justify-center gap-3">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-emerald-600" />
            <p className="text-sm font-semibold text-gray-500 dark:text-gray-400">Calculating your PLO attainment…</p>
          </div>
        ) : matrix ? (
          <PloMatrixView
            key={programId}
            matrix={matrix}
            studentName={name}
            aridNo={arid}
            onCourseClick={(course) => navigate(`/student/course/${course.offeredCourseId}/plo`)}
          />
        ) : (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center text-sm font-medium text-gray-500 dark:border-[#1b2c2e] dark:bg-[#0c181a]">
            No PLO results are available yet.
          </div>
        )}
      </div>
    </div>
  );
}
