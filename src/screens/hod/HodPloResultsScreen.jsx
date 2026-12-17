import React, { useEffect, useMemo, useState } from "react";
import { useHodProgram } from "../../context/HodProgramContext.jsx";
import { getStudentsByProgram } from "../../api/studentsApi";
import { getStudentPloMatrix } from "../../api/cloAttainmentApi";
import { showAlert } from "../../utils/dialogs";
import HodMintHeader from "../../components/HodMintHeader.jsx";
import PloMatrixView, { summarizePloMatrix } from "../../components/PloMatrixView.jsx";

/*
 * PLO Results (HOD)
 * Search a student, then show the shared PLO matrix (components/PloMatrixView.jsx).
 */

/** HOD page to search a student of the program and view their PLO results. */
export default function HodPloResultsScreen() {
  const { selectedProgramId, selectedProgram } = useHodProgram();

  const [students, setStudents] = useState([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [query, setQuery] = useState("");
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [isSearching, setIsSearching] = useState(false);

  const [matrix, setMatrix] = useState(null);
  const [loadingMatrix, setLoadingMatrix] = useState(false);

  // Students of the active program
  useEffect(() => {
    setSelectedStudent(null);
    setMatrix(null);
    setQuery("");
    if (!selectedProgramId) {
      setStudents([]);
      setLoadingStudents(false);
      return undefined;
    }

    let cancelled = false;
    setLoadingStudents(true);
    getStudentsByProgram(selectedProgramId)
      .then((items) => {
        if (!cancelled) setStudents(items || []);
      })
      .catch((error) => {
        if (!cancelled) showAlert("Students", error.message || "Failed to load students for this program.");
      })
      .finally(() => {
        if (!cancelled) setLoadingStudents(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedProgramId]);

  // PLO matrix of the selected student
  useEffect(() => {
    if (!selectedProgramId || !selectedStudent?.studentId) {
      setMatrix(null);
      return undefined;
    }

    let cancelled = false;
    setLoadingMatrix(true);
    setMatrix(null);
    getStudentPloMatrix(selectedProgramId, selectedStudent.studentId)
      .then((res) => {
        if (!cancelled) setMatrix(res);
      })
      .catch((error) => {
        if (!cancelled) showAlert("PLO Results", error.message || "Could not calculate PLO results for this student.");
      })
      .finally(() => {
        if (!cancelled) setLoadingMatrix(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedProgramId, selectedStudent]);

  // Students filtered by name/ARID search text.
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

  const summary = summarizePloMatrix(matrix);

  // Picks a student and closes the search list.
  const onSelectStudent = (student) => {
    setSelectedStudent(student);
    setIsSearching(false);
  };

  const studentLabel = selectedStudent
    ? `${selectedStudent.fullName}${selectedStudent.aridNo ? ` · ${selectedStudent.aridNo}` : ""}`
    : "";

  return (
    <div className="min-h-full bg-page pb-16">
      <HodMintHeader
        title="PLO Results"
        subtitle={
          selectedProgram
            ? `Student PLO attainment for ${selectedProgram.programCode || selectedProgram.programName}. Search by student name or ARID number.`
            : "Select a program from the top bar to view PLO results."
        }
      />

      <div className="mx-auto w-full max-w-7xl space-y-6 px-4 pt-4 sm:px-6 lg:px-8">
        {/* STUDENT SEARCH */}
        <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-[#1b2c2e] dark:bg-[#0c181a]">
          <div className="mb-2 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wide text-gray-500 dark:text-gray-400">Find Student</h2>
              <p className="text-xs text-gray-400">Search by student&apos;s full name or ARID number (e.g. Ammar, 23-ARID-4502)</p>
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
                🔍 Search Another Student
              </button>
            )}
          </div>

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
                <span className="pointer-events-none absolute left-3.5 top-3.5 text-gray-400">🔍</span>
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

              <div className="mt-3 max-h-[19rem] space-y-1.5 overflow-y-auto pr-1">
                {loadingStudents ? (
                  <div className="flex min-h-24 items-center justify-center">
                    <div className="h-7 w-7 animate-spin rounded-full border-4 border-gray-200 border-t-emerald-600" />
                  </div>
                ) : filteredStudents.length === 0 ? (
                  <p className="rounded-xl bg-gray-50 px-3 py-6 text-center text-sm font-medium text-gray-500 dark:bg-[#122225]">
                    {query ? `No students match "${query}".` : "No students in this program."}
                  </p>
                ) : (
                  filteredStudents.slice(0, 50).map((st) => {
                    const active = selectedStudent?.studentId === st.studentId;
                    return (
                      <button
                        key={st.studentId}
                        type="button"
                        onClick={() => onSelectStudent(st)}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left transition ${
                          active
                            ? "border-emerald-500 bg-emerald-50/80 dark:border-emerald-600 dark:bg-emerald-950/40"
                            : "border-gray-100 bg-white hover:border-emerald-200 hover:bg-emerald-50/30 dark:border-[#1b2c2e] dark:bg-[#071113] dark:hover:border-emerald-800"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200">
                            {(st.fullName || "S").charAt(0).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-gray-900 dark:text-white">{st.fullName}</p>
                            <p className="font-mono text-xs text-gray-500 dark:text-gray-400">
                              {st.aridNo} {st.sectionName ? `· ${st.sectionName}` : ""}
                            </p>
                          </div>
                        </div>
                        <span className="shrink-0 text-xs font-bold text-emerald-700 dark:text-emerald-400">Select →</span>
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

          {selectedStudent && !isSearching && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-900/40 dark:bg-emerald-950/20">
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-base font-black text-white shadow-sm">
                  {(selectedStudent.fullName || "S").charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="truncate text-base font-extrabold text-gray-900 dark:text-white">{selectedStudent.fullName}</h3>
                    <span className="rounded-md bg-emerald-100 px-2 py-0.5 font-mono text-xs font-bold text-emerald-900 dark:bg-emerald-900 dark:text-emerald-200">
                      {selectedStudent.aridNo}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-gray-500 dark:text-gray-400">
                    Section: {selectedStudent.sectionName || matrix?.sectionName || "—"}
                    {selectedProgram ? ` · Program: ${selectedProgram.programCode || selectedProgram.programName}` : ""}
                  </p>
                </div>
              </div>
              {!loadingMatrix && matrix && (
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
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
                </div>
              )}
            </div>
          )}
        </section>

        {loadingMatrix && (
          <div className="flex min-h-[30vh] flex-col items-center justify-center gap-3">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-emerald-600" />
            <p className="text-sm font-semibold text-gray-500 dark:text-gray-400">Calculating PLO attainment across the student&apos;s courses...</p>
          </div>
        )}

        {!loadingMatrix && selectedStudent && matrix && (
          <PloMatrixView
            key={selectedStudent.studentId}
            matrix={matrix}
            studentName={selectedStudent.fullName}
            aridNo={selectedStudent.aridNo}
          />
        )}
        {!selectedStudent && !loadingStudents && (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center dark:border-[#1b2c2e] dark:bg-[#0c181a]">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-2xl dark:bg-emerald-950/40">🎓</div>
            <h3 className="mt-3 text-base font-extrabold text-gray-900 dark:text-white">No Student Selected</h3>
            <p className="mx-auto mt-1 max-w-md text-sm text-gray-500 dark:text-gray-400">
              Search and select a student above by name or ARID number to view their PLO attainment matrix.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
