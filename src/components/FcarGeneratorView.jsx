/**
 * FCAR report screen: shows course data from the server, lets the teacher fill the written parts, and
 * generates the PDF.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  downloadFcarPdf,
  getFcarReport,
  saveFcarInput,
} from "../api/fcarApi";

const initialFields = {
  catalogDescription: "",
  courseModifications: "No modification",
  studentFeedbackText: "",
  reflectionText: "",
  proposedActionsText: "None",
};

/** FCAR generator for one course section. */
export default function FcarGeneratorView({
  offeredCourseId,
  teacherUserId,
  className = "",
}) {
  const [report, setReport] = useState(null);
  const [fields, setFields] = useState(initialFields);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Loads the FCAR report data from the server.
  const loadReport = useCallback(async () => {
    if (!offeredCourseId || !teacherUserId) {
      setError("A valid course and signed-in teacher are required.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");
      setNotice("");
      const data = await getFcarReport(offeredCourseId, teacherUserId);
      setReport(data);
      setFields({
        catalogDescription: data?.catalogDescription || "",
        courseModifications: data?.courseModifications || "No modification",
        studentFeedbackText: data?.studentFeedbackText || "",
        reflectionText: data?.reflectionText || "",
        proposedActionsText: data?.proposedActionsText || "None",
      });
    } catch (err) {
      setError(err.message || "Could not load the FCAR preview.");
    } finally {
      setLoading(false);
    }
  }, [offeredCourseId, teacherUserId]);

  // Loads the report when the screen opens.
  useEffect(() => {
    loadReport();
  }, [loadReport]);

  // Summary rows (grade distribution etc.) shown in the preview.
  const preview = useMemo(() => {
    if (!report) return [];
    const grade = report.gradeDistribution || {};
    return [
      `Instructor: ${report.teacherName || "—"}`,
      `Term: ${report.sessionTitle || "—"}`,
      `Grades A/B/C/D: ${grade.gradeACount || 0}/${grade.gradeBCount || 0}/${grade.gradeCCount || 0}/${grade.gradeDCount || 0}`,
      `CLOs with instruments: ${(report.cloAssessments || []).filter((x) => (x.items || []).length > 0).length}`,
      ...(report.ploEpans || []).map(
        (item) =>
          `PLO ${item.ploCode}: EPAN ${Number(item.epanAverage || 0).toFixed(3)} ↑ ${item.status}`,
      ),
    ];
  }, [report]);

  // Updates one text field the teacher is typing in.
  const updateField = (event) => {
    const { name, value } = event.target;
    setFields((current) => ({ ...current, [name]: value }));
    setNotice("");
  };

  // Saves the teacher's input and downloads the FCAR PDF (catalog description and modifications are
  // required).
  const handleGenerate = async () => {
    if (!fields.catalogDescription.trim() || !fields.courseModifications.trim()) {
      setError("Catalog description and course modifications are required.");
      return;
    }

    try {
      setGenerating(true);
      setError("");
      setNotice("Saving report details…");
      const saved = await saveFcarInput(offeredCourseId, {
        teacherUserId,
        ...fields,
      });
      setReport(saved);
      setNotice("Generating PDF…");
      await downloadFcarPdf(
        offeredCourseId,
        teacherUserId,
        `FCAR- ${saved.courseTitle || "Course"}(${saved.sectionName || "Section"}).pdf`,
      );
      setNotice("FCAR PDF downloaded successfully.");
    } catch (err) {
      setError(err.message || "Could not generate the FCAR PDF.");
      setNotice("");
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-700" />
      </div>
    );
  }

  return (
    <div className={`w-full space-y-6 ${className}`}>
      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-[#1b2c2e] dark:bg-[#0c181a]">
        <div className="border-b border-gray-100 px-5 py-4 dark:border-[#1b2c2e]">
          <h2 className="text-xl font-black text-gray-900 dark:text-white">
            Generate FCAR
          </h2>
          <p className="mt-0.5 text-xs font-semibold text-gray-500">
            {report?.courseTitle || "Course"} · {report?.sectionName || ""}
          </p>
        </div>

        <div className="space-y-6 p-5 sm:p-6">
          <p className="text-xs font-medium leading-5 text-gray-600 dark:text-gray-300">
            Enter the catalog description and course modifications, then generate
            the report. CLO grades: A ≥ 80%, B ≥ 65%, C ≥ 50%, D ≥ 40%. Below 40%
            is F and is excluded from EEMU and EPAN.
          </p>

          {preview.length > 0 && (
            <div className="rounded-xl border border-emerald-300 bg-emerald-50/60 p-4 dark:border-emerald-800/40 dark:bg-emerald-950/20">
              <h3 className="mb-2.5 text-xs font-black uppercase tracking-wider text-emerald-900 dark:text-emerald-300">Computed preview</h3>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                {preview.map((line) => (
                  <div key={line} className="rounded-lg border border-emerald-200/80 bg-white p-2.5 text-xs font-semibold text-emerald-950 shadow-xs dark:border-emerald-900/50 dark:bg-[#0c181a] dark:text-emerald-200">
                    {line}
                  </div>
                ))}
              </div>
            </div>
          )}

          {(report?.calculationWarnings || []).length > 0 && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-800/40 dark:bg-amber-950/20 dark:text-amber-300">
              <p className="font-black">Data checks</p>
              <ul className="mt-1 list-disc space-y-1 pl-4">
                {report.calculationWarnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="lg:col-span-2">
              <Field
                label="Current Catalog Description *"
                name="catalogDescription"
                value={fields.catalogDescription}
                onChange={updateField}
                rows={4}
                placeholder="Paste or type the catalog description for this course"
              />
            </div>
            <div className="lg:col-span-2">
              <Field
                label="Modifications Made to Course *"
                name="courseModifications"
                value={fields.courseModifications}
                onChange={updateField}
                rows={3}
              />
            </div>
            <div>
              <Field
                label="Student Feedback (optional)"
                name="studentFeedbackText"
                value={fields.studentFeedbackText}
                onChange={updateField}
                rows={3}
                placeholder="Optional narrative"
              />
            </div>
            <div>
              <Field
                label="Reflection (optional)"
                name="reflectionText"
                value={fields.reflectionText}
                onChange={updateField}
                rows={3}
                placeholder="Optional narrative"
              />
            </div>
            <div className="lg:col-span-2">
              <Field
                label="Proposed Actions (optional)"
                name="proposedActionsText"
                value={fields.proposedActionsText}
                onChange={updateField}
                rows={2}
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-bold text-red-700 dark:border-red-800/40 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </div>
          )}
          {notice && !error && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-bold text-emerald-800 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-300">
              {notice}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-gray-100 pt-5 dark:border-[#1b2c2e]">
            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-gray-700 dark:text-gray-200">
                Export format:
              </span>
              <span className="rounded-lg bg-emerald-700 px-3 py-1 text-xs font-black text-white">
                PDF
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={loadReport}
                disabled={generating}
                className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-black text-emerald-800 hover:bg-gray-50 disabled:opacity-60 dark:border-[#1b2c2e] dark:bg-[#0c181a] dark:text-emerald-300"
              >
                Refresh preview
              </button>
              <button
                type="button"
                onClick={handleGenerate}
                disabled={generating}
                className="rounded-xl bg-[#15803d] px-8 py-3 text-sm font-extrabold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60 shadow-sm"
              >
                {generating ? "Generating…" : "Generate FCAR PDF"}
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

/** Labelled text input used in the FCAR form. */
function Field({ label, ...props }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-black text-gray-700 dark:text-gray-200">
        {label}
      </span>
      <textarea
        {...props}
        className="w-full resize-y rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 dark:border-[#294044] dark:bg-[#102023] dark:text-white"
      />
    </label>
  );
}
