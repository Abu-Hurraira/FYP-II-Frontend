/**
 * Editor for one Mid / Final question that a Main Teacher gave to this teacher (teacher-wise question paper).
 * The teacher writes the question (optionally in parts a, b, c ...), maps the planned CLOs, saves drafts and
 * submits it to the Main Teacher. Marks and the CLO % of the question are set by the Main Teacher in the
 * "Question Allocation" box. With parts, the teacher decides which part covers which CLO (each CLO's total
 * must stay as planned); without a choice the CLOs are shared over the parts by their marks.
 */
import React, { useEffect, useState } from "react";
import { getPaperTask, savePaperTask, submitPaperTask } from "../api/examQuestionAllocationApi";
import theme from "../styles/theme";
import { showAlert, showConfirm } from "../utils/dialogs";

const STATUS = {
  Assigned: { label: "To write", cls: "border-amber-300 bg-amber-50 text-amber-900" },
  Returned: { label: "Returned", cls: "border-red-300 bg-red-50 text-red-800" },
  Submitted: { label: "Submitted", cls: "border-emerald-300 bg-emerald-50 text-emerald-800" },
};

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
};

export function TaskStatusChip({ status }) {
  const s = STATUS[status] || STATUS.Assigned;
  return <span className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${s.cls}`}>{s.label}</span>;
}

/** Shares the planned CLO % over the parts by their marks (what the server does when nothing is chosen). */
function splitByMarks(plan, parts) {
  const total = parts.reduce((s, p) => s + (Number(p.marks) || 0), 0);
  const given = Object.fromEntries(plan.map((c) => [c.cloId, 0]));
  return parts.map((p, i) => {
    const clos = {};
    plan.forEach((c) => {
      const share =
        i === parts.length - 1 ? num(c.percentage - given[c.cloId]) : total > 0 ? num((c.percentage * (Number(p.marks) || 0)) / total) : 0;
      given[c.cloId] += share;
      clos[c.cloId] = String(share);
    });
    return clos;
  });
}

export default function PaperTaskEditor({ allocationId, teacherUserId, onChanged, compact = false }) {
  const [task, setTask] = useState(null);
  const [text, setText] = useState("");
  const [parts, setParts] = useState([]);
  const [mapOwn, setMapOwn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);

  // Fills the form from the server copy.
  const apply = (data) => {
    setTask(data);
    setText(data?.questionText || "");
    setParts(
      (data?.parts || []).map((p) => ({
        questionText: p.questionText || "",
        marks: String(num(p.marks)),
        clos: Object.fromEntries((p.clos || []).map((c) => [c.cloId, String(num(c.percentage))])),
      }))
    );
    setMapOwn((data?.parts || []).length > 0);
    setDirty(false);
  };

  useEffect(() => {
    let cancelled = false;
    setTask(null);
    getPaperTask(allocationId, teacherUserId)
      .then((data) => !cancelled && apply(data))
      .catch((err) => !cancelled && showAlert("Paper question", err.message));
    return () => {
      cancelled = true;
    };
  }, [allocationId, teacherUserId]);

  if (!task) {
    return (
      <div className="flex justify-center py-10">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-transparent" style={{ borderTopColor: theme.colors.primary }} />
      </div>
    );
  }

  const plan = task.clos || [];
  const total = num(task.marks);
  const partSum = num(parts.reduce((s, p) => s + (Number(p.marks) || 0), 0));
  const editable = Boolean(task.canEdit);
  const letter = (i) => `${task.questionNo}${String.fromCharCode(97 + i)}`;

  const change = (fn) => {
    fn();
    setDirty(true);
  };

  // Adds a part (the first time: two parts, splitting the marks).
  const addPart = () =>
    change(() =>
      setParts((list) => {
        if (list.length === 0) {
          const first = Math.ceil(total / 2);
          const next = [
            { questionText: text, marks: String(first), clos: {} },
            { questionText: "", marks: String(num(total - first)), clos: {} },
          ];
          const shares = splitByMarks(plan, next);
          return next.map((p, i) => ({ ...p, clos: shares[i] }));
        }
        return [...list, { questionText: "", marks: "", clos: {} }];
      })
    );

  const removePart = (i) =>
    change(() =>
      setParts((list) => {
        const next = list.filter((_, idx) => idx !== i);
        if (next.length === 1) {
          setText((cur) => [cur, next[0].questionText].filter((x) => x && x.trim()).join("\n"));
          return [];
        }
        return next;
      })
    );

  const setPart = (i, patch) => change(() => setParts((list) => list.map((x, idx) => (idx === i ? { ...x, ...patch } : x))));
  const setPartClo = (i, cloId, value) =>
    change(() => setParts((list) => list.map((x, idx) => (idx === i ? { ...x, clos: { ...x.clos, [cloId]: value } } : x))));

  const cloGiven = (cloId) => num(parts.reduce((s, p) => s + (Number(p.clos?.[cloId]) || 0), 0));
  const cloProblem =
    parts.length > 0 && mapOwn
      ? plan.find((c) => Math.abs(cloGiven(c.cloId) - num(c.percentage)) > 0.01) ||
        (parts.some((p) => !plan.some((c) => Number(p.clos?.[c.cloId]) > 0)) ? { noClo: true } : null)
      : null;

  const payloadParts = () =>
    parts.map((p) => ({
      questionText: p.questionText,
      marks: Number(p.marks) || 0,
      clos: mapOwn ? plan.filter((c) => Number(p.clos?.[c.cloId]) > 0).map((c) => ({ cloId: c.cloId, percentage: Number(p.clos[c.cloId]) })) : null,
    }));

  // Saves the draft.
  const save = async () => {
    if (parts.length > 0 && Math.abs(partSum - total) > 0.01) {
      showAlert("Marks do not match", `The parts add up to ${partSum}. They must add up to ${total}.`);
      return false;
    }
    if (cloProblem) {
      showAlert(
        "CLO mapping",
        cloProblem.noClo
          ? "Map at least one CLO on every part."
          : `${cloProblem.cloCode} adds up to ${cloGiven(cloProblem.cloId)}% over the parts. It must be ${num(cloProblem.percentage)}%.`
      );
      return false;
    }
    try {
      setBusy(true);
      apply(await savePaperTask(allocationId, teacherUserId, text, payloadParts()));
      onChanged?.();
      return true;
    } catch (err) {
      showAlert("Could not save", err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  // Saves, then sends the question to the Main Teacher.
  const submit = async () => {
    if (!(await showConfirm("Submit to Main Teacher", `Send ${task.questionNo} to ${task.mainTeacherName}? You cannot change it after this unless they return it.`))) {
      return;
    }
    if (dirty && !(await save())) return;
    try {
      setBusy(true);
      apply(await submitPaperTask(allocationId, teacherUserId));
      showAlert("Submitted", `${task.questionNo} was sent to ${task.mainTeacherName}. It is now in their ${task.examType} paper.`);
      onChanged?.();
    } catch (err) {
      showAlert("Could not submit", err.message);
    } finally {
      setBusy(false);
    }
  };

  const inputCls =
    "w-full rounded-xl border border-gray-200 bg-white p-2.5 text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-gray-50 disabled:text-gray-600";

  return (
    <div className={compact ? "space-y-3" : "space-y-4"}>
      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-base font-semibold text-gray-900">
              {task.questionNo} · {total} marks
            </p>
            <p className="text-xs text-gray-500">
              {task.courseCode} {task.courseTitle} · {task.examType} paper · Main Teacher: {task.mainTeacherName}
            </p>
          </div>
          <TaskStatusChip status={task.status} />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {plan.map((c) => (
            <span key={c.cloId} title={c.cloDescription} className="rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-800">
              {c.cloCode} · {num(c.percentage)}% to map
            </span>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-gray-500">
          Marks and CLO % are set by the Main Teacher in the Question Allocation box.
          {parts.length === 0 ? " As one question, these CLOs are mapped on it as they are." : ""}
        </p>
      </div>

      {task.status === "Returned" && task.returnComment && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <b>Returned by {task.mainTeacherName}:</b> {task.returnComment}
        </div>
      )}
      {!editable && task.lockedReason && (
        <div className="rounded-2xl border border-gray-200 bg-gray-50 p-4 text-sm font-medium text-gray-700">{task.lockedReason}</div>
      )}

      <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-card">
        <label className="block text-xs font-semibold uppercase tracking-wide text-gray-500">{parts.length > 0 ? "Question stem (optional)" : "Question"}</label>
        <textarea
          rows={parts.length > 0 ? 2 : 4}
          value={text}
          disabled={!editable || busy}
          onChange={(e) => change(() => setText(e.target.value))}
          placeholder={parts.length > 0 ? "Common text above the parts (optional)" : "Write the question"}
          className={inputCls}
        />

        {parts.length > 0 ? (
          <label className="flex items-center gap-2 text-xs font-semibold text-gray-700">
            <input
              type="checkbox"
              checked={mapOwn}
              disabled={!editable || busy}
              onChange={(e) =>
                change(() => {
                  setMapOwn(e.target.checked);
                  if (e.target.checked) {
                    const shares = splitByMarks(plan, parts);
                    setParts((list) => list.map((p, i) => ({ ...p, clos: Object.keys(p.clos || {}).length ? p.clos : shares[i] })));
                  }
                })
              }
            />
            Map CLOs on each part myself (otherwise they are shared by marks)
          </label>
        ) : null}

        {parts.map((p, i) => (
          <div key={i} className="rounded-xl border border-gray-100 bg-gray-50/70 p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-gray-900">{letter(i)}</span>
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={p.marks}
                  disabled={!editable || busy}
                  onChange={(e) => setPart(i, { marks: e.target.value })}
                  className="w-20 rounded-lg border border-gray-200 bg-white px-2 py-1 text-sm font-bold text-gray-900"
                  aria-label={`Marks of ${letter(i)}`}
                />
                <span className="text-xs font-semibold text-gray-500">marks</span>
                {editable && (
                  <button type="button" onClick={() => removePart(i)} className="text-xs font-semibold text-red-600 hover:underline">
                    Remove
                  </button>
                )}
              </div>
            </div>
            <textarea
              rows={2}
              value={p.questionText}
              disabled={!editable || busy}
              onChange={(e) => setPart(i, { questionText: e.target.value })}
              placeholder={`Write part ${letter(i)}`}
              className={inputCls}
            />
            {mapOwn ? (
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-semibold text-gray-500">CLOs of {letter(i)}:</span>
                {plan.map((c) => (
                  <label key={c.cloId} className="inline-flex items-center gap-1 text-xs text-gray-700">
                    {c.cloCode}
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={p.clos?.[c.cloId] ?? ""}
                      placeholder="0"
                      disabled={!editable || busy}
                      onChange={(e) => setPartClo(i, c.cloId, e.target.value)}
                      className="w-16 rounded-lg border border-gray-200 bg-white px-1.5 py-1 text-center text-xs"
                      aria-label={`${c.cloCode} % on ${letter(i)}`}
                    />
                    %
                  </label>
                ))}
              </div>
            ) : null}
          </div>
        ))}

        {parts.length > 0 && mapOwn ? (
          <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
            {plan.map((c) => {
              const g = cloGiven(c.cloId);
              const ok = Math.abs(g - num(c.percentage)) <= 0.01;
              return (
                <span key={c.cloId} className={ok ? "text-emerald-700" : "text-red-600"}>
                  {c.cloCode}: {g}% / {num(c.percentage)}%
                </span>
              );
            })}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            {editable && (
              <button
                type="button"
                onClick={addPart}
                disabled={busy}
                className="rounded-lg border border-emerald-300 bg-white px-3 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
              >
                + Add part
              </button>
            )}
            {parts.length > 0 && (
              <span className={`text-xs font-bold ${Math.abs(partSum - total) > 0.01 ? "text-red-600" : "text-emerald-700"}`}>
                Parts: {partSum} / {total} marks
              </span>
            )}
          </div>
          {editable && (
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={save}
                disabled={busy || !dirty}
                className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-50"
              >
                Save
              </button>
              <button
                type="button"
                onClick={submit}
                disabled={busy}
                className="rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                style={{ backgroundColor: theme.colors.primary }}
              >
                Submit to Main Teacher
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
