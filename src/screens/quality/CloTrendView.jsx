/**
 * Module 6: CLO trend of one course over the sessions of a program (read only).
 * Used by the HOD page (program from the HOD program picker) and the Director page (own program picker).
 */
import React, { useEffect, useState } from "react";
import { getCloTrend, getCloTrendCourses } from "../../api/qualityApi";
import MatrixTools from "../../components/MatrixTools.jsx";

function cellTone(p) {
  if (p == null) return "text-gray-400";
  if (p >= 70) return "text-emerald-700 font-bold";
  if (p >= 50) return "text-amber-700 font-bold";
  return "text-red-700 font-bold";
}

const TREND = {
  up: { text: "▲ Up", cls: "bg-emerald-100 text-emerald-800" },
  down: { text: "▼ Down", cls: "bg-red-100 text-red-800" },
  same: { text: "■ Same", cls: "bg-gray-100 text-gray-700" },
  "n/a": { text: "–", cls: "bg-gray-50 text-gray-500" },
};

export default function CloTrendView({ programId }) {
  const [courses, setCourses] = useState([]);
  const [courseId, setCourseId] = useState("");
  const [trend, setTrend] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setCourses([]);
    setCourseId("");
    setTrend(null);
    setError("");
    if (!programId) return;
    getCloTrendCourses(programId)
      .then((rows) => {
        setCourses(rows || []);
        const first = (rows || []).find((c) => c.sessionsWithResults > 0) || (rows || [])[0];
        if (first) setCourseId(String(first.courseId));
      })
      .catch((err) => setError(err.message));
  }, [programId]);

  useEffect(() => {
    if (!programId || !courseId) return;
    setLoading(true);
    getCloTrend(programId, courseId)
      .then((res) => {
        setTrend(res);
        setError("");
      })
      .catch((err) => {
        setTrend(null);
        setError(err.message);
      })
      .finally(() => setLoading(false));
  }, [programId, courseId]);

  const sessions = trend?.sessions || [];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <span className="text-sm font-semibold text-gray-600">Course:</span>
        <select
          value={courseId}
          onChange={(e) => setCourseId(e.target.value)}
          className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-800 sm:w-auto"
        >
          {courses.map((c) => (
            <option key={c.courseId} value={c.courseId}>
              {c.courseCode} — {c.courseTitle} {c.sessionsWithResults > 0 ? `(${c.sessionsWithResults} session(s) with results)` : "(no results yet)"}
            </option>
          ))}
        </select>
      </div>

      {error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}

      {loading ? (
        <p className="py-10 text-center text-sm text-gray-500">Loading…</p>
      ) : trend ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <h2 className="text-base font-semibold text-gray-900">
            {trend.courseCode} · {trend.courseTitle}
          </h2>
          <p className="mt-0.5 text-xs text-gray-500">
            Saved CLO attainment (average of all sections) in each session, oldest first. Change = last session minus
            the session before.
          </p>
          {trend.note ? <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{trend.note}</p> : null}
          {trend.rows.length === 0 ? (
            <p className="py-6 text-center text-sm text-gray-500">This course has no CLOs yet.</p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full min-w-[560px] text-left text-sm">
                <MatrixTools id="clo-trend" />
                <thead className="bg-gray-50 text-xs text-gray-600">
                  <tr>
                    <th className="px-3 py-2">CLO</th>
                    {sessions.map((s) => (
                      <th key={s.sessionId} className="px-3 py-2 text-center">
                        {s.sessionTitle}
                      </th>
                    ))}
                    <th className="px-3 py-2 text-center">Change</th>
                    {/* MATRIX clo-trend: new heading goes above this line */}
                  </tr>
                </thead>
                <tbody>
                  {trend.rows.map((row) => {
                    const t = TREND[row.trend] || TREND["n/a"];
                    return (
                      <tr key={row.cloCode} className="border-t border-gray-100">
                        <td className="px-3 py-2">
                          <p className="font-semibold text-gray-900">{row.cloCode}</p>
                          {row.cloDescription ? <p className="max-w-xs truncate text-xs text-gray-500" title={row.cloDescription}>{row.cloDescription}</p> : null}
                        </td>
                        {row.values.map((v) => (
                          <td key={v.sessionId} className={`px-3 py-2 text-center ${cellTone(v.percent)}`}>
                            {v.percent == null ? "–" : `${Number(v.percent).toFixed(1)}%`}
                            {v.sections > 0 ? <span className="block text-[10px] font-normal text-gray-400">{v.sections} section(s)</span> : null}
                          </td>
                        ))}
                        <td className="px-3 py-2 text-center">
                          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${t.cls}`}>
                            {t.text}
                            {row.change != null ? ` ${row.change > 0 ? "+" : ""}${Number(row.change).toFixed(1)}` : ""}
                          </span>
                        </td>
                        {/* MATRIX clo-trend: new cell goes above this line */}
                      </tr>
                    );
                  })}
                  {/* MATRIX clo-trend: new row goes above this line */}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
