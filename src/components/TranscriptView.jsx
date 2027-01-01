/**
 * Shows a transcript in the university "Transcript of Record" pattern (same as the PDF):
 * logo + university name, student details, one table with a heading row per semester,
 * its courses and a TOTAL row with the GPA, and the CGPA at the end.
 * Used by the student page and the Admin / HOD / Director lookup page.
 */
import React from "react";
import logoUrl from "../../assets/BIITLogo.png";

/** 72.36 -> "72.36", 80 -> "80", empty -> "-". */
function num(value) {
  if (value === null || value === undefined) return "-";
  return String(Math.round(Number(value) * 100) / 100);
}

/** 9.5 -> "09.50" (quality points are printed with 2 digits before the point, like the paper). */
function qp(value) {
  if (value === null || value === undefined) return "-";
  return Number(value).toFixed(2).padStart(5, "0");
}

/** "PMAS ARID ..." -> ["PIR MEHR ALI SHAH", "ARID ..."]. */
function splitInstitution(name = "") {
  const text = name.trim();
  if (/^PMAS\s/i.test(text)) return ["PIR MEHR ALI SHAH", text.slice(5).trim()];
  return [null, text];
}

/** One label + underlined value in the details block. */
function Field({ label, value }) {
  return (
    <div className="flex items-end gap-2">
      <span className="whitespace-nowrap text-xs font-bold text-gray-900">{label}</span>
      <span className="min-w-0 flex-1 border-b border-gray-800 pb-0.5 text-center text-xs font-bold uppercase text-gray-900">
        {value || "-"}
      </span>
    </div>
  );
}

const cell = "border border-gray-700 px-1.5 py-0.5";

/** The transcript. `data` is the TranscriptDto from the API. */
export default function TranscriptView({ data }) {
  if (!data) return null;
  const terms = data.terms ?? [];
  const [prefix, main] = splitInstitution(data.institutionName || "PMAS ARID AGRICULTURE UNIVERSITY RAWALPINDI");
  const dated = data.generatedAt ? new Date(data.generatedAt).toLocaleDateString("en-GB") : "";

  return (
    <div className="w-full rounded-md border border-gray-300 bg-white p-3 text-gray-900 shadow-sm sm:p-6 lg:p-8">
      <header className="flex items-center gap-4">
        <img src={logoUrl} alt="Logo" className="h-12 w-12 shrink-0 object-contain sm:h-20 sm:w-20" />
        <div className="flex-1 text-center">
          {prefix ? <p className="text-[11px] font-bold tracking-wide sm:text-sm">{prefix}</p> : null}
          <p className="text-sm font-black leading-tight tracking-wide sm:text-2xl lg:text-3xl">{main}</p>
          <p className="font-serif text-xs font-bold tracking-wide sm:text-lg">TRANSCRIPT OF RECORD</p>
        </div>
        <div className="hidden w-20 sm:block" />
      </header>

      <section className="mt-5 grid grid-cols-1 gap-x-10 gap-y-2 md:grid-cols-2 xl:grid-cols-3">
        <Field label="Name" value={data.studentName} />
        <Field label="Regd. No." value={data.aridNo} />
        <Field label="Degree" value={data.programName} />
        <Field label="Date of Joining" value={data.joiningSession} />
        <Field label="Section" value={data.currentSection} />
        <Field label="Dated" value={dated} />
      </section>

      {/* Phones only: the table scrolls sideways, so show the CGPA here too. */}
      <div className="mt-4 flex items-center justify-between rounded border border-gray-300 bg-gray-50 px-3 py-2 text-xs font-bold sm:hidden">
        <span>CGPA = {data.cgpa === null || data.cgpa === undefined ? "-" : Number(data.cgpa).toFixed(2)}</span>
        <span>Credits Earned: {data.creditsEarned} / {data.creditsAttempted}</span>
      </div>
      <p className="mt-2 text-[11px] text-gray-500 sm:hidden">Swipe the table left / right to see all columns.</p>

      <div className="mt-2 overflow-x-auto sm:mt-4">
        <table className="w-full min-w-[680px] border-collapse text-xs lg:text-sm">
          <thead>
            <tr className="bg-gray-200 text-center font-bold">
              <th className={cell}>Course No.</th>
              <th className={cell}>Title Of Course</th>
              <th className={cell}>Credit Hours</th>
              <th className={cell}>Max. Marks</th>
              <th className={cell}>Marks Obtained</th>
              <th className={cell}>Grade</th>
              <th className={cell}>Quality Points</th>
              <th className={cell}>Remarks</th>
            </tr>
          </thead>
          <tbody>
            {terms.length === 0 ? (
              <tr>
                <td colSpan={8} className={`${cell} py-3 text-center italic text-gray-500`}>
                  No courses were found for this student.
                </td>
              </tr>
            ) : null}
            {terms.map((term) => (
              <React.Fragment key={term.sessionId}>
                <tr>
                  <td colSpan={8} className={`${cell} py-1 font-bold`}>
                    {term.title || term.sessionTitle}
                  </td>
                </tr>
                {(term.courses ?? []).map((c) => {
                  const final = c.status === "Final";
                  return (
                    <tr key={c.offeredCourseId} className={final ? "" : "text-gray-500"}>
                      <td className={`${cell} whitespace-nowrap`}>{c.courseCode}</td>
                      <td className={cell}>{c.courseTitle}</td>
                      <td className={`${cell} text-center`}>{c.creditHoursDisplay || c.creditHours}</td>
                      <td className={`${cell} text-center`}>{final ? num(c.maxMarks) : "-"}</td>
                      <td className={`${cell} text-center`}>{final ? num(c.marksObtained) : "-"}</td>
                      <td className={`${cell} text-center font-semibold`}>{c.grade || "-"}</td>
                      <td className={`${cell} text-center`}>{final ? qp(c.qualityPoints) : "-"}</td>
                      <td className={`${cell} text-center text-[11px]`}>{c.remarks || ""}</td>
                    </tr>
                  );
                })}
                <tr className="bg-gray-200 font-bold">
                  <td colSpan={2} className={cell}>TOTAL</td>
                  <td className={`${cell} text-center`}>{term.creditHours}</td>
                  <td className={`${cell} text-center`}>{num(term.totalMaxMarks)}</td>
                  <td className={`${cell} text-center`}>{num(term.totalObtainedMarks)}</td>
                  <td className={cell} />
                  <td colSpan={2} className={`${cell} text-center`}>
                    GPA={term.gpa === null || term.gpa === undefined ? "-" : Number(term.gpa).toFixed(2)}
                  </td>
                </tr>
              </React.Fragment>
            ))}
            <tr className="font-bold">
              <td colSpan={2} className={`${cell} py-1.5`}>
                Credits Attempted: {data.creditsAttempted} &nbsp;&nbsp; Credits Earned: {data.creditsEarned}
              </td>
              <td colSpan={6} className={`${cell} py-1.5 text-center text-sm`}>
                CGPA = {data.cgpa === null || data.cgpa === undefined ? "-" : Number(data.cgpa).toFixed(2)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p className="mt-3 text-[11px] text-gray-500">
        Grades: A (80+) = 4.0, B (65-79), C (50-64), D (40-49), F (below 40) = 0. GPA = Quality Points ÷ Credit Hours.
        &quot;Result awaited&quot; means the teacher has not generated the course result yet, so it is not counted.
      </p>
      <p className="mt-1 text-[11px] italic text-gray-500">
        Computer-generated provisional transcript (Folder Management System). Verify with the Examination Office.
      </p>
    </div>
  );
}
