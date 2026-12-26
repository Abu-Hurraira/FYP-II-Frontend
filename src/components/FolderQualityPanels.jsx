/**
 * Optional course-folder extras:
 *  - Module 1: HOD rating (1-5) + feedback per folder section (HOD edits, teacher / Director read).
 *  - Module 10: folder history (who uploaded / deleted / copied / submitted / returned, and when).
 *  - Module 11: "Copy from last session" for the teacher.
 * Every panel hides itself when its data cannot be loaded, so the folder pages work exactly as before.
 */
import React, { useCallback, useEffect, useState } from "react";
import {
  copyFolderFromSession,
  getFolderCopySources,
  getFolderDeadlineForCourse,
  getMyFolderDeadlines,
  getFolderHistory,
  getFolderReviews,
  saveFolderReviews,
} from "../api/qualityApi";
import { showAlert, showConfirm } from "../utils/dialogs";
import { folderDisplayName } from "../utils/helpers";

const pick = (o, camel, pascal) => (o ? o[camel] ?? o[pascal] : undefined);

/** Loads the section reviews of one course folder (null when not available). */
export function useFolderReviews(offeredCourseId) {
  const [data, setData] = useState(null);
  const reload = useCallback(async () => {
    if (!offeredCourseId) return;
    try {
      setData(await getFolderReviews(offeredCourseId));
    } catch {
      setData(null);
    }
  }, [offeredCourseId]);
  useEffect(() => {
    reload();
  }, [reload]);
  return { data, reload };
}

/** Small "★ 4/5" chip for a section row. */
export function RatingChip({ review }) {
  if (!review) return null;
  return (
    <span
      title={review.feedback || "HOD rating"}
      className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800"
    >
      {review.rating ? `★ ${review.rating}/5` : "HOD note"}
    </span>
  );
}

/** Five stars; click to choose (read only when onChange is missing). */
export function Stars({ value, onChange }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`Rating ${value || 0} of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          role={onChange ? "button" : undefined}
          tabIndex={onChange ? 0 : undefined}
          onClick={onChange ? () => onChange(n === value ? null : n) : undefined}
          onKeyDown={onChange ? (e) => (e.key === "Enter" ? onChange(n === value ? null : n) : null) : undefined}
          className={`text-lg leading-none ${onChange ? "cursor-pointer" : ""} ${n <= (value || 0) ? "text-amber-500" : "text-gray-300"}`}
        >
          ★
        </span>
      ))}
    </span>
  );
}

/** One section row: stars + feedback (HOD) or the saved review (teacher / Director). */
function SectionReviewRow({ folder, review, editable, draft, onDraft }) {
  if (!editable && !review) return null;
  const rating = editable ? draft?.rating ?? null : review?.rating ?? null;
  const feedback = editable ? draft?.feedback ?? "" : review?.feedback ?? "";
  const changed =
    editable && ((rating ?? null) !== (review?.rating ?? null) || (feedback || "") !== (review?.feedback || ""));

  return (
    <div className={`border-b border-gray-100 py-3 last:border-b-0 ${changed ? "bg-amber-50/40" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-gray-900">
          {folderDisplayName(folder)}
          {changed ? <span className="ml-2 text-[11px] font-medium text-amber-700">not saved</span> : null}
        </p>
        <Stars value={rating} onChange={editable ? (v) => onDraft({ rating: v, feedback }) : undefined} />
      </div>
      {editable ? (
        <textarea
          rows={2}
          maxLength={1000}
          value={feedback}
          onChange={(e) => onDraft({ rating, feedback: e.target.value })}
          placeholder="Feedback for the teacher (optional)"
          className="mt-2 min-h-[44px] w-full rounded-xl border border-gray-200 px-3 py-2 text-sm"
        />
      ) : review?.feedback ? (
        <p className="mt-1 whitespace-pre-line text-sm text-gray-700">{review.feedback}</p>
      ) : null}
      {review ? (
        <p className="mt-1 text-[11px] text-gray-400">
          {review.reviewerName} · {new Date(review.updatedAt).toLocaleString()}
        </p>
      ) : null}
    </div>
  );
}

/** Average of the given star values (null when none). */
function averageOf(values) {
  const v = values.filter((x) => x != null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
}

/**
 * Card with the rating / feedback of every section.
 * editable=true (HOD of the program): stars + feedback box per section and ONE Save button for all of them.
 * editable=false (teacher, Director): only the reviewed sections are listed.
 */
export function FolderSectionReviews({ offeredCourseId, folders = [], reviewsData, onChanged, title, readOnly = false }) {
  const editable = Boolean(reviewsData?.canEdit) && !readOnly;
  const reviews = reviewsData?.reviews || [];
  const byDir = new Map(reviews.map((r) => [r.directoryId, r]));
  const [drafts, setDrafts] = useState({});
  const [saving, setSaving] = useState(false);

  // Start every row from the saved review (again after each save / reload).
  useEffect(() => {
    const next = {};
    (reviewsData?.reviews || []).forEach((r) => {
      next[r.directoryId] = { rating: r.rating ?? null, feedback: r.feedback ?? "" };
    });
    setDrafts(next);
  }, [reviewsData]);

  if (!reviewsData) return null;
  if (!editable && reviews.length === 0) return null;

  const knownIds = new Set(folders.map((f) => pick(f, "directoryId", "DirectoryId")));
  const extra = reviews.filter((r) => !knownIds.has(r.directoryId));

  const changedItems = editable
    ? folders
        .map((f) => pick(f, "directoryId", "DirectoryId"))
        .filter((id) => {
          const d = drafts[id] || { rating: null, feedback: "" };
          const r = byDir.get(id);
          return (d.rating ?? null) !== (r?.rating ?? null) || (d.feedback || "").trim() !== (r?.feedback || "");
        })
        .map((id) => ({ directoryId: id, rating: drafts[id]?.rating ?? null, feedback: drafts[id]?.feedback ?? "" }))
    : [];

  // Live average while the HOD is choosing stars; saved average otherwise.
  const avg = editable
    ? averageOf(folders.map((f) => drafts[pick(f, "directoryId", "DirectoryId")]?.rating ?? null))
    : reviewsData.averageRating;
  const ratedCount = editable
    ? folders.filter((f) => drafts[pick(f, "directoryId", "DirectoryId")]?.rating != null).length
    : reviewsData.ratedCount;

  const saveAll = async () => {
    if (changedItems.length === 0) return;
    try {
      setSaving(true);
      const res = await saveFolderReviews(offeredCourseId, changedItems);
      showAlert("Saved", res?.message || "Reviews saved.");
      onChanged?.();
    } catch (err) {
      showAlert("Error", err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-5 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold text-gray-900">{title || (editable ? "Rate each section" : "HOD feedback on this folder")}</h2>
        <p className="text-sm font-semibold text-amber-700">
          {avg != null ? `★ ${Number(avg).toFixed(1)} / 5` : <span className="font-normal text-gray-500">No rating yet</span>}
          {avg != null ? <span className="ml-1 text-xs font-normal text-gray-500">({ratedCount} rated)</span> : null}
        </p>
      </div>
      {editable ? (
        <p className="mt-1 text-xs text-gray-500">
          Optional. Click the stars (click again to clear) and write feedback, then press Save once. The teacher gets one
          notification.
        </p>
      ) : null}
      <div className="mt-2">
        {folders.map((folder) => {
          const id = pick(folder, "directoryId", "DirectoryId");
          return (
            <SectionReviewRow
              key={id}
              folder={folder}
              review={byDir.get(id)}
              editable={editable}
              draft={drafts[id]}
              onDraft={(d) => setDrafts((prev) => ({ ...prev, [id]: d }))}
            />
          );
        })}
        {extra.map((r) => (
          <SectionReviewRow
            key={`x${r.directoryId}`}
            folder={{ directoryId: r.directoryId, directoryName: r.directoryName }}
            review={r}
            editable={false}
          />
        ))}
      </div>
      {editable ? (
        <div className="sticky bottom-0 mt-3 flex flex-wrap items-center justify-end gap-3 border-t border-gray-100 bg-white pt-3">
          <span className="text-xs text-gray-500">
            {changedItems.length ? `${changedItems.length} section(s) changed` : "No changes"}
          </span>
          <button
            type="button"
            disabled={saving || changedItems.length === 0}
            onClick={saveAll}
            className="rounded-xl bg-emerald-700 px-5 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            {saving ? "Saving…" : "Save all reviews"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

/** Teacher: "Submit this folder by <date>" (hidden when the HOD set no deadline). */
export function FolderDeadlineBanner({ offeredCourseId, submitted = false }) {
  const [info, setInfo] = useState(null);
  useEffect(() => {
    if (!offeredCourseId) return undefined;
    let alive = true;
    getFolderDeadlineForCourse(offeredCourseId)
      .then((res) => alive && setInfo(res))
      .catch(() => alive && setInfo(null));
    return () => {
      alive = false;
    };
  }, [offeredCourseId]);
  if (!info?.folderDeadline) return null;
  const days = info.daysLeft;
  const date = new Date(`${info.folderDeadline}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  const tone = submitted
    ? "border-emerald-200 bg-emerald-50 text-emerald-900"
    : days < 0
      ? "border-red-200 bg-red-50 text-red-800"
      : days <= 7
        ? "border-amber-200 bg-amber-50 text-amber-900"
        : "border-sky-200 bg-sky-50 text-sky-900";
  const note = submitted
    ? "Submitted."
    : days < 0
      ? `Deadline passed ${-days} day(s) ago.`
      : days === 0
        ? "Due today."
        : `${days} day(s) left.`;
  return (
    <div className={`mt-4 rounded-2xl border px-4 py-3 text-sm ${tone}`}>
      <span className="font-semibold">Folder submission deadline: {date}</span>
      <span className="ml-2">{note}</span>
    </div>
  );
}

/**
 * Teacher dashboard: every upcoming folder deadline (until the date has passed), with the teacher's course
 * sections and whether each folder is submitted. Hidden when the HOD set no deadline.
 */
export function TeacherDeadlineReminder({ onOpenCourse }) {
  const [items, setItems] = useState([]);
  useEffect(() => {
    let alive = true;
    getMyFolderDeadlines()
      .then((res) => alive && setItems(Array.isArray(res) ? res : []))
      .catch(() => alive && setItems([]));
    return () => {
      alive = false;
    };
  }, []);
  if (items.length === 0) return null;

  return (
    <div className="mt-4 space-y-3">
      {items.map((d) => {
        const date = new Date(`${d.folderDeadline}T00:00:00`).toLocaleDateString(undefined, {
          weekday: "short",
          day: "numeric",
          month: "short",
          year: "numeric",
        });
        const allDone = d.pending === 0;
        const tone = allDone
          ? "border-emerald-200 bg-emerald-50"
          : d.daysLeft <= 3
            ? "border-red-200 bg-red-50"
            : d.daysLeft <= 7
              ? "border-amber-200 bg-amber-50"
              : "border-sky-200 bg-sky-50";
        const left = d.daysLeft === 0 ? "Due today" : d.daysLeft === 1 ? "1 day left" : `${d.daysLeft} days left`;
        return (
          <div key={d.sessionId} className={`rounded-2xl border px-4 py-3 ${tone}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="text-sm font-semibold text-gray-900">
                Course folder deadline: {date}
                <span className="ml-2 font-normal text-gray-600">
                  {d.programCode} · {d.sessionTitle}
                </span>
              </p>
              <span className={`text-sm font-semibold ${allDone ? "text-emerald-800" : d.daysLeft <= 3 ? "text-red-700" : "text-gray-800"}`}>
                {allDone ? "All submitted ✓" : `${left} · ${d.pending} folder(s) not submitted`}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {d.courses.map((c) => (
                <button
                  key={c.offeredCourseId}
                  type="button"
                  onClick={() => onOpenCourse?.(c)}
                  title={c.submitted ? `Folder ${String(c.folderStatus).toLowerCase()}` : "Open the course folder"}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold ${
                    c.submitted
                      ? "border-emerald-300 bg-white text-emerald-800"
                      : "border-gray-300 bg-white text-gray-800"
                  }`}
                >
                  {c.submitted ? "✓ " : ""}
                  {c.courseCode} {c.sectionName}
                  {c.submitted ? "" : " · not submitted"}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

const ACTION_STYLE = {
  Uploaded: "bg-emerald-50 text-emerald-800 border-emerald-200",
  Copied: "bg-sky-50 text-sky-800 border-sky-200",
  Deleted: "bg-red-50 text-red-700 border-red-200",
  Submitted: "bg-indigo-50 text-indigo-800 border-indigo-200",
  Approved: "bg-emerald-100 text-emerald-900 border-emerald-300",
  Returned: "bg-amber-50 text-amber-800 border-amber-200",
  Unlocked: "bg-gray-50 text-gray-700 border-gray-200",
};

/** Collapsible folder history (loads when opened). */
export function FolderHistoryPanel({ offeredCourseId }) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next) {
      try {
        setError("");
        setRows(await getFolderHistory(offeredCourseId));
      } catch (err) {
        setError(err.message || "History is not available.");
        setRows([]);
      }
    }
  };

  return (
    <div className="mt-5 rounded-2xl border border-gray-200 bg-white shadow-sm">
      <button
        type="button"
        onClick={toggle}
        className="flex w-full items-center justify-between rounded-2xl px-4 py-3 text-left text-sm font-semibold text-gray-900 hover:bg-gray-50"
      >
        <span>Folder history</span>
        <span className="text-gray-400">{open ? "▲ Hide" : "▼ Show"}</span>
      </button>
      {open ? (
        <div className="border-t border-gray-100 px-4 pb-3">
          {rows == null ? (
            <p className="py-3 text-sm text-gray-500">Loading…</p>
          ) : error ? (
            <p className="py-3 text-sm text-gray-500">{error}</p>
          ) : rows.length === 0 ? (
            <p className="py-3 text-sm text-gray-500">No history yet. New uploads, deletes, copies and reviews will appear here.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {rows.map((h) => (
                <li key={h.historyId} className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-start sm:gap-3">
                  <span className={`w-fit shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold ${ACTION_STYLE[h.action] || ACTION_STYLE.Unlocked}`}>
                    {h.action}
                  </span>
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="break-words text-gray-900">
                      {h.fileName || (h.action === "Submitted" ? "Whole folder" : "Folder")}
                      {h.directoryName ? <span className="text-gray-500"> · {h.directoryName}</span> : null}
                    </p>
                    {h.note ? <p className="break-words text-xs text-gray-500">{h.note}</p> : null}
                  </div>
                  <p className="shrink-0 text-xs text-gray-500">
                    {h.actorName} · {new Date(h.createdAt).toLocaleString()}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}

/** Teacher card: copy hand-uploaded files from an earlier offering of this course (hidden when none). */
export function CopyFromLastSession({ offeredCourseId, onCopied }) {
  const [sources, setSources] = useState([]);
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getFolderCopySources(offeredCourseId)
      .then((rows) => {
        if (cancelled) return;
        setSources(rows || []);
        if (rows?.length) setSelected(String(rows[0].offeredCourseId));
      })
      .catch(() => !cancelled && setSources([]));
    return () => {
      cancelled = true;
    };
  }, [offeredCourseId]);

  if (!sources.length) return null;
  const source = sources.find((s) => String(s.offeredCourseId) === selected);

  const copy = async () => {
    if (!source) return;
    const ok = await showConfirm(
      "Copy from last session",
      `Copy ${source.fileCount} file(s) from ${source.sessionTitle} (${source.sectionName}) into this folder? ` +
        "Files with the same name are skipped. Nothing is overwritten or deleted.",
    );
    if (!ok) return;
    try {
      setBusy(true);
      const res = await copyFolderFromSession(offeredCourseId, source.offeredCourseId);
      const skippedText = res.skipped ? ` ${res.skipped} skipped.` : "";
      showAlert("Copy finished", `${res.message}${skippedText}`);
      onCopied?.();
    } catch (err) {
      showAlert("Error", err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mb-4 rounded-2xl border border-sky-200 bg-sky-50 p-4">
      <p className="text-sm font-semibold text-sky-900">Copy from last session (optional)</p>
      <p className="mt-0.5 text-xs text-sky-800">
        Reuse the files you uploaded yourself when you taught this course before (not Quiz / Assignment / Exam
        files and not auto-generated files).
      </p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <select
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
          className="min-h-[40px] flex-1 rounded-xl border border-sky-200 bg-white px-3 py-2 text-sm"
        >
          {sources.map((s) => (
            <option key={s.offeredCourseId} value={s.offeredCourseId}>
              {s.sessionTitle} · {s.sectionName} ({s.programCode}) — {s.fileCount} file(s)
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={busy || !source}
          onClick={copy}
          className="shrink-0 rounded-xl bg-sky-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
        >
          {busy ? "Copying…" : "Copy files"}
        </button>
      </div>
      {source?.sections?.length ? (
        <p className="mt-2 text-xs text-sky-800">Sections: {source.sections.join(", ")}</p>
      ) : null}
    </div>
  );
}
