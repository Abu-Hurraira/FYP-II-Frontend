/**
 * Small, optional panels for the Teacher Requests features. Each one hides itself when the feature is not in use,
 * so the existing pages look exactly as before.
 *   AttendanceLockBar     – attendance page: "last X days only" + Request unlock          (task 1)
 *   WeightageCheckPanel   – result page: does the mark split add up to 100%?            (task 2)
 *   DeadlineExtensionCard – folder page: deadline, extra days, Request extra days        (task 4)
 *   ReopenFolderButton    – HOD submitted folders: re-open an APPROVED folder + reason   (task 7)
 *   FeatureToggle         – the on/off button used to show the Weightage Check
 */
import React, { useCallback, useEffect, useState } from "react";
import {
  getAttendanceLock,
  getSectionDeadline,
  getSectionRequests,
  createTeacherRequest,
  cancelTeacherRequest,
  reopenApprovedFolder,
} from "../api/teacherRequestsApi";
import { showAlert, showConfirm } from "../utils/dialogs";

const fmtDate = (v) =>
  v ? new Date(String(v).length <= 10 ? `${v}T00:00:00` : v).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : "–";

/** A filled button that the app's global button styles do not change. */
export function SolidButton({ color = "#15803d", children, disabled, onClick, testId, small = false }) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      disabled={disabled}
      style={{ backgroundColor: color, borderColor: color, color: "#ffffff" }}
      className={`inline-flex items-center justify-center gap-2 rounded-xl border font-bold shadow-sm transition hover:opacity-90 disabled:opacity-50 ${
        small ? "px-3 py-1.5 text-xs" : "px-4 py-2 text-sm"
      }`}
    >
      {children}
    </button>
  );
}

/** Generic on/off button (same look as the other "Insights" buttons). */
export function FeatureToggle({ on, onChange, label, title }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      aria-pressed={on}
      title={title}
      style={on ? { backgroundColor: "#059669", borderColor: "#059669", color: "#ffffff" } : undefined}
      className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold transition ${
        on ? "shadow-sm" : "border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-[#0c181a] dark:text-emerald-300"
      }`}
    >
      <span className="relative inline-block h-4 w-7 rounded-full" style={{ backgroundColor: on ? "rgba(255,255,255,0.45)" : "#a7f3d0" }}>
        <span
          className={`absolute top-0.5 h-3 w-3 rounded-full shadow transition-all ${on ? "left-3.5" : "left-0.5"}`}
          style={{ backgroundColor: on ? "#ffffff" : "#059669" }}
        />
      </span>
      {on ? `${label}: ON` : label}
    </button>
  );
}

/** Simple modal with a title, body and Send / Cancel. */
function Dialog({ title, children, onClose, onSubmit, submitText = "Send", busy, testId }) {
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4" data-testid={testId}>
      <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl dark:bg-[#0c181a]">
        <h3 className="text-base font-black text-gray-900 dark:text-white">{title}</h3>
        <div className="mt-3 space-y-3">{children}</div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 dark:border-gray-700 dark:text-gray-300"
          >
            Cancel
          </button>
          <SolidButton color="#15803d" onClick={onSubmit} disabled={busy} testId={testId ? `${testId}-submit` : undefined}>
            {busy ? "Please wait…" : submitText}
          </SolidButton>
        </div>
      </div>
    </div>
  );
}

const inputCls =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-[#071113] dark:text-white";

/** Reason + days form used by both request types. */
function RequestDialog({ title, help, maxDays, defaultDays, onClose, onSend, testId }) {
  const [days, setDays] = useState(String(defaultDays));
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    const d = Number(days);
    if (!Number.isInteger(d) || d < 1 || d > maxDays) return showAlert("Check days", `Days must be between 1 and ${maxDays}.`);
    if (reason.trim().length < 5) return showAlert("Reason needed", "Please write a short reason for the HOD.");
    try {
      setBusy(true);
      await onSend(d, reason.trim());
    } finally {
      setBusy(false);
    }
  };
  return (
    <Dialog title={title} onClose={onClose} onSubmit={submit} busy={busy} submitText="Send to HOD" testId={testId}>
      {help ? <p className="text-xs text-gray-600 dark:text-gray-400">{help}</p> : null}
      <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">
        Days (1–{maxDays})
        <input data-testid={testId ? `${testId}-days` : undefined} type="number" min={1} max={maxDays} value={days} onChange={(e) => setDays(e.target.value)} className={`mt-1 ${inputCls}`} />
      </label>
      <label className="block text-xs font-bold text-gray-700 dark:text-gray-300">
        Reason
        <textarea data-testid={testId ? `${testId}-reason` : undefined} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} className={`mt-1 ${inputCls}`} placeholder="Why do you need this?" />
      </label>
    </Dialog>
  );
}

const statusChip = (s) =>
  ({
    Pending: "bg-amber-100 text-amber-800",
    Approved: "bg-emerald-100 text-emerald-800",
    Rejected: "bg-red-100 text-red-800",
    Cancelled: "bg-gray-200 text-gray-700",
  })[s] || "bg-gray-100 text-gray-700";

export function StatusChip({ status }) {
  return <span className={`rounded-full px-2 py-0.5 text-[11px] font-black ${statusChip(status)}`}>{status}</span>;
}

// ---------------------------------------------------------------- task 1

/**
 * Attendance page bar. Shows nothing when the HOD did not turn the limit on.
 * reloadKey: change it (e.g. after a save error) to load the state again.
 */
export function AttendanceLockBar({ offeredCourseId, canRequest = true, reloadKey }) {
  const [info, setInfo] = useState(null);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    if (!offeredCourseId) return setInfo(null);
    try {
      setInfo(await getAttendanceLock(offeredCourseId));
    } catch {
      setInfo(null);
    }
  }, [offeredCourseId]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  if (!info?.enabled) return null;

  if (info.exempt) {
    return (
      <div data-testid="att-lock-bar" className="mt-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs sm:text-sm text-blue-900 dark:border-blue-900/40 dark:bg-blue-950/40 dark:text-blue-200">
        Attendance edit limit is ON for teachers: only the last <strong>{info.editDays}</strong> day(s). You are not limited.
      </div>
    );
  }

  if (info.isUnlocked) {
    return (
      <div data-testid="att-lock-bar" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm text-emerald-900 dark:border-emerald-900/40 dark:bg-emerald-950/40 dark:text-emerald-200">
        The HOD unlocked old attendance until <strong>{fmtDate(info.unlockedUntil)}</strong>. You can change any date until then.
      </div>
    );
  }

  const send = async (days, reason) => {
    try {
      await createTeacherRequest(offeredCourseId, { requestType: "AttendanceUnlock", days, reason });
      setOpen(false);
      showAlert("Sent", "Your unlock request was sent to the HOD.");
      load();
    } catch (e) {
      showAlert("Request", e.message);
    }
  };

  const cancel = async () => {
    if (!(await showConfirm("Cancel request", "Cancel your pending unlock request?"))) return;
    try {
      await cancelTeacherRequest(info.pendingRequestId);
      load();
    } catch (e) {
      showAlert("Request", e.message);
    }
  };

  return (
    <div data-testid="att-lock-bar" className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/40 dark:text-amber-200">
      <span>
        🔒 You can change attendance of the last <strong>{info.editDays}</strong> day(s) only. Dates before{" "}
        <strong>{fmtDate(info.lockedBefore)}</strong> are locked by the HOD rule.
      </span>
      {info.pendingRequestId ? (
        <span className="flex items-center gap-2">
          <StatusChip status="Pending" /> Unlock request sent
          {canRequest ? (
            <button type="button" onClick={cancel} className="underline">
              Cancel
            </button>
          ) : null}
        </span>
      ) : canRequest ? (
        <SolidButton color="#b45309" small onClick={() => setOpen(true)} testId="att-unlock-btn">
          Request unlock
        </SolidButton>
      ) : null}
      {open ? (
        <RequestDialog
          title="Ask the HOD to unlock old attendance"
          help="If the HOD approves, you can change any date for the number of days below."
          maxDays={14}
          defaultDays={2}
          onClose={() => setOpen(false)}
          onSend={send}
          testId="att-unlock-dialog"
        />
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------- task 2

const pct = (part, total) => (total > 0 ? Math.round((Number(part || 0) / Number(total)) * 10000) / 100 : 0);
const n = (v) => {
  const x = Number(v ?? 0);
  return Number.isInteger(x) ? String(x) : x.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
};

/** Result page: shows how the marks split into 100%, and if every part is complete. */
export function WeightageCheckPanel({ readiness }) {
  if (!readiness) return null;
  const r = readiness;
  const fixed = r.scheme?.fixed ?? r.scheme?.Fixed ?? {};
  const total = Number(fixed.totalMarks ?? 0);
  const hasLab = Boolean(r.hasLab);
  const parts = [
    ["Homework", fixed.homeworkMarks],
    ["Mid", fixed.midMarks],
    ...(hasLab ? [["Lab", fixed.labMarks]] : []),
    ["Final", fixed.finalMarks],
  ].map(([name, marks]) => ({ name, marks: Number(marks ?? 0), share: pct(marks, total) }));
  const sumMarks = parts.reduce((s, p) => s + p.marks, 0);
  const sumShare = Math.round(parts.reduce((s, p) => s + p.share, 0) * 100) / 100;
  const splitOk = total > 0 && Math.abs(sumMarks - total) < 0.001;

  const hw = r.homeworkScheme ?? {};
  const lab = r.labScheme ?? null;
  const mapRows = [
    {
      name: "Homework mapping",
      assigned: Number(hw.assignedTotal ?? 0),
      target: Number(hw.targetMarks ?? fixed.homeworkMarks ?? 0),
      detail: [
        ["Attendance", hw.attendanceMarks],
        ["Quizzes", hw.quizMarks],
        ["Assignments", hw.assignmentMarks],
        ...(hw.extraItems ?? []).map((x) => [x.name, x.marks]),
      ],
    },
    ...(hasLab && lab
      ? [
          {
            name: "Lab mapping",
            assigned: Number(lab.assignedTotal ?? 0),
            target: Number(lab.targetMarks ?? 20),
            detail: [
              ["Quizzes", lab.quizMarks],
              ["Assignments", lab.assignmentMarks],
              ["Lab tasks", lab.labTaskMarks],
              ["Project", lab.projectMarks],
              ["Attendance", lab.attendanceMarks],
              ["Exam", lab.examMarks],
              ...(lab.extraItems ?? []).map((x) => [x.name, x.marks]),
            ],
          },
        ]
      : []),
  ].map((m) => ({ ...m, share: pct(m.assigned, m.target), ok: m.target > 0 && Math.abs(m.assigned - m.target) < 0.001 }));

  const groups = r.requiredGroups ?? [];
  const blockers = r.blockers ?? [];
  const allOk = splitOk && mapRows.every((m) => m.ok) && Boolean(r.canGenerate);

  return (
    <div data-testid="weightage-panel" className="space-y-4 rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-[#1b2c2e] dark:bg-[#0c181a]">
      <div
        data-testid="weightage-verdict"
        className={`rounded-xl border px-4 py-3 text-sm font-bold ${
          allOk
            ? "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800/40 dark:bg-emerald-950/40 dark:text-emerald-300"
            : "border-red-200 bg-red-50 text-red-800 dark:border-red-800/40 dark:bg-red-950/40 dark:text-red-300"
        }`}
      >
        {allOk
          ? "✔ Weightage is 100% and everything is complete – the result can be calculated."
          : "✖ Weightage is not 100% complete – the result will NOT be calculated until the red items below are fixed."}
      </div>

      <div>
        <h3 className="text-sm font-black text-gray-900 dark:text-white">1. Mark split ({fixed.profileLabel || "fixed scheme"})</h3>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[22rem] text-left text-sm">
            <thead>
              <tr className="bg-gray-100 text-xs text-gray-700 dark:bg-[#111f21] dark:text-gray-300">
                <th className="px-3 py-2">Part</th>
                <th className="px-3 py-2 text-right">Marks</th>
                <th className="px-3 py-2 text-right">Weightage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-[#1b2c2e] text-gray-800 dark:text-gray-200">
              {parts.map((p) => (
                <tr key={p.name}>
                  <td className="px-3 py-1.5">{p.name}</td>
                  <td className="px-3 py-1.5 text-right">{n(p.marks)}</td>
                  <td className="px-3 py-1.5 text-right">{n(p.share)}%</td>
                </tr>
              ))}
              <tr className={`font-black ${splitOk ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300"}`}>
                <td className="px-3 py-1.5">Total</td>
                <td className="px-3 py-1.5 text-right">
                  {n(sumMarks)} / {n(total)}
                </td>
                <td className="px-3 py-1.5 text-right" data-testid="weightage-total">{n(sumShare)}%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-black text-gray-900 dark:text-white">2. Mapping inside each part (must be 100%)</h3>
        <div className="mt-2 grid gap-3 md:grid-cols-2">
          {mapRows.map((m) => (
            <div key={m.name} className={`rounded-xl border p-3 ${m.ok ? "border-emerald-200" : "border-red-300"}`}>
              <div className="flex items-center justify-between text-sm font-bold text-gray-900 dark:text-white">
                <span>{m.name}</span>
                <span className={m.ok ? "text-emerald-700" : "text-red-700"} data-testid={`weightage-map-${m.name.split(" ")[0]}`}>
                  {n(m.assigned)} / {n(m.target)} = {n(m.share)}%
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-800">
                <div className="h-2" style={{ width: `${Math.min(m.share, 100)}%`, backgroundColor: m.ok ? "#059669" : "#dc2626" }} />
              </div>
              <p className="mt-2 text-xs text-gray-600 dark:text-gray-400">
                {m.detail.filter(([, v]) => Number(v) > 0).map(([k, v]) => `${k} ${n(v)}`).join(" · ") || "Nothing mapped yet"}
              </p>
            </div>
          ))}
        </div>
      </div>

      {groups.length ? (
        <div>
          <h3 className="text-sm font-black text-gray-900 dark:text-white">3. Required papers</h3>
          <ul className="mt-2 space-y-1 text-sm">
            {groups.map((g) => (
              <li key={g.assessmentTypeName} className={g.isComplete ? "text-emerald-700 dark:text-emerald-300" : "text-red-700 dark:text-red-300"}>
                {g.isComplete ? "✔" : "✖"} {g.assessmentTypeName}: {g.completedCount} of {g.requiredCount} complete
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {blockers.length ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800 dark:border-red-800/40 dark:bg-red-950/40 dark:text-red-300">
          <p className="font-black">Why the Generate button will refuse:</p>
          <ul className="mt-1 list-disc pl-5">
            {blockers.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------- task 4

/** Folder page: own deadline with approved extra days, and "Request extra days". Hidden when no deadline. */
export function DeadlineExtensionCard({ offeredCourseId, folderStatus, canRequest = true }) {
  const [info, setInfo] = useState(null);
  const [requests, setRequests] = useState([]);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    if (!offeredCourseId) return;
    try {
      const [d, r] = await Promise.all([
        getSectionDeadline(offeredCourseId),
        getSectionRequests(offeredCourseId, "DeadlineExtension").catch(() => []),
      ]);
      setInfo(d);
      setRequests(Array.isArray(r) ? r : []);
    } catch {
      setInfo(null);
    }
  }, [offeredCourseId]);

  useEffect(() => {
    load();
  }, [load]);

  if (!info?.sessionDeadline) return null;
  const approved = String(folderStatus || info.folderStatus || "").toLowerCase() === "approved";
  const pending = requests.find((r) => r.status === "Pending");

  const send = async (days, reason) => {
    try {
      await createTeacherRequest(offeredCourseId, { requestType: "DeadlineExtension", days, reason });
      setOpen(false);
      showAlert("Sent", "Your extension request was sent to the HOD.");
      load();
    } catch (e) {
      showAlert("Request", e.message);
    }
  };

  return (
    <div data-testid="deadline-card" className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-[#1b2c2e] dark:bg-[#0c181a]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="text-sm text-gray-800 dark:text-gray-200">
          <p className="font-black text-gray-900 dark:text-white">Folder deadline</p>
          <p className="mt-1">
            Session deadline: <strong>{fmtDate(info.sessionDeadline)}</strong>
            {info.extensionDays ? (
              <>
                {" "}· Extra days approved: <strong>+{info.extensionDays}</strong> · Your deadline:{" "}
                <strong data-testid="deadline-effective">{fmtDate(info.effectiveDeadline)}</strong>
              </>
            ) : null}
          </p>
          <p className={`mt-1 text-xs font-bold ${info.isLate ? "text-red-700" : "text-emerald-700"}`} data-testid="deadline-state">
            {info.firstSubmittedAt
              ? info.isLate
                ? "Submitted after the deadline (late)."
                : "Submitted on time."
              : info.isLate
                ? `Deadline passed ${-info.daysLeft} day(s) ago (late).`
                : `${info.daysLeft} day(s) left.`}
          </p>
        </div>
        {canRequest && !approved ? (
          pending ? (
            <span className="flex items-center gap-2 text-xs">
              <StatusChip status="Pending" /> {pending.requestedDays} day(s) asked
            </span>
          ) : (
            <SolidButton color="#7c3aed" small onClick={() => setOpen(true)} testId="deadline-request-btn">
              Request extra days
            </SolidButton>
          )
        ) : null}
      </div>

      {requests.length ? (
        <ul className="mt-3 space-y-1 border-t border-gray-100 pt-2 text-xs text-gray-600 dark:border-[#1b2c2e] dark:text-gray-400">
          {requests.slice(0, 4).map((r) => (
            <li key={r.requestId} className="flex flex-wrap items-center gap-2">
              <StatusChip status={r.status} />
              <span>
                {r.requestedDays} day(s) asked{r.approvedDays ? `, ${r.approvedDays} given` : ""} – {r.reason}
                {r.hodRemarks ? ` · HOD: ${r.hodRemarks}` : ""}
              </span>
            </li>
          ))}
        </ul>
      ) : null}

      {open ? (
        <RequestDialog
          title="Ask the HOD for extra days"
          help="If the HOD approves, your folder deadline moves by these days and the folder is not counted as late."
          maxDays={30}
          defaultDays={3}
          onClose={() => setOpen(false)}
          onSend={send}
          testId="deadline-dialog"
        />
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------- task 7

/** HOD: re-open an APPROVED folder, with a reason the teacher will see. */
export function ReopenFolderButton({ item, onDone }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (reason.trim().length < 10) return showAlert("Reason needed", "Please write the reason (at least 10 characters). The teacher will see it.");
    try {
      setBusy(true);
      const res = await reopenApprovedFolder(item.offeredCourseId, reason.trim());
      setOpen(false);
      setReason("");
      showAlert("Re-opened", res?.message || "Folder re-opened.");
      if (onDone) await onDone();
    } catch (e) {
      showAlert("Re-open", e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        data-testid={`reopen-btn-${item.offeredCourseId}`}
        onClick={() => setOpen(true)}
        className="rounded-lg border border-purple-300 bg-white px-4 py-2 text-sm font-semibold text-purple-800 hover:bg-purple-50"
      >
        Re-open with reason
      </button>
      {open ? (
        <Dialog title="Re-open approved folder" onClose={() => setOpen(false)} onSubmit={submit} busy={busy} submitText="Re-open" testId="reopen-dialog">
          <p className="text-xs text-gray-600 dark:text-gray-400">
            {[item.teacherName, item.courseTitle, item.sectionName].filter(Boolean).join(" · ")}. The folder goes back to the
            teacher. Your reason is shown on their folder page and sent as a notification.
          </p>
          <textarea
            data-testid="reopen-reason"
            rows={4}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={inputCls}
            placeholder="Why are you re-opening this approved folder?"
          />
        </Dialog>
      ) : null}
    </>
  );
}
