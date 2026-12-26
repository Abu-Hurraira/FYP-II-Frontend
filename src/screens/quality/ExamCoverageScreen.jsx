/**
 * Modules 7 + 8: common exam topic coverage of one Mid / Final paper.
 * Shows each question (with its CLOs and an optional direct topic link), the topics the paper needs, and for
 * every section the needed topics it has not marked as covered. The teacher of the paper's section or the HOD
 * can link topics and send warning notifications. Teachers of other sections and the Director only read.
 * Route: /hod/exam-coverage/:assessmentId, /teacher/exam-coverage/:assessmentId, /director/exam-coverage/:assessmentId
 */
import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { getExamCoverage, notifyExamCoverage, setQuestionTopic } from "../../api/qualityApi";
import HodMintHeader from "../../components/HodMintHeader.jsx";
import { showAlert, showConfirm } from "../../utils/dialogs";

export default function ExamCoverageScreen() {
  const { assessmentId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [savingQ, setSavingQ] = useState(null);
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await getExamCoverage(assessmentId));
    } catch (err) {
      showAlert("Exam topic coverage", err.message);
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [assessmentId]);

  useEffect(() => {
    load();
  }, [load]);

  const changeTopic = async (questionId, topicId) => {
    try {
      setSavingQ(questionId);
      await setQuestionTopic(questionId, topicId ? Number(topicId) : null);
      await load();
    } catch (err) {
      showAlert("Error", err.message);
    } finally {
      setSavingQ(null);
    }
  };

  const sendWarnings = async () => {
    const count = (data?.sections || []).filter((s) => s.missingTopics.length > 0).length;
    if (count === 0) {
      showAlert("Exam topic coverage", "Every section has covered the needed topics.");
      return;
    }
    const ok = await showConfirm("Send warnings", `Send a notification to the teacher of ${count} section(s) that missed topics?`);
    if (!ok) return;
    try {
      setSending(true);
      const res = await notifyExamCoverage(assessmentId);
      showAlert("Exam topic coverage", res.message);
    } catch (err) {
      showAlert("Error", err.message);
    } finally {
      setSending(false);
    }
  };

  if (loading) return <p className="py-20 text-center text-sm text-gray-500">Loading…</p>;
  if (!data) return <p className="py-20 text-center text-sm text-gray-500">Paper not found.</p>;

  const topicTitle = (id) => data.topics.find((t) => t.topicId === id)?.topicTitle;

  return (
    <div className="min-h-full bg-page pb-12">
      <HodMintHeader
        back
        title={`Exam topic coverage · ${data.courseCode} ${data.typeName}`}
        subtitle={`${data.title} · paper of section ${data.sectionName}. ${data.mappingNote}`}
        action={
          data.canEdit ? (
            <button
              type="button"
              disabled={sending}
              onClick={sendWarnings}
              className="w-full rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 sm:w-auto"
            >
              {sending ? "Sending…" : "Send warnings to teachers"}
            </button>
          ) : null
        }
      />

      <div className="w-full space-y-4 px-4 pt-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 xl:grid-cols-2">
          {/* Sections */}
          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
            <h2 className="text-base font-semibold text-gray-900">Sections</h2>
            <p className="mt-0.5 text-xs text-gray-500">
              {data.neededTopics.length} topic(s) are needed for this paper. A section is warned when it has not marked a
              needed topic as covered in Weekly Content.
            </p>
            <div className="mt-3 space-y-2">
              {data.sections.map((s) => (
                <div
                  key={s.offeredCourseId}
                  className={`rounded-xl border p-3 ${s.missingTopics.length ? "border-amber-200 bg-amber-50" : "border-emerald-200 bg-emerald-50"}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-gray-900">
                      {s.sectionName} · {s.teacherName}
                    </p>
                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${s.missingTopics.length ? "bg-amber-200 text-amber-900" : "bg-emerald-200 text-emerald-900"}`}>
                      {s.missingTopics.length ? `${s.missingTopics.length} missing` : "All covered"} · {s.coveredCount}/{data.neededTopics.length}
                    </span>
                  </div>
                  {s.missingTopics.length ? (
                    <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-amber-900">
                      {s.missingTopics.slice(0, 12).map((t) => (
                        <li key={t.topicId}>
                          {t.weekNo ? `Week ${t.weekNo}: ` : ""}
                          {t.topicTitle} <span className="text-amber-700">({t.reason})</span>
                        </li>
                      ))}
                      {s.missingTopics.length > 12 ? <li>and {s.missingTopics.length - 12} more…</li> : null}
                    </ul>
                  ) : null}
                </div>
              ))}
            </div>
          </div>

          {/* Questions */}
          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
            <h2 className="text-base font-semibold text-gray-900">Questions</h2>
            <p className="mt-0.5 text-xs text-gray-500">
              Optional: link a question directly to a topic. A linked question uses only that topic; a question without
              a link uses the topics of its CLOs.
            </p>
            <div className="mt-3 divide-y divide-gray-100">
              {data.questions.map((q) => (
                <div key={q.questionId} className={`py-2.5 ${q.parentQuestionId ? "pl-5" : ""}`}>
                  <p className="text-sm text-gray-900">
                    <span className="font-semibold">{/^\d/.test(String(q.questionNo)) ? `Q${q.questionNo}` : q.questionNo}</span>
                    {q.marks != null ? <span className="text-gray-500"> · {Number(q.marks)} marks</span> : null}
                    {q.cloCodes.length ? <span className="text-gray-500"> · {q.cloCodes.join(", ")}</span> : null}
                  </p>
                  {q.questionText ? <p className="mt-0.5 text-xs text-gray-600">{q.questionText}</p> : null}
                  {data.canEdit ? (
                    <select
                      value={q.topicId ?? ""}
                      disabled={savingQ === q.questionId}
                      onChange={(e) => changeTopic(q.questionId, e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs"
                    >
                      <option value="">No direct topic (use its CLOs)</option>
                      {data.topics.map((t) => (
                        <option key={t.topicId} value={t.topicId}>
                          {t.weekNo ? `Week ${t.weekNo}: ` : ""}
                          {t.topicTitle}
                        </option>
                      ))}
                    </select>
                  ) : q.topicId ? (
                    <p className="mt-1 text-xs font-semibold text-sky-800">Topic: {topicTitle(q.topicId)}</p>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
