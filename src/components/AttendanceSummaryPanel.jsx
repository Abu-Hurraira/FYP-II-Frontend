/**
 * Module 2 (optional): attendance % of each student and the short-attendance list.
 * The rule (default 75%) is set by the HOD on the program's Quality Settings page.
 * Hidden when the summary cannot be loaded, so the attendance page works as before.
 */
import React, { useEffect, useState } from "react";
import { getAttendanceSummary } from "../api/qualityApi";

export default function AttendanceSummaryPanel({ offeredCourseId, refreshKey }) {
  const [data, setData] = useState(null);
  const [onlyShort, setOnlyShort] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!offeredCourseId) return undefined;
    getAttendanceSummary(offeredCourseId)
      .then((res) => !cancelled && setData(res))
      .catch(() => !cancelled && setData(null));
    return () => {
      cancelled = true;
    };
  }, [offeredCourseId, refreshKey]);

  if (!data) return null;
  const rule = Number(data.shortAttendancePercent);
  const students = (data.students || []).filter((s) => !onlyShort || s.isShort);

  return (
    <div className="mt-6 rounded-2xl border border-gray-100 bg-white p-4 shadow-card dark:border-[#1b2c2e] dark:bg-[#0c181a]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">Attendance percentage</h2>
          <p className="mt-0.5 text-xs text-gray-500">
            Short attendance = below {rule}% (set by the HOD) · {data.totalClasses} class date(s) · Leave counts as
            not attended
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              data.shortCount > 0 ? "bg-red-100 text-red-800" : "bg-emerald-100 text-emerald-800"
            }`}
          >
            {data.shortCount} short
          </span>
          <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-700 dark:text-gray-200">
            <input type="checkbox" checked={onlyShort} onChange={(e) => setOnlyShort(e.target.checked)} />
            Only short students
          </label>
        </div>
      </div>

      {students.length === 0 ? (
        <p className="py-6 text-center text-sm text-gray-500">
          {onlyShort ? "No student is short of attendance." : "No attendance marked yet."}
        </p>
      ) : (
        <div className="mt-3 max-h-[420px] overflow-auto rounded-xl border border-gray-100 dark:border-[#1b2c2e]">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead className="sticky top-0 bg-gray-50 text-xs text-gray-600 dark:bg-[#122427] dark:text-gray-300">
              <tr>
                <th className="px-3 py-2">ARID</th>
                <th className="px-3 py-2">Student</th>
                <th className="px-3 py-2 text-center">Present</th>
                <th className="px-3 py-2 text-center">Absent</th>
                <th className="px-3 py-2 text-center">Leave</th>
                <th className="px-3 py-2 text-center">%</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.studentId} className="border-t border-gray-100 dark:border-[#1b2c2e]">
                  <td className="px-3 py-1.5 text-xs text-gray-600 dark:text-gray-300">{s.aridNo}</td>
                  <td className="px-3 py-1.5 text-gray-900 dark:text-white">{s.fullName}</td>
                  <td className="px-3 py-1.5 text-center">{s.present}</td>
                  <td className="px-3 py-1.5 text-center">{s.absent}</td>
                  <td className="px-3 py-1.5 text-center">{s.leave}</td>
                  <td className="px-3 py-1.5 text-center">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        s.isShort ? "bg-red-100 text-red-800" : "bg-emerald-50 text-emerald-800"
                      }`}
                    >
                      {Number(s.percent).toFixed(1)}%{s.isShort ? " · Short" : ""}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
