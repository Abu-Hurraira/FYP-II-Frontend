/**
 * Student course page extras (optional):
 *  - Module 2: my attendance % and a warning when it is below the HOD's rule.
 *  - Module 4: my feedback about the teacher (only the Director sees it, without my name).
 * Each card hides itself when its data cannot be loaded.
 */
import React, { useEffect, useState } from "react";
import { getMyAttendance, getMyTeacherFeedback, saveMyTeacherFeedback } from "../api/qualityApi";
import { showAlert } from "../utils/dialogs";
import { Stars } from "./FolderQualityPanels.jsx";

function AttendanceCard({ offeredCourseId }) {
  const [data, setData] = useState(null);
  useEffect(() => {
    let cancelled = false;
    getMyAttendance(offeredCourseId)
      .then((res) => !cancelled && setData(res))
      .catch(() => !cancelled && setData(null));
    return () => {
      cancelled = true;
    };
  }, [offeredCourseId]);

  if (!data) return null;
  const hasData = data.total > 0;
  return (
    <div
      className={`rounded-2xl border p-4 shadow-card ${
        data.isShort
          ? "border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/40"
          : "border-gray-200 bg-white dark:border-[#1b2c2e] dark:bg-[#0d181a]"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-base font-bold text-gray-900 dark:text-white">My Attendance</h3>
        <span className={`text-lg font-black ${data.isShort ? "text-red-700" : "text-emerald-700"}`}>
          {hasData ? `${Number(data.percent).toFixed(1)}%` : "–"}
        </span>
      </div>
      <p className="mt-1 text-xs font-semibold text-gray-600 dark:text-gray-300">
        {hasData
          ? `Present ${data.present} of ${data.total} classes · Absent ${data.absent} · Leave ${data.leave}`
          : "No attendance marked yet."}
      </p>
      {data.isShort ? (
        <p className="mt-2 text-sm font-semibold text-red-800 dark:text-red-300">
          Short attendance: you are below {Number(data.shortAttendancePercent)}%. Please attend the coming classes.
        </p>
      ) : hasData ? (
        <p className="mt-1 text-xs text-gray-500">Minimum required: {Number(data.shortAttendancePercent)}%</p>
      ) : null}
    </div>
  );
}

function TeacherFeedbackCard({ offeredCourseId }) {
  const [data, setData] = useState(null);
  const [rating, setRating] = useState(null);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getMyTeacherFeedback(offeredCourseId)
      .then((res) => {
        if (cancelled) return;
        setData(res);
        setRating(res?.rating ?? null);
        setComment(res?.comment ?? "");
      })
      .catch(() => !cancelled && setData(null));
    return () => {
      cancelled = true;
    };
  }, [offeredCourseId]);

  if (!data) return null;

  const save = async () => {
    if (!rating) {
      showAlert("Feedback", "Please choose 1 to 5 stars.");
      return;
    }
    try {
      setSaving(true);
      const res = await saveMyTeacherFeedback(offeredCourseId, rating, comment);
      setData({ ...data, given: true, rating, comment });
      setOpen(false);
      showAlert("Feedback", res?.message || "Saved.");
    } catch (err) {
      showAlert("Error", err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-card dark:border-[#1b2c2e] dark:bg-[#0d181a]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-gray-900 dark:text-white">Feedback about your teacher</h3>
          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">{data.teacherName}</p>
        </div>
        {data.given && !open ? <Stars value={data.rating} /> : null}
      </div>
      <p className="mt-1 text-xs text-gray-500">{data.privacyNote}</p>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-3 rounded-xl border border-emerald-600 bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800"
        >
          {data.given ? "Change my feedback" : "Give feedback"}
        </button>
      ) : (
        <div className="mt-3 space-y-2">
          <Stars value={rating} onChange={setRating} />
          <textarea
            rows={3}
            maxLength={1000}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="What is good, and what can be better? (optional)"
            className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm dark:border-[#1b2c2e] dark:bg-[#071113] dark:text-white"
          />
          <div className="flex gap-2">
            <button
              type="button"
              disabled={saving}
              onClick={save}
              className="rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Saving…" : "Save feedback"}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 dark:text-gray-200"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function StudentCourseExtras({ offeredCourseId }) {
  return (
    <div className="mt-5 grid gap-3 lg:grid-cols-2">
      <AttendanceCard offeredCourseId={offeredCourseId} />
      <TeacherFeedbackCard offeredCourseId={offeredCourseId} />
    </div>
  );
}
