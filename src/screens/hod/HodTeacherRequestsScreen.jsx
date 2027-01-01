/**
 * HOD page "Teacher Requests":
 *  - the attendance edit limit rule of the selected program (OFF by default; X days)
 *  - teachers' requests (attendance unlock, folder deadline extension): approve with days, or reject with a reason
 */
import React, { useCallback, useEffect, useState } from "react";
import { useHodProgram } from "../../context/HodProgramContext.jsx";
import PageBackButton from "../../components/PageBackButton.jsx";
import { SolidButton, StatusChip } from "../../components/TeacherRequestPanels.jsx";
import {
  getRequestPolicy,
  saveRequestPolicy,
  getHodRequests,
  approveTeacherRequest,
  rejectTeacherRequest,
} from "../../api/teacherRequestsApi";
import { showAlert, showConfirm } from "../../utils/dialogs";

const fmt = (v) => (v ? new Date(v).toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "–");
const FILTERS = ["Pending", "Approved", "Rejected", "All"];

function RequestRow({ r, onChanged }) {
  const [days, setDays] = useState(String(r.requestedDays));
  const [remarks, setRemarks] = useState("");
  const [busy, setBusy] = useState(false);
  const isUnlock = r.requestType === "AttendanceUnlock";
  const max = isUnlock ? 14 : 30;

  const approve = async () => {
    const d = Number(days);
    if (!Number.isInteger(d) || d < 1 || d > max) return showAlert("Check days", `Days must be between 1 and ${max}.`);
    if (!(await showConfirm("Approve request", `Approve ${d} day(s) for ${r.requestedBy} (${r.courseCode} ${r.sectionName})?`))) return;
    try {
      setBusy(true);
      const res = await approveTeacherRequest(r.requestId, { days: d, remarks: remarks.trim() || undefined });
      showAlert("Approved", res?.message || "Approved.");
      onChanged();
    } catch (e) {
      showAlert("Approve", e.message);
    } finally {
      setBusy(false);
    }
  };

  const reject = async () => {
    if (!remarks.trim()) return showAlert("Reason needed", "Write why you reject this request (the teacher will see it).");
    try {
      setBusy(true);
      await rejectTeacherRequest(r.requestId, { remarks: remarks.trim() });
      showAlert("Rejected", "The teacher was told the reason.");
      onChanged();
    } catch (e) {
      showAlert("Reject", e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <article data-testid={`req-${r.requestId}`} className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm dark:border-[#1b2c2e] dark:bg-[#0c181a]">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-md px-2 py-0.5 text-[11px] font-black ${
            isUnlock ? "bg-blue-100 text-blue-800" : "bg-purple-100 text-purple-800"
          }`}
        >
          {r.typeLabel}
        </span>
        <StatusChip status={r.status} />
        <span className="text-sm font-bold text-gray-900 dark:text-white">{r.requestedBy}</span>
        <span className="text-sm text-gray-600 dark:text-gray-400">
          {[r.programCode, r.courseCode, r.courseTitle, r.sectionName].filter(Boolean).join(" · ")}
        </span>
      </div>
      <p className="mt-2 text-sm text-gray-800 dark:text-gray-200">
        <strong>{r.requestedDays} day(s)</strong> – {r.reason}
      </p>
      <p className="mt-1 text-xs text-gray-500">Sent {fmt(r.createdAt)}</p>
      {r.status !== "Pending" ? (
        <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
          {r.status} by {r.reviewedBy || "–"} on {fmt(r.reviewedAt)}
          {r.approvedDays ? ` · ${r.approvedDays} day(s) given` : ""}
          {r.validUntil ? ` · ${isUnlock ? "unlocked until" : "new deadline"} ${fmt(r.validUntil)}` : ""}
          {r.hodRemarks ? ` · Note: ${r.hodRemarks}` : ""}
        </p>
      ) : (
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
            Days
            <input
              data-testid={`req-days-${r.requestId}`}
              type="number"
              min={1}
              max={max}
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className="mt-1 block w-20 rounded-lg border border-gray-300 px-2 py-1.5 text-sm dark:border-gray-700 dark:bg-[#071113] dark:text-white"
            />
          </label>
          <label className="min-w-[12rem] flex-1 text-xs font-bold text-gray-700 dark:text-gray-300">
            Remarks (needed to reject)
            <input
              data-testid={`req-remarks-${r.requestId}`}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-gray-300 px-2 py-1.5 text-sm dark:border-gray-700 dark:bg-[#071113] dark:text-white"
            />
          </label>
          <SolidButton color="#059669" small onClick={approve} disabled={busy} testId={`req-approve-${r.requestId}`}>
            Approve
          </SolidButton>
          <SolidButton color="#dc2626" small onClick={reject} disabled={busy} testId={`req-reject-${r.requestId}`}>
            Reject
          </SolidButton>
        </div>
      )}
    </article>
  );
}

export default function HodTeacherRequestsScreen() {
  const { selectedProgramId, selectedProgram } = useHodProgram();
  const [policy, setPolicy] = useState(null);
  const [enabled, setEnabled] = useState(false);
  const [days, setDays] = useState("7");
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [filter, setFilter] = useState("Pending");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadPolicy = useCallback(async () => {
    if (!selectedProgramId) return;
    try {
      const p = await getRequestPolicy(selectedProgramId);
      setPolicy(p);
      setEnabled(Boolean(p.attendanceLockEnabled));
      setDays(String(p.attendanceEditDays ?? 7));
    } catch (e) {
      setPolicy(null);
    }
  }, [selectedProgramId]);

  const loadRequests = useCallback(async () => {
    try {
      setLoading(true);
      setData(await getHodRequests(filter, selectedProgramId || undefined));
    } catch (e) {
      showAlert("Requests", e.message);
    } finally {
      setLoading(false);
    }
  }, [filter, selectedProgramId]);

  useEffect(() => {
    loadPolicy();
  }, [loadPolicy]);
  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const savePolicy = async () => {
    const d = Number(days);
    if (!Number.isInteger(d) || d < 1 || d > 365) return showAlert("Check days", "Days must be between 1 and 365.");
    try {
      setSavingPolicy(true);
      const res = await saveRequestPolicy(selectedProgramId, { attendanceLockEnabled: enabled, attendanceEditDays: d });
      showAlert("Saved", res?.message || "Saved.");
      loadPolicy();
    } catch (e) {
      showAlert("Save", e.message);
    } finally {
      setSavingPolicy(false);
    }
  };

  const items = data?.items ?? [];
  const notReady = data && data.ready === false;

  return (
    <div className="min-h-full bg-page pb-12">
      <div className="flex flex-wrap items-start gap-3 border-b border-gray-200 bg-white px-4 py-3.5 sm:px-6 lg:px-8 dark:border-[#1b2c2e] dark:bg-[#071113]">
        <PageBackButton className="mt-0.5" />
        <div>
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white">Teacher Requests</h1>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
            Attendance edit limit, unlock requests and folder deadline extensions{selectedProgram ? ` · ${selectedProgram.programName ?? selectedProgram.programCode ?? ""}` : ""}
          </p>
        </div>
      </div>

      <div className="w-full space-y-5 px-4 pt-4 sm:px-6 lg:px-8">
        {notReady ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            Teacher Requests are not set up yet. Run <code>Scripts/AddTeacherRequests.sql</code> on the database once.
          </div>
        ) : null}

        <section data-testid="policy-card" className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm dark:border-[#1b2c2e] dark:bg-[#0c181a]">
          <h2 className="text-base font-black text-gray-900 dark:text-white">Attendance edit time limit</h2>
          <p className="mt-1 text-xs text-gray-600 dark:text-gray-400">
            When ON, teachers and graders can change attendance of the last X days only. Older dates need your unlock
            (they ask from the attendance page). OFF = everything works as before.
          </p>
          {!selectedProgramId ? (
            <p className="mt-3 text-sm text-gray-600">Choose a program at the top first.</p>
          ) : (
            <div className="mt-4 flex flex-wrap items-end gap-4">
              <label className="flex items-center gap-2 text-sm font-bold text-gray-800 dark:text-gray-200">
                <input data-testid="policy-enabled" type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="h-4 w-4" />
                Limit is ON
              </label>
              <label className="text-xs font-bold text-gray-700 dark:text-gray-300">
                X days
                <input
                  data-testid="policy-days"
                  type="number"
                  min={1}
                  max={365}
                  value={days}
                  onChange={(e) => setDays(e.target.value)}
                  className="mt-1 block w-24 rounded-lg border border-gray-300 px-2 py-1.5 text-sm dark:border-gray-700 dark:bg-[#071113] dark:text-white"
                />
              </label>
              <SolidButton onClick={savePolicy} disabled={savingPolicy || policy?.ready === false} testId="policy-save">
                {savingPolicy ? "Saving…" : "Save rule"}
              </SolidButton>
              <span className="text-xs text-gray-500" data-testid="policy-state">
                Now: {policy?.attendanceLockEnabled ? `ON – last ${policy.attendanceEditDays} day(s)` : "OFF"}
              </span>
            </div>
          )}
        </section>

        <section className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="mr-2 text-base font-black text-gray-900 dark:text-white">Requests</h2>
            {FILTERS.map((f) => (
              <button
                key={f}
                type="button"
                data-testid={`filter-${f}`}
                onClick={() => setFilter(f)}
                style={filter === f ? { backgroundColor: "#15803d", borderColor: "#15803d", color: "#ffffff" } : undefined}
                className="rounded-full border border-gray-300 bg-white px-3 py-1 text-xs font-bold text-gray-700 dark:border-gray-700 dark:bg-[#0c181a] dark:text-gray-300"
              >
                {f}
              </button>
            ))}
          </div>
          {loading ? (
            <p className="text-sm text-gray-500">Loading…</p>
          ) : items.length === 0 ? (
            <p data-testid="req-empty" className="rounded-xl border border-dashed border-gray-300 bg-white p-6 text-center text-sm text-gray-600 dark:border-gray-700 dark:bg-[#0c181a] dark:text-gray-300">
              No {filter === "All" ? "" : filter.toLowerCase()} requests.
            </p>
          ) : (
            items.map((r) => <RequestRow key={r.requestId} r={r} onChanged={loadRequests} />)
          )}
        </section>
      </div>
    </div>
  );
}
