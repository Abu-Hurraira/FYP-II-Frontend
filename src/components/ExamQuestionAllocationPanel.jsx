/**
 * Main Teacher's "Allocate questions" panel on the Mid / Final paper.
 * For every main question (made in the editor below, with marks and CLO coverage) the Main Teacher chooses who
 * writes it: themselves or another teacher of the same course. Submitted questions can be returned with a
 * comment. The paper can go to the HOD only when every given question is submitted.
 * mode="hod": the same panel for the HOD (optional). Writers the HOD chooses are locked for the Main Teacher;
 * the HOD has no Return button (returning is the Main Teacher's job).
 */
import React, { useCallback, useEffect, useState } from "react";
import {
  getHodPaperAllocation,
  getPaperAllocation,
  returnPaperQuestion,
  saveHodPaperAllocation,
  savePaperAllocation,
} from "../api/examQuestionAllocationApi";
import { showAlert } from "../utils/dialogs";

const STATUS = {
  Own: { label: "You write it", cls: "border-gray-200 bg-gray-50 text-gray-600 dark:border-[#1b2c2e] dark:bg-[#122427] dark:text-gray-300" },
  Assigned: { label: "Writing", cls: "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-200" },
  Returned: { label: "Returned", cls: "border-red-300 bg-red-50 text-red-800 dark:border-red-800/50 dark:bg-red-950/40 dark:text-red-200" },
  Submitted: { label: "Submitted", cls: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-300" },
};

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
};

/**
 * @param assessmentId  the Mid / Final paper
 * @param teacherUserId the Main Teacher (in mode="hod": the HOD's user id)
 * @param mode          "main" (Main Teacher, default) or "hod"
 * @param refreshKey    changes when the questions below are saved (reloads the panel)
 * @param onRowsChange  receives { [questionId]: row } so the editor can lock questions given to others
 */
export default function ExamQuestionAllocationPanel({ assessmentId, teacherUserId, refreshKey, onRowsChange, mode = "main" }) {
  const isHod = mode === "hod";
  const [data, setData] = useState(null);
  const [choice, setChoice] = useState({});
  const [busy, setBusy] = useState(false);
  const [returning, setReturning] = useState(null); // { allocationId, questionNo, comment }

  // Applies a server answer: panel data, dropdown values, and the lock map for the editor.
  const apply = useCallback(
    (d) => {
      setData(d);
      const next = {};
      const map = {};
      for (const q of d?.questions || []) {
        next[q.questionId] = q.allocatedToUserId ? String(q.allocatedToUserId) : "";
        map[q.questionId] = q;
      }
      setChoice(next);
      onRowsChange?.(map);
    },
    [onRowsChange]
  );

  useEffect(() => {
    if (!assessmentId || !teacherUserId) return undefined;
    let cancelled = false;
    (isHod ? getHodPaperAllocation : getPaperAllocation)(assessmentId, teacherUserId)
      .then((d) => !cancelled && apply(d))
      .catch(() => !cancelled && setData(null)); // not the Main Teacher: no panel
    return () => {
      cancelled = true;
    };
  }, [assessmentId, teacherUserId, refreshKey, apply, isHod]);

  if (!data) return null;

  const questions = data.questions || [];
  const teachers = data.teachers || [];
  const changed = questions.filter((q) => (choice[q.questionId] || "") !== (q.allocatedToUserId ? String(q.allocatedToUserId) : ""));
  const others = teachers.filter((t) => !t.isMainTeacher);

  // Saves who writes each question.
  const save = async () => {
    try {
      setBusy(true);
      const items = changed.map((q) => ({
        questionId: q.questionId,
        allocatedToUserId: choice[q.questionId] ? Number(choice[q.questionId]) : null,
      }));
      apply(await (isHod ? saveHodPaperAllocation : savePaperAllocation)(assessmentId, teacherUserId, items));
      showAlert("Saved", isHod ? "The teachers and the Main Teacher were told." : "The teachers were told which questions to write.");
    } catch (err) {
      showAlert("Could not save", err.message);
    } finally {
      setBusy(false);
    }
  };

  // Sends a submitted question back with a comment.
  const sendBack = async () => {
    if (!returning?.comment?.trim()) {
      showAlert("Comment needed", "Write what should be fixed.");
      return;
    }
    try {
      setBusy(true);
      apply(await returnPaperQuestion(returning.allocationId, teacherUserId, returning.comment.trim()));
      setReturning(null);
    } catch (err) {
      showAlert("Could not return", err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-indigo-200 bg-white p-5 shadow-card dark:border-indigo-900/50 dark:bg-[#0c181a]">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-extrabold text-gray-900 dark:text-white">Allocate questions</h3>
          {isHod ? (
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              Optional. Main Teacher: <b>{data.mainTeacherName}</b>. Questions you leave on "Main Teacher decides" stay with the
              Main Teacher. A writer you choose can only be changed by you.
            </p>
          ) : (
            <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
              You are the Main Teacher of this paper. Make the questions below (marks and CLO), then choose who writes each
              one. You can return a submitted question, but not edit it.
            </p>
          )}
        </div>
        {data.allocatedCount > 0 && (
          <span
            className={`rounded-full border px-3 py-1 text-xs font-extrabold ${
              data.allSubmitted ? STATUS.Submitted.cls : STATUS.Assigned.cls
            }`}
          >
            {data.submittedCount} of {data.allocatedCount} submitted
          </span>
        )}
      </div>

      {data.lockedReason && (
        <p className="rounded-xl bg-gray-50 px-3 py-2 text-xs font-semibold text-gray-600 dark:bg-[#0a1517] dark:text-gray-300">{data.lockedReason}</p>
      )}
      {others.length === 0 && (
        <p className="rounded-xl bg-gray-50 px-3 py-2 text-xs font-semibold text-gray-600 dark:bg-[#0a1517] dark:text-gray-300">
          {isHod
            ? "Only the Main Teacher teaches this course in this session, so there is no one else to give questions to."
            : "No other teacher teaches this course in this session, so you write all questions."}
        </p>
      )}

      {questions.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-gray-400">
          {isHod
            ? "The Main Teacher has not made the questions of this paper yet."
            : "Add questions with marks and CLO below first, then choose who writes each one."}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="text-left text-[11px] font-black uppercase tracking-wide text-gray-500 dark:text-gray-400">
                <th className="py-2 pr-3">Question</th>
                <th className="py-2 pr-3">Marks</th>
                <th className="py-2 pr-3">CLO</th>
                <th className="py-2 pr-3">Allocated to</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {questions.map((q) => {
                const s = STATUS[q.status] || STATUS.Own;
                const hodLock = !isHod && q.chosenByHod; // HOD's choice: only the HOD can change it
                const lockedChoice = !data.canAllocate || q.status === "Submitted" || hodLock;
                return (
                  <React.Fragment key={q.questionId}>
                    <tr className="border-t border-gray-100 align-top dark:border-[#1b2c2e]">
                      <td className="py-2.5 pr-3">
                        <span className="font-black text-gray-900 dark:text-white">{q.questionNo}</span>
                        {q.partCount > 0 && <span className="ml-1 text-xs text-gray-500">({q.partCount} parts)</span>}
                        <p className="max-w-[18rem] truncate text-xs text-gray-500 dark:text-gray-400" title={q.questionTextPreview}>
                          {q.questionTextPreview || <i>No text yet</i>}
                        </p>
                      </td>
                      <td className="py-2.5 pr-3 font-bold text-gray-800 dark:text-gray-200">{num(q.marks)}</td>
                      <td className="py-2.5 pr-3 text-xs font-bold text-blue-800 dark:text-blue-300">{q.cloLabel || "–"}</td>
                      <td className="py-2.5 pr-3">
                        <select
                          value={choice[q.questionId] || ""}
                          disabled={lockedChoice || busy}
                          title={
                            hodLock
                              ? "The HOD chose this teacher. Only the HOD can change it."
                              : q.status === "Submitted"
                                ? "Return the question first to give it to someone else"
                                : undefined
                          }
                          onChange={(e) => setChoice((c) => ({ ...c, [q.questionId]: e.target.value }))}
                          className="w-full min-w-[11rem] rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs font-bold text-gray-900 disabled:bg-gray-50 dark:border-[#1b2c2e] dark:bg-[#122427] dark:text-white"
                        >
                          <option value="">{isHod ? `Main Teacher decides (${data.mainTeacherName})` : "Me (Main Teacher)"}</option>
                          {others.map((t) => (
                            <option key={t.teacherUserId} value={t.teacherUserId}>
                              {t.teacherName}
                              {t.sections ? ` (${t.sections})` : ""}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className={`whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-bold ${s.cls}`}>
                          {isHod && q.status === "Own" ? "Main Teacher" : s.label}
                        </span>
                        {q.chosenByHod && (
                          <span className="ml-1 whitespace-nowrap rounded-full border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[10px] font-extrabold text-indigo-800 dark:border-indigo-800/50 dark:bg-indigo-950/40 dark:text-indigo-200">
                            HOD's choice
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 text-right">
                        {!isHod && q.status === "Submitted" && data.canAllocate && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setReturning({ allocationId: q.allocationId, questionNo: q.questionNo, comment: "" })}
                            className="whitespace-nowrap text-xs font-extrabold text-red-700 hover:underline dark:text-red-300"
                          >
                            Return
                          </button>
                        )}
                      </td>
                    </tr>
                    {q.status === "Returned" && q.returnComment && (
                      <tr>
                        <td colSpan={6} className="pb-2 text-xs text-red-700 dark:text-red-300">
                          {isHod ? "Main Teacher's comment" : "Your comment"}: {q.returnComment}
                        </td>
                      </tr>
                    )}
                    {returning?.allocationId === q.allocationId && (
                      <tr>
                        <td colSpan={6} className="pb-3">
                          <div className="flex flex-col gap-2 rounded-xl border border-red-200 bg-red-50/60 p-3 sm:flex-row sm:items-center dark:border-red-900/50 dark:bg-red-950/20">
                            <input
                              autoFocus
                              value={returning.comment}
                              onChange={(e) => setReturning((r) => ({ ...r, comment: e.target.value }))}
                              placeholder={`What should be fixed in ${q.questionNo}?`}
                              className="flex-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-sm dark:border-[#1b2c2e] dark:bg-[#122427] dark:text-white"
                            />
                            <div className="flex gap-2">
                              <button type="button" onClick={() => setReturning(null)} className="rounded-lg px-3 py-1.5 text-xs font-bold text-gray-600">
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={sendBack}
                                disabled={busy}
                                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-extrabold text-white disabled:opacity-50"
                              >
                                Return {q.questionNo}
                              </button>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {data.canAllocate && changed.length > 0 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={save}
            disabled={busy}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-extrabold text-white disabled:opacity-50"
          >
            Save allocation ({changed.length})
          </button>
        </div>
      )}
    </div>
  );
}
