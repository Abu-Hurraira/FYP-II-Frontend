/**
 * "Topic-CLO map" tab of the CLO-Task screen.
 *
 * Every main topic has its OWN small matrix: the topic row first, then its sub-topics ("-> applying force").
 * Columns are the approved CLOs, cells are ticks only (no percentage). A matrix only changes the rows of its
 * own topic. ONE "Save" button at the top saves every changed topic card together.
 *
 * HOD APPROVAL: "Save" stores the ticks AND sends them to the HOD in one step (no separate Upload button).
 * New ticks are Draft -> Pending HOD Review -> Approved (students only see Approved ticks).
 * While the HOD is reviewing, the matrix is locked. After approval or rejection the teacher can change it
 * again, and the next Save goes to the HOD again.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { getTopicCloMatrix, saveTopicCloMatrix } from "../api/topicCloMappingApi";
import { showAlert, showConfirm } from "../utils/dialogs";
import { HodRejectionBanner } from "./HodRejectionNotice.jsx";
import { groupTopicRows, normalizeCloColumn } from "../utils/topicCloGroups";
import MatrixTools from "./MatrixTools.jsx";

/** { topicId: [cloId, ...] } -> { topicId: Set(cloId) } */
function ticksFromRows(rows) {
  const out = {};
  rows.forEach((r) => {
    out[r.topicId] = new Set(r.mappedCloIds);
  });
  return out;
}

/** True when two Sets hold the same ids. */
function sameSet(a, b) {
  if ((a?.size ?? 0) !== (b?.size ?? 0)) return false;
  for (const x of a ?? []) if (!b?.has(x)) return false;
  return true;
}

/** Status chip text and colours. */
function statusLook(status) {
  switch (String(status || "").toLowerCase()) {
    case "approved":
      return { text: "Approved by HOD", cls: "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800/40 dark:bg-emerald-950/60 dark:text-emerald-300" };
    case "pendingreview":
      return { text: "Pending HOD Review", cls: "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-800/40 dark:bg-amber-950/60 dark:text-amber-300" };
    case "rejected":
      return { text: "Rejected by HOD", cls: "border-red-300 bg-red-50 text-red-800 dark:border-red-800/40 dark:bg-red-950/60 dark:text-red-300" };
    case "notstarted":
      return { text: "Not started", cls: "border-gray-300 bg-gray-50 text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300" };
    default:
      return { text: "Draft", cls: "border-gray-300 bg-gray-50 text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300" };
  }
}

/** The Topic-CLO tab: loads the matrix, one card per topic, save per topic, upload for HOD. */
export default function TopicCloMappingTab({ offeredCourseId, teacherUserId }) {
  const [matrix, setMatrix] = useState(null);       // last answer from the server
  const [ticks, setTicks] = useState({});           // what the teacher sees now
  const [saved, setSaved] = useState({});           // what is saved on the server
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);      // the one "Save" button is working
  const [savedMsg, setSavedMsg] = useState("");     // "Saved ✓ ..." after a save

  // Loads the matrix from the server (all cards).
  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const m = await getTopicCloMatrix(offeredCourseId, teacherUserId);
      const rows = groupTopicRows(m?.topics ?? m?.Topics ?? []).flatMap((g) => g.rows);
      const t = ticksFromRows(rows);
      setMatrix(m);
      setTicks(t);
      setSaved(t);
    } catch (err) {
      setError(err?.message || "Could not load the Topic-CLO matrix.");
    } finally {
      setLoading(false);
    }
  }, [offeredCourseId, teacherUserId]);

  useEffect(() => {
    load();
  }, [load]);

  const clos = useMemo(() => (matrix?.clos ?? matrix?.Clos ?? []).map(normalizeCloColumn), [matrix]);
  const groups = useMemo(() => groupTopicRows(matrix?.topics ?? matrix?.Topics ?? []), [matrix]);

  const status = matrix?.status ?? matrix?.Status ?? "Draft";
  const canEdit = Boolean(matrix?.canEdit ?? matrix?.CanEdit);
  const hodFeedback = matrix?.hodFeedback ?? matrix?.HodFeedback;
  const blockedReason = matrix?.blockedReason ?? matrix?.BlockedReason;
  const look = statusLook(status);

  // A card has unsaved changes when any of its rows differs from the saved ticks.
  const isGroupDirty = (group) => group.rows.some((r) => !sameSet(ticks[r.topicId], saved[r.topicId]));
  const dirtyGroups = groups.filter(isGroupDirty);
  const mappedRows = groups.flatMap((g) => g.rows).filter((r) => (saved[r.topicId]?.size ?? 0) > 0).length;
  const totalRows = groups.reduce((n, g) => n + g.rows.length, 0);

  // PARENT RULE: a sub-topic may only use the CLOs that are ticked on its parent row.
  // A main topic (level 0) may use every CLO.
  const isAllowed = (row, cloId) => row.level === 0 || Boolean(ticks[row.parentTopicId]?.has(cloId));
  // A tick that breaks the rule (old data, or the parent was changed): shown in amber, must be fixed.
  const isInvalidTick = (row, cloId) => Boolean(ticks[row.topicId]?.has(cloId)) && !isAllowed(row, cloId);
  const invalidTicksIn = (group) =>
    group.rows.reduce((n, r) => n + clos.filter((c) => isInvalidTick(r, c.cloId)).length, 0);
  // Only the CHANGED cards are sent, so only amber ticks inside them stop the Save.
  const invalidTotal = dirtyGroups.reduce((n, g) => n + invalidTicksIn(g), 0);

  // Ticks or unticks one cell.
  // * Ticking: a sub-topic can only tick a CLO its parent has ticked.
  // * Unticking a parent: the CLO is also removed from all its sub-topics (and their sub-topics).
  // * Ticking a parent does NOT tick its sub-topics; it only opens that CLO for them.
  const toggle = (group, row, cloId) => {
    if (!canEdit || saving) return;
    const isTicked = Boolean(ticks[row.topicId]?.has(cloId));
    if (!isTicked && !isAllowed(row, cloId)) return;
    setSavedMsg("");
    setTicks((prev) => {
      const next = { ...prev };
      const own = new Set(prev[row.topicId] ?? []);
      if (isTicked) own.delete(cloId);
      else own.add(cloId);
      next[row.topicId] = own;

      if (isTicked) {
        // Remove this CLO from every row below this one (children, grandchildren, ...).
        const below = new Set([row.topicId]);
        group.rows.forEach((r) => {
          if (r.parentTopicId != null && below.has(r.parentTopicId)) {
            below.add(r.topicId);
            if (next[r.topicId]?.has(cloId)) {
              const s = new Set(next[r.topicId]);
              s.delete(cloId);
              next[r.topicId] = s;
            }
          }
        });
      }
      return next;
    });
  };

  // Puts every matrix back to what is saved.
  const undoAll = () => {
    setTicks(Object.fromEntries(Object.entries(saved).map(([id, s]) => [id, new Set(s)])));
    setSavedMsg("");
  };

  // ONE Save for the whole page: sends every changed topic card (topic + all its sub-topics) together.
  const saveAll = async () => {
    if (dirtyGroups.length === 0) return;
    if (invalidTotal > 0) {
      showAlert(
        "Fix the amber ticks first",
        `${invalidTotal} sub-topic tick(s) use a CLO that the parent topic does not have. ` +
          "Tick that CLO on the parent, or untick it on the sub-topic."
      );
      return;
    }
    const ok = await showConfirm(
      "Save and send to HOD",
      "Save your ticks and send the Topic-CLO mapping to the HOD for approval? " +
        "You cannot change it while the HOD is reviewing it."
    );
    if (!ok) return;
    try {
      setSaving(true);
      const res = await saveTopicCloMatrix(offeredCourseId, {
        teacherUserId: Number(teacherUserId),
        topics: dirtyGroups.flatMap((g) =>
          g.rows.map((r) => ({ topicId: r.topicId, cloIds: [...(ticks[r.topicId] ?? [])] }))
        ),
      });
      // Everything that was changed is saved now: take all ticks from the server answer.
      const fresh = res?.matrix ?? res?.Matrix;
      if (fresh) {
        const freshTicks = ticksFromRows(groupTopicRows(fresh?.topics ?? fresh?.Topics ?? []).flatMap((g) => g.rows));
        setMatrix(fresh);
        setSaved(freshTicks);
        setTicks(freshTicks);
      } else {
        await load();
      }
      setSavedMsg(`✓ ${res?.message ?? "Saved."}`);
    } catch (err) {
      showAlert("Error", err?.message || "Could not save the Topic-CLO mapping.");
    } finally {
      setSaving(false);
    }
  };

  if (loading && !matrix) {
    return (
      <div className="flex min-h-[20vh] items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-[#15803d]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-dashed border-red-200 bg-white px-6 py-10 text-center text-sm font-medium text-red-700 dark:border-red-900/40 dark:bg-[#0c181a] dark:text-red-300">
        {error}
        <div className="mt-3">
          <button type="button" onClick={load} className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-bold text-gray-700 dark:text-gray-200">
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Top bar (stays just under the app header while scrolling): what this tab is, progress, the ONE Save button */}
      <div className="sticky top-[72px] z-10 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 rounded-2xl border border-gray-100 bg-white px-4 py-2.5 shadow-sm dark:border-[#1b2c2e] dark:bg-[#0c181a]">
        <div className="w-full min-w-0 sm:w-auto sm:flex-1">
          <p className="text-sm font-bold text-gray-900 dark:text-white">
            Topic and CLO mapping
            {totalRows > 0 && (
              <span className="ml-2 text-xs font-medium text-gray-500 dark:text-gray-400">
                {mappedRows} of {totalRows} mapped
              </span>
            )}
          </p>
        </div>
        <div className="ml-auto flex shrink-0 flex-wrap items-center justify-end gap-3">
          {/* The result of the last Save is shown even when the matrix is now locked (sent to the HOD). */}
          {dirtyGroups.length > 0 ? (
            <span className="text-xs font-bold text-amber-700 dark:text-amber-300">
              {dirtyGroups.length} topic{dirtyGroups.length === 1 ? "" : "s"} changed
            </span>
          ) : savedMsg ? (
            <span className="text-xs font-bold text-emerald-700 dark:text-emerald-300">{savedMsg}</span>
          ) : null}
          <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-black ${look.cls}`}>
            {look.text}
          </span>
          {canEdit && (<>
            {dirtyGroups.length > 0 && (
              <button
                type="button"
                onClick={undoAll}
                disabled={saving}
                className="text-xs font-semibold text-gray-500 hover:underline disabled:opacity-50"
              >
                Undo all
              </button>
            )}
            <button
              type="button"
              onClick={saveAll}
              disabled={saving || dirtyGroups.length === 0 || invalidTotal > 0}
              title={
                invalidTotal > 0
                  ? "Fix the amber ticks first"
                  : dirtyGroups.length === 0
                  ? "No changes to save"
                  : "Save all changes"
              }
              className="rounded-2xl bg-[#15803d] px-5 py-2 text-xs font-extrabold text-white shadow-md transition hover:bg-[#166534] disabled:opacity-40 sm:text-sm"
            >
              {saving ? "Saving…" : "Save & send to HOD"}
            </button>
          </>)}
        </div>
      </div>

      {/* How to use (not sticky, so the Save bar stays small on phones) */}
      <p className="px-1 text-xs text-gray-500 dark:text-gray-400">
        Each topic has its own matrix with its sub-topics. Tick the CLOs each row teaches, then press Save once:
        your ticks are saved and sent to the HOD. Tick the parent topic first: a sub-topic can only use the CLOs of
        its parent. Students who fail a CLO see the topics after the HOD approves them.
      </p>

      {/* HOD notices */}
      {String(status).toLowerCase() === "rejected" && hodFeedback ? (
        <HodRejectionBanner title="Topic-CLO mapping" reason={hodFeedback} />
      ) : null}

      {String(status).toLowerCase() === "pendingreview" ? (
        <div className="rounded-xl border border-amber-200/80 bg-amber-50/90 px-4 py-3 text-xs font-medium text-amber-900 sm:text-sm dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-300">
          Sent to the HOD. The matrix is locked until the HOD approves or rejects it.
        </div>
      ) : String(status).toLowerCase() === "approved" ? (
        <div className="rounded-xl border border-emerald-800/20 bg-[#f4fbf7] px-4 py-3 text-xs font-medium text-[#15803d] sm:text-sm dark:border-emerald-800/30 dark:bg-[#091816] dark:text-emerald-300">
          {canEdit
            ? "Approved. Students who fail a CLO see these topics to revise. If you change a tick, Save sends the mapping to the HOD."
            : "Approved by HOD. Students who fail a CLO see these topics to revise. The mapping is locked."}
        </div>
      ) : null}

      {blockedReason ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 sm:text-sm dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-300">
          {blockedReason}
        </div>
      ) : !canEdit && String(status).toLowerCase() !== "pendingreview" ? (
        <div className="rounded-xl border border-blue-100 bg-blue-50/80 px-4 py-3 text-xs font-medium text-blue-900 sm:text-sm dark:border-blue-900/40 dark:bg-blue-950/40 dark:text-blue-200">
          View-only: only the teacher allowed to do CLO-Task mapping can map topics to CLOs.
        </div>
      ) : null}

      {/* CLO legend */}
      {clos.length > 0 && groups.length > 0 && (
        <div className="flex flex-wrap gap-2 px-1">
          {clos.map((c) => (
            <span
              key={c.cloId}
              title={c.description}
              className="max-w-full truncate rounded-full border border-gray-200 bg-white px-2.5 py-1 text-[11px] text-gray-700 dark:border-[#1b2c2e] dark:bg-[#0c181a] dark:text-gray-300 sm:max-w-md"
            >
              <b className="text-[#15803d] dark:text-[#34d399]">{c.cloCode}</b>
              {c.description ? ` · ${c.description}` : ""}
            </span>
          ))}
        </div>
      )}

      {/* One matrix per topic */}
      {groups.length > 0 && clos.length > 0 ? (
        groups.map((group) => {
          const dirty = isGroupDirty(group);
          const busy = saving;
          const invalidCount = invalidTicksIn(group);
          return (
            <section
              key={group.topic.topicId}
              className={`overflow-hidden rounded-2xl border bg-white shadow-sm dark:bg-[#0c181a] ${
                dirty ? "border-amber-300 dark:border-amber-700/60" : "border-gray-100 dark:border-[#1b2c2e]"
              }`}
            >
              {/* Card header: week + topic */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 px-4 py-3 dark:border-[#1b2c2e]">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="shrink-0 rounded-lg bg-[#15803d] px-2 py-0.5 text-[11px] font-black text-white dark:bg-[#166534]">
                    Week {group.topic.weekNo ?? "-"}
                  </span>
                  <h3 className="truncate text-sm font-extrabold text-gray-900 dark:text-white">{group.topic.topicTitle}</h3>
                  <span className="shrink-0 text-[11px] text-gray-500 dark:text-gray-400">
                    {group.rows.length - 1 > 0
                      ? `${group.rows.length - 1} sub-topic${group.rows.length - 1 === 1 ? "" : "s"}`
                      : "no sub-topics"}
                  </span>
                  {dirty && (
                    <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                      Unsaved
                    </span>
                  )}
                </div>
                {/* No Save button per topic: one Save at the top saves every changed topic. */}
              </div>

              {/* Ticks that break the parent rule (usually old data) */}
              {invalidCount > 0 && (
                <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-900 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-300">
                  {invalidCount} tick{invalidCount === 1 ? "" : "s"} (amber) {invalidCount === 1 ? "is" : "are"} on a CLO
                  that the parent topic does not have. Tick that CLO on the parent, or untick it here.
                </div>
              )}

              {/* The matrix of this topic: topic row + its sub-topics, CLO columns, ticks */}
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <MatrixTools id="topic-clo" />
                  <thead>
                    <tr className="bg-gray-50 dark:bg-[#091517]">
                      <th className="px-4 py-2 text-[11px] font-black uppercase tracking-wider text-gray-500 dark:text-gray-400">
                        Topic / Sub-topic
                      </th>
                      {clos.map((c) => (
                        <th
                          key={c.cloId}
                          title={c.description}
                          className="w-20 px-2 py-2 text-center text-[11px] font-black uppercase tracking-wider text-gray-500 dark:text-gray-400"
                        >
                          {c.cloCode}
                        </th>
                      ))}
                      {/* MATRIX topic-clo: new heading goes above this line */}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-[#1b2c2e]">
                    {group.rows.map((r) => (
                      <tr key={r.topicId} className={r.level === 0 ? "bg-[#f4fbf7]/60 dark:bg-[#091816]" : ""}>
                        <td
                          className={`py-2.5 pr-4 text-xs sm:text-sm ${
                            r.level === 0 ? "font-bold text-gray-900 dark:text-white" : "text-gray-700 dark:text-gray-300"
                          }`}
                          style={{ paddingLeft: `${16 + r.level * 20}px` }}
                        >
                          {r.displayTitle}
                        </td>
                        {clos.map((c) => {
                          const checked = ticks[r.topicId]?.has(c.cloId) || false;
                          const allowed = isAllowed(r, c.cloId);
                          const invalid = checked && !allowed;
                          return (
                            <td
                              key={c.cloId}
                              className={`px-2 py-2.5 text-center ${invalid ? "bg-amber-100 dark:bg-amber-950/50" : ""}`}
                            >
                              <input
                                type="checkbox"
                                aria-label={`${r.topicTitle} - ${c.cloCode}`}
                                title={
                                  invalid
                                    ? `${c.cloCode} is not ticked on the parent topic. Untick it, or tick ${c.cloCode} on the parent.`
                                    : !allowed
                                    ? `Tick ${c.cloCode} on the parent topic first`
                                    : undefined
                                }
                                className={`h-4 w-4 cursor-pointer disabled:cursor-not-allowed ${
                                  invalid ? "accent-amber-500" : "accent-[#15803d]"
                                } ${!allowed && !checked ? "opacity-30" : ""}`}
                                checked={checked}
                                // Locked when the parent does not have this CLO (but a wrong old tick can still be removed).
                                disabled={!canEdit || busy || (!allowed && !checked)}
                                onChange={() => toggle(group, r, c.cloId)}
                              />
                            </td>
                          );
                        })}
                        {/* MATRIX topic-clo: new cell goes above this line */}
                      </tr>
                    ))}
                    {/* MATRIX topic-clo: new row goes above this line */}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })
      ) : !blockedReason ? (
        <div className="rounded-2xl border border-dashed border-gray-200 bg-white px-6 py-12 text-center text-sm font-medium text-gray-700 dark:border-[#1b2c2e] dark:bg-[#0c181a] dark:text-gray-200">
          {clos.length === 0
            ? "No approved CLOs yet. The HOD must approve the CLOs first."
            : "No approved weekly topics yet. Upload weekly content for HOD approval first."}
        </div>
      ) : null}
    </div>
  );
}
