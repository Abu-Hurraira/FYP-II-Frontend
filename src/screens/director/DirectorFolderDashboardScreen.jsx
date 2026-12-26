/**
 * Director "Folder Dashboard" (module 9): per program how many course folders are submitted, approved,
 * waiting, returned, late, and the average HOD rating; below, every course section.
 * (Also replaces the old "Folders" page: open, download ZIP and send a review are here too.)
 */
import React, { useContext, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { getDirectorFolderDashboard } from "../../api/qualityApi";
import { downloadApprovedFolderZip } from "../../api/teacherApi";
import { AuthContext } from "../../context/AuthContext.jsx";
import { showAlert } from "../../utils/dialogs";
import { getAuthUserId } from "../../utils/helpers";
import useDirectorPrograms from "./useDirectorPrograms";
import { Card, DirectorHeader, ProgramSelect, Spinner, StatusChip } from "./DirectorUi.jsx";

function Stat({ label, value, tone = "text-gray-900" }) {
  return (
    <div className="rounded-xl bg-gray-50 px-3 py-2 dark:bg-[#071113]">
      <p className={`text-lg font-black ${tone}`}>{value}</p>
      <p className="text-[11px] font-semibold text-gray-500">{label}</p>
    </div>
  );
}

const FILTERS = [
  ["all", "All"],
  ["late", "Late"],
  ["notSubmitted", "Not submitted"],
  ["Submitted", "Waiting for HOD"],
  ["Approved", "Approved"],
  ["Rejected", "Returned"],
];

export default function DirectorFolderDashboardScreen() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useContext(AuthContext);
  const { programs } = useDirectorPrograms();
  const [programId, setProgramId] = useState(location.state?.programId ?? null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");

  useEffect(() => {
    setData(null);
    getDirectorFolderDashboard(programId)
      .then((res) => {
        setData(res);
        setError("");
      })
      .catch((err) => setError(err.message));
  }, [programId]);

  // Downloads the whole folder as a ZIP file.
  const download = async (r) => {
    if (downloadingId) return;
    try {
      setDownloadingId(r.offeredCourseId);
      await downloadApprovedFolderZip(
        r.offeredCourseId,
        getAuthUserId(user),
        `${r.courseTitle} - ${r.sectionName} (${r.programCode}) - ${r.teacherName} Course Folder.zip`,
      );
    } catch (e) {
      showAlert("Download failed", e.message);
    } finally {
      setDownloadingId(null);
    }
  };

  // Opens the announcement page with this folder already chosen (one-way review).
  const review = (r) =>
    navigate("/director/announcements", {
      state: { kind: "Review", audience: "Folder", offeredCourseId: r.offeredCourseId },
    });

  const rows = (data?.rows || []).filter((r) =>
    filter === "all" ? true : filter === "late" ? r.isLate : filter === "notSubmitted" ? !r.submitted : r.folderStatus === filter,
  );

  return (
    <div className="min-h-full">
      <DirectorHeader
        title="Folder Dashboard"
        subtitle="Course folders of every department: submitted, approved, late and average HOD rating."
        right={<ProgramSelect programs={programs} value={programId} onChange={setProgramId} allowAll />}
      />
      <div className="w-full space-y-4 px-4 pb-8 pt-4 sm:px-6 lg:px-8">
        {error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
        {!data ? (
          <Spinner />
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {data.programs.map((p) => (
                <Card key={p.programId}>
                  <div className="flex items-baseline justify-between gap-2">
                    <h2 className="text-base font-semibold text-gray-900 dark:text-white">{p.programCode}</h2>
                    <span className="text-xs text-gray-500">{p.total} course section(s)</span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    <Stat label="Submitted" value={p.submitted} />
                    <Stat label="Approved" value={p.approved} tone="text-emerald-700" />
                    <Stat label="Waiting" value={p.pendingReview} tone="text-amber-700" />
                    <Stat label="Returned" value={p.returned} tone="text-red-700" />
                    <Stat label={p.hasDeadline ? "Late" : "Late (no deadline)"} value={p.hasDeadline ? p.late : "–"} tone="text-red-700" />
                    <Stat
                      label="Avg rating"
                      value={
                        p.averageRating != null ? (
                          <span title="Average of the rated folders only">
                            ★{Number(p.averageRating).toFixed(1)}
                            <span className="text-xs font-semibold text-gray-500">/5</span>
                          </span>
                        ) : (
                          "–"
                        )
                      } tone="text-amber-600" />
                  </div>
                  <p className="mt-2 text-xs text-gray-500">{p.notSubmitted} not submitted yet</p>
                </Card>
              ))}
            </div>

            <Card>
              <div className="flex flex-wrap gap-2">
                {FILTERS.map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setFilter(key)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      filter === key ? "border border-emerald-600 bg-emerald-50 text-emerald-800" : "border border-transparent bg-transparent text-gray-600"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div className="mt-3 divide-y divide-gray-100 dark:divide-[#1b2c2e]">
                {rows.length === 0 ? (
                  <p className="py-6 text-center text-sm text-gray-500">Nothing here.</p>
                ) : (
                  rows.map((r) => {
                    const canOpen = r.folderStatus === "Submitted" || r.folderStatus === "Approved";
                    return (
                      <div key={r.offeredCourseId} className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-gray-900 dark:text-white">
                            {r.courseCode} · {r.courseTitle}
                          </p>
                          <p className="text-xs text-gray-500">
                            {r.programCode} · {r.sectionName} · {r.sessionTitle} · {r.teacherName}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <StatusChip status={r.folderStatus === "Not started" || r.folderStatus === "Generated" ? "Open" : r.folderStatus} />
                          {r.isLate ? <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-bold text-red-800">Late</span> : null}
                          {r.averageRating != null ? (
                            <span
                              title="Average of the rated sections only"
                              className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-800"
                            >
                              ★ {Number(r.averageRating).toFixed(1)} / 5 · {r.ratedSections} rated
                            </span>
                          ) : null}
                          <span className="text-xs text-gray-500">
                            {r.firstSubmittedAt ? `Submitted ${new Date(r.firstSubmittedAt).toLocaleDateString()}` : "Not submitted"}
                            {r.folderDeadline ? ` · due ${r.folderDeadline}` : ""}
                          </span>
                          {canOpen ? (
                            <button
                              type="button"
                              onClick={() => navigate(`/director/folders/${r.offeredCourseId}`)}
                              className="rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-700"
                            >
                              Open
                            </button>
                          ) : null}
                          {canOpen ? (
                            <button
                              type="button"
                              onClick={() => download(r)}
                              disabled={downloadingId === r.offeredCourseId}
                              className="rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-700 disabled:opacity-50"
                            >
                              {downloadingId === r.offeredCourseId ? "Downloading…" : "Download ZIP"}
                            </button>
                          ) : null}
                          {canOpen ? (
                            <button
                              type="button"
                              onClick={() => review(r)}
                              className="rounded-lg border border-emerald-300 px-2.5 py-1 text-xs font-semibold text-emerald-800"
                            >
                              Send review
                            </button>
                          ) : null}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </Card>
          </>
        )}
      </div>
    </div>
  );
}
