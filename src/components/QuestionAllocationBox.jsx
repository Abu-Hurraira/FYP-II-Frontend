/**
 * "Question Allocation" (teacher-wise Mid / Final paper, plan form).
 *
 * Main Teacher: a "Question Allocation" button on the paper opens a box with
 *   - the paper type (Mid / Final) and total marks,
 *   - the number of questions,
 *   - for every question: its number, marks, which CLOs it covers and how much % (each CLO has 100% over all
 *     papers of this type, the same rule as the questions editor), and who writes it (the Main Teacher or
 *     another teacher of the same course).
 * "Allocate" saves it all and notifies the writers.
 *
 * Writers see the same box read-only (PlanTable) on their own Mid / Final page.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { getHodPaperPlan, getPaperPlan, returnPaperQuestion, saveHodPaperPlan, savePaperPlan } from "../api/examQuestionAllocationApi";
import { showAlert, showConfirm } from "../utils/dialogs";

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
};

const STATUS = {
  Own: { label: "Main Teacher", cls: "border-gray-200 bg-gray-50 text-gray-600" },
  Assigned: { label: "Writing", cls: "border-amber-300 bg-amber-50 text-amber-900" },
  Returned: { label: "Returned", cls: "border-red-300 bg-red-50 text-red-800" },
  Submitted: { label: "Submitted", cls: "border-emerald-300 bg-emerald-50 text-emerald-800" },
};

export function PlanStatusChip({ status }) {
  const s = STATUS[status] || STATUS.Own;
  return <span className={`whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-bold ${s.cls}`}>{s.label}</span>;
}

/** "CLO1 40% · CLO2 20%" */
const cloText = (clos) =>
  (clos || []).filter((c) => num(c.percentage) > 0).map((c) => `${c.cloCode} ${num(c.percentage)}%`).join(" · ") || "—";

/** Map { questionId: row } in the shape the questions editor uses to lock questions written by others. */
export function planToEditorMap(plan) {
  const map = {};
  (plan?.rows || []).forEach((r) => {
    map[r.questionId] = { ...r, allocatedToName: r.writerName, status: r.status };
  });
  return map;
}

/** Read-only box (what the writers see). */
export function PlanTable({ plan }) {
  if (!plan) return null;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-600">
        <span>
          <b>Paper type:</b> {plan.examType}
        </span>
        <span>
          <b>Questions:</b> {plan.rows.length}
        </span>
        <span>
          <b>Marks:</b> {num(plan.plannedMarks)}
          {plan.totalMarks ? ` / ${num(plan.totalMarks)}` : ""}
        </span>
        <span>
          <b>Main Teacher:</b> {plan.mainTeacherName}
        </span>
      </div>
      <div className="overflow-x-auto rounded-xl border border-gray-200">
        <table className="min-w-full text-sm">
          <thead className="bg-gray-50 text-left text-xs font-semibold text-gray-600">
            <tr>
              <th className="px-3 py-2">Question</th>
              <th className="px-3 py-2">Marks</th>
              <th className="px-3 py-2">CLOs to map (%)</th>
              <th className="px-3 py-2">Written by</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {plan.rows.map((r) => (
              <tr key={r.questionId} className={r.isMine ? "bg-emerald-50/70" : ""}>
                <td className="px-3 py-2 font-semibold text-gray-900">
                  {r.questionNo}
                  {r.isMine ? <span className="ml-2 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">YOU</span> : null}
                </td>
                <td className="px-3 py-2">{num(r.marks)}</td>
                <td className="px-3 py-2 text-xs text-gray-700">{cloText(r.clos)}</td>
                <td className="px-3 py-2 text-xs text-gray-700">{r.writerName}</td>
                <td className="px-3 py-2">
                  <PlanStatusChip status={r.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

let keySeed = 0;
const newKey = () => `n${++keySeed}`;

/** Turns the server box into editable rows. */
function toDraft(plan) {
  return (plan?.rows || []).map((r) => ({
    key: `q${r.questionId}`,
    questionId: r.questionId,
    questionNo: r.questionNo,
    marks: String(num(r.marks)),
    clos: Object.fromEntries((r.clos || []).map((c) => [c.cloId, String(num(c.percentage))])),
    writer: r.allocatedToUserId ? String(r.allocatedToUserId) : "",
    status: r.status,
    allocationId: r.allocationId,
    returnComment: r.returnComment,
    lockedByParts: r.lockedByParts,
    hasStudentMarks: r.hasStudentMarks,
    chosenByHod: r.chosenByHod,
    writerName: r.writerName,
  }));
}

/** The editable box (modal) for the Main Teacher, or for the HOD (hod=true; teacherUserId is then the HOD's id). */
function PlanModal({ plan, teacherUserId, hod = false, onClose, onSaved }) {
  const [rows, setRows] = useState(() => toDraft(plan));
  const [busy, setBusy] = useState(false);
  const [returning, setReturning] = useState(null); // { allocationId, questionNo, comment }
  const editable = Boolean(plan.canEdit);
  const clos = plan.clos || [];
  const others = (plan.teachers || []).filter((t) => !t.isMainTeacher);

  useEffect(() => setRows(toDraft(plan)), [plan]);

  const setRow = (key, patch) => setRows((list) => list.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const setClo = (key, cloId, value) =>
    setRows((list) => list.map((r) => (r.key === key ? { ...r, clos: { ...r.clos, [cloId]: value } } : r)));

  // "Number of questions": adds empty rows at the end or removes the last ones.
  const setCount = async (value) => {
    const n = Math.max(1, Math.min(30, Math.floor(Number(value) || 0)));
    if (n === rows.length) return;
    if (n > rows.length) {
      const extra = [];
      for (let i = rows.length; i < n; i++) {
        let no = `Q${i + 1}`;
        while (rows.some((r) => r.questionNo.toLowerCase() === no.toLowerCase()) || extra.some((r) => r.questionNo === no)) no = `${no}'`;
        extra.push({ key: newKey(), questionId: null, questionNo: no, marks: "", clos: {}, writer: "", status: "Own" });
      }
      setRows([...rows, ...extra]);
      return;
    }
    const cut = rows.slice(n);
    if (cut.some((r) => r.questionId) && !(await showConfirm("Remove questions", `Remove ${cut.map((r) => r.questionNo).join(", ")} from the paper when you press Allocate?`))) {
      return;
    }
    setRows(rows.slice(0, n));
  };

  const removeRow = async (row) => {
    if (row.questionId && !(await showConfirm("Remove question", `Remove ${row.questionNo} from the paper when you press Allocate?`))) return;
    setRows((list) => list.filter((r) => r.key !== row.key));
  };

  // Totals for the checks shown at the bottom.
  const marksSum = num(rows.reduce((s, r) => s + (Number(r.marks) || 0), 0));
  const cloUse = useMemo(() => {
    const out = {};
    clos.forEach((c) => {
      const here = num(rows.reduce((s, r) => s + (Number(r.clos[c.cloId]) || 0), 0));
      out[c.cloId] = { here, left: num(c.availablePercent - here) };
    });
    return out;
  }, [rows, clos]);
  const total = num(plan.totalMarks);

  const problems = [];
  rows.forEach((r) => {
    if (!r.questionNo.trim()) problems.push("Every question needs a number.");
    if (!(Number(r.marks) > 0)) problems.push(`Give ${r.questionNo || "a question"} marks.`);
    if (!clos.some((c) => Number(r.clos[c.cloId]) > 0)) problems.push(`Choose a CLO % for ${r.questionNo || "a question"}.`);
  });
  const nos = rows.map((r) => r.questionNo.trim().toLowerCase());
  if (new Set(nos).size !== nos.length) problems.push("Two questions have the same number.");
  if (total > 0 && marksSum > total + 0.01) problems.push(`Marks add up to ${marksSum}, more than the paper's ${total}.`);
  clos.forEach((c) => {
    if (cloUse[c.cloId].left < -0.01) problems.push(`${c.cloCode} is over 100% (only ${num(c.availablePercent)}% is free for this paper).`);
  });

  const allocate = async () => {
    if (problems.length) {
      showAlert("Check the box", problems[0]);
      return;
    }
    try {
      setBusy(true);
      const saved = await (hod ? saveHodPaperPlan : savePaperPlan)(
        plan.assessmentId,
        teacherUserId,
        rows.map((r) => ({
          questionId: r.questionId || null,
          questionNo: r.questionNo.trim(),
          marks: Number(r.marks) || 0,
          clos: clos.filter((c) => Number(r.clos[c.cloId]) > 0).map((c) => ({ cloId: c.cloId, percentage: Number(r.clos[c.cloId]) })),
          allocatedToUserId: r.writer ? Number(r.writer) : null,
        }))
      );
      const given = (saved.rows || []).filter((r) => r.allocationId).length;
      showAlert(
        "Allocated",
        hod
          ? `Saved. ${given} question(s) are with other teachers; the rest are written by the Main Teacher. They were notified.`
          : given > 0
            ? `Saved. ${given} question(s) are with other teachers; they were notified.`
            : "Saved. You write all the questions yourself."
      );
      onSaved?.(saved);
    } catch (err) {
      showAlert("Could not allocate", err.message);
    } finally {
      setBusy(false);
    }
  };

  const sendBack = async () => {
    if (!returning?.comment?.trim()) {
      showAlert("Return question", "Write what should be fixed.");
      return;
    }
    try {
      setBusy(true);
      await returnPaperQuestion(returning.allocationId, teacherUserId, returning.comment.trim());
      setReturning(null);
      onSaved?.(await getPaperPlan(plan.assessmentId, teacherUserId), { keepOpen: true });
    } catch (err) {
      showAlert("Could not return", err.message);
    } finally {
      setBusy(false);
    }
  };

  const inputCls = "w-full rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm disabled:bg-gray-50 disabled:text-gray-500";

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-black/40 p-0 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label="Question Allocation">
      <div className="flex max-h-full w-full max-w-6xl flex-col overflow-hidden bg-white shadow-xl sm:rounded-2xl">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Question Allocation</h2>
            <p className="text-xs text-gray-500">
              {plan.courseCode} {plan.courseTitle} · {plan.sectionName} · {plan.sessionTitle}
              {hod ? ` · Main Teacher: ${plan.mainTeacherName}` : ""}
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg px-3 py-1.5 text-sm font-semibold text-gray-600" aria-label="Close">
            ✕
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {!editable && plan.lockedReason ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{plan.lockedReason}</p>
          ) : null}

          {/* Paper type, marks, number of questions */}
          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <p className="text-xs font-semibold text-gray-500">Paper type</p>
              <p className="mt-1 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm font-semibold text-gray-900">{plan.examType}</p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500">Paper</p>
              <p className="mt-1 truncate rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-900" title={plan.paperTitle}>
                {plan.paperTitle}
              </p>
            </div>
            <div>
              <p className="text-xs font-semibold text-gray-500">Total marks of the paper</p>
              <p className="mt-1 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm font-semibold text-gray-900">{total || "—"}</p>
            </div>
            <label className="block">
              <span className="text-xs font-semibold text-gray-500">Total questions</span>
              <input
                type="number"
                min="1"
                max="30"
                value={rows.length}
                disabled={!editable || busy}
                onChange={(e) => setCount(e.target.value)}
                className={`mt-1 ${inputCls} py-2`}
              />
            </label>
          </div>

          {/* CLO budget */}
          {clos.length === 0 ? (
            <p className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              No CLO is approved for {plan.examType} papers of this course yet (CLO–assessment mapping). Ask the HOD to approve it first.
            </p>
          ) : (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
              <p className="text-xs font-semibold text-emerald-900">
                CLO coverage — each CLO can use 100% over all {plan.examType} papers. Free for this paper / used in this box:
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {clos.map((c) => {
                  const u = cloUse[c.cloId];
                  return (
                    <span
                      key={c.cloId}
                      title={`${c.cloDescription}\nOther ${plan.examType} papers: ${num(c.usedOnOtherPapers)}%`}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                        u.left < -0.01 ? "border-red-300 bg-red-50 text-red-700" : u.left < 0.01 ? "border-gray-200 bg-gray-100 text-gray-600" : "border-emerald-300 bg-white text-emerald-800"
                      }`}
                    >
                      {c.cloCode}: {u.here}% of {num(c.availablePercent)}% · {u.left}% left
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {/* Questions */}
          <div className="overflow-x-auto rounded-xl border border-gray-200">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs font-semibold text-gray-600">
                <tr>
                  <th className="px-2 py-2">Question no</th>
                  <th className="px-2 py-2">Marks</th>
                  {clos.map((c) => (
                    <th key={c.cloId} className="px-2 py-2 text-center" title={c.cloDescription}>
                      {c.cloCode} %
                    </th>
                  ))}
                  <th className="px-2 py-2">Teacher (same course)</th>
                  <th className="px-2 py-2">Status</th>
                  <th className="px-2 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {rows.map((r) => {
                  const fixed = r.lockedByParts || r.hasStudentMarks;
                  const submittedByOther = r.status === "Submitted" && r.writer;
                  const writerLocked = !editable || (!hod && r.chosenByHod) || submittedByOther;
                  return (
                    <React.Fragment key={r.key}>
                      <tr className="align-top">
                        <td className="px-2 py-2">
                          <input
                            value={r.questionNo}
                            disabled={!editable || busy || r.lockedByParts}
                            onChange={(e) => setRow(r.key, { questionNo: e.target.value })}
                            className={`${inputCls} w-20`}
                            aria-label="Question number"
                          />
                        </td>
                        <td className="px-2 py-2">
                          <input
                            type="number"
                            min="0.5"
                            step="0.5"
                            value={r.marks}
                            disabled={!editable || busy || fixed}
                            onChange={(e) => setRow(r.key, { marks: e.target.value })}
                            className={`${inputCls} w-20`}
                            aria-label={`Marks of ${r.questionNo}`}
                          />
                        </td>
                        {clos.map((c) => (
                          <td key={c.cloId} className="px-2 py-2">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="1"
                              value={r.clos[c.cloId] ?? ""}
                              placeholder="0"
                              disabled={!editable || busy || fixed}
                              onChange={(e) => setClo(r.key, c.cloId, e.target.value)}
                              className={`${inputCls} w-16 text-center`}
                              aria-label={`${c.cloCode} % of ${r.questionNo}`}
                            />
                          </td>
                        ))}
                        <td className="px-2 py-2">
                          <select
                            value={r.writer}
                            disabled={writerLocked || busy}
                            onChange={(e) => setRow(r.key, { writer: e.target.value })}
                            className={`${inputCls} min-w-[11rem]`}
                            title={
                              r.chosenByHod && !hod
                                ? "The HOD chose this teacher; only the HOD can change it"
                                : submittedByOther
                                  ? hod
                                    ? "Already submitted. The Main Teacher must return it before it can go to someone else"
                                    : "Return the question first to give it to someone else"
                                  : ""
                            }
                          >
                            <option value="">{hod ? `Main Teacher (${plan.mainTeacherName})` : "Me (Main Teacher)"}</option>
                            {others.map((t) => (
                              <option key={t.teacherUserId} value={t.teacherUserId}>
                                {t.teacherName}
                                {t.sections ? ` (${t.sections})` : ""}
                              </option>
                            ))}
                          </select>
                          {r.chosenByHod ? <p className="mt-1 text-[11px] text-gray-500">{hod ? "Chosen by you (HOD)" : "Chosen by the HOD"}</p> : null}
                        </td>
                        <td className="px-2 py-2">
                          {r.questionId ? <PlanStatusChip status={r.status} /> : <span className="text-[11px] text-gray-400">new</span>}
                        </td>
                        <td className="px-2 py-2 text-right">
                          {submittedByOther && editable && !hod ? (
                            <button
                              type="button"
                              onClick={() => setReturning({ allocationId: r.allocationId, questionNo: r.questionNo, comment: "" })}
                              className="rounded-lg border border-red-200 px-2 py-1 text-xs font-semibold text-red-700"
                            >
                              Return
                            </button>
                          ) : null}
                          {editable && rows.length > 1 ? (
                            <button type="button" onClick={() => removeRow(r)} className="ml-1 rounded-lg px-2 py-1 text-xs font-semibold text-gray-500" aria-label={`Remove ${r.questionNo}`}>
                              ✕
                            </button>
                          ) : null}
                        </td>
                      </tr>
                      {fixed || (r.status === "Returned" && r.returnComment) ? (
                        <tr>
                          <td colSpan={clos.length + 5} className="px-2 pb-2 text-[11px] text-gray-500">
                            {r.lockedByParts ? `${r.questionNo} is split into parts by its writer, so its marks and CLOs come from the parts. ` : ""}
                            {r.hasStudentMarks ? `Student marks are entered on ${r.questionNo}, so its marks and CLOs are fixed. ` : ""}
                            {r.status === "Returned" && r.returnComment ? `Returned: ${r.returnComment}` : ""}
                          </td>
                        </tr>
                      ) : null}
                      {returning?.allocationId === r.allocationId && r.allocationId ? (
                        <tr>
                          <td colSpan={clos.length + 5} className="bg-red-50/60 px-2 py-2">
                            <textarea
                              rows={2}
                              value={returning.comment}
                              onChange={(e) => setReturning((x) => ({ ...x, comment: e.target.value }))}
                              placeholder={`What should be fixed in ${r.questionNo}?`}
                              className="w-full rounded-lg border border-red-200 p-2 text-sm"
                            />
                            <div className="mt-1 flex justify-end gap-2">
                              <button type="button" onClick={() => setReturning(null)} className="rounded-lg px-3 py-1 text-xs font-semibold text-gray-600">
                                Cancel
                              </button>
                              <button type="button" onClick={sendBack} disabled={busy} className="rounded-lg border border-red-300 px-3 py-1 text-xs font-semibold text-red-700">
                                Return {r.questionNo}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ) : null}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          {editable ? (
            <button
              type="button"
              onClick={() => setCount(rows.length + 1)}
              disabled={busy}
              className="rounded-lg border border-emerald-300 px-3 py-1.5 text-xs font-semibold text-emerald-800"
            >
              + Add question
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 px-5 py-3">
          <p className={`text-xs font-semibold ${problems.length ? "text-red-700" : "text-emerald-700"}`}>
            Marks {marksSum}
            {total ? ` / ${total}` : ""} · {problems.length ? problems[0] : "Ready to allocate"}
          </p>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700">
              {editable ? "Cancel" : "Close"}
            </button>
            {editable ? (
              <button
                type="button"
                onClick={allocate}
                disabled={busy || clos.length === 0}
                className="rounded-xl bg-emerald-700 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {busy ? "Saving…" : "Allocate"}
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Main Teacher, on the open Mid / Final paper: the "Question Allocation" button (+ a short summary).
 * mode="hod": the same card and box for the HOD (teacherUserId = the HOD's id).
 * onRowsChange gets { questionId: row } so the questions editor can lock the questions others write.
 * onSaved is called after "Allocate" (reload the paper).
 */
export default function QuestionAllocationLauncher({ assessmentId, teacherUserId, mode, refreshKey, onRowsChange, onSaved }) {
  const hod = mode === "hod";
  const [plan, setPlan] = useState(null);
  const [open, setOpen] = useState(false);

  const apply = useCallback(
    (p) => {
      setPlan(p);
      onRowsChange?.(planToEditorMap(p));
    },
    [onRowsChange]
  );

  useEffect(() => {
    if (!assessmentId || !teacherUserId) return undefined;
    let alive = true;
    (hod ? getHodPaperPlan : getPaperPlan)(assessmentId, teacherUserId)
      .then((p) => alive && apply(p))
      .catch((err) => {
        if (!alive) return;
        setPlan(null);
        if (hod) showAlert("Question Allocation", err.message);
      });
    return () => {
      alive = false;
    };
  }, [assessmentId, teacherUserId, hod, refreshKey, apply]);

  if (!plan) return null;
  const given = plan.rows.filter((r) => r.allocationId);

  return (
    <div className="rounded-2xl border border-indigo-200 bg-white p-4 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-gray-900">Question Allocation</h3>
          <p className="text-xs text-gray-500">
            {plan.rows.length === 0
              ? hod
                ? `No questions yet. Optional: plan them here (marks and CLO %) and choose who writes each one. Otherwise ${plan.mainTeacherName} (Main Teacher) does it.`
                : "Optional. Plan the questions (marks and CLO %) and give some of them to other teachers of this course."
              : `${plan.rows.length} question(s) · ${num(plan.plannedMarks)}${plan.totalMarks ? ` / ${num(plan.totalMarks)}` : ""} marks · ${
                  given.length
                } with other teachers${given.length ? ` (${plan.submittedCount} submitted)` : ""}`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-xl bg-indigo-700 px-4 py-2 text-sm font-semibold text-white"
        >
          Question Allocation
        </button>
      </div>
      {hod && plan.rows.length > 0 ? (
        <div className="mt-3">
          <PlanTable plan={plan} />
        </div>
      ) : null}
      {!hod && given.length > 0 ? (
        <div className="mt-2 flex flex-wrap gap-2">
          {given.map((r) => (
            <span key={r.questionId} className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2 py-1 text-xs text-gray-700">
              {r.questionNo} · {r.writerName} <PlanStatusChip status={r.status} />
            </span>
          ))}
        </div>
      ) : null}
      {open ? (
        <PlanModal
          plan={plan}
          teacherUserId={teacherUserId}
          hod={hod}
          onClose={() => setOpen(false)}
          onSaved={(saved, opts) => {
            apply(saved);
            if (!opts?.keepOpen) setOpen(false);
            onSaved?.(saved);
          }}
        />
      ) : null}
    </div>
  );
}
