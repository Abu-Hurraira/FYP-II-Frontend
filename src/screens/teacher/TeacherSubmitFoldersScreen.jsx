/** Teacher page listing their course folders with status: open a folder or download an approved one as a zip. */
import React, { useCallback, useContext, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { downloadApprovedFolderZip, enrichCoursesWithFolderReview, getAllTeacherCourses } from "../../api/teacherApi";
import { useHodProgram } from "../../context/HodProgramContext.jsx";
import { AuthContext } from "../../context/AuthContext.jsx";
import PageBackButton from "../../components/PageBackButton.jsx";
import { showAlert } from "../../utils/dialogs";
import theme from "../../styles/theme";
import {
  teacherFolderStatusBadgeClass,
  teacherFolderSubmissionStatus,
} from "../../utils/weeklyProgressHelpers";
/** The submit folders page. */
export default function TeacherSubmitFoldersScreen() {
  const { user } = useContext(AuthContext);
  const [searchParams] = useSearchParams();
  const fromQuery = searchParams.get("teacherUserId");
  const teacherUserId =
    fromQuery != null && fromQuery !== "" ? Number(fromQuery) || user?.userId : user?.userId;

  const navigate = useNavigate();
  const { selectedProgramId, loading: programsLoading } = useHodProgram();
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState(null);

  // Downloads an approved folder as a zip file.
  const handleDownload = async (event, item) => {
    event.stopPropagation();
    if (downloadingId) return;
    try {
      setDownloadingId(item.offeredCourseId);
      const programCode = item.programCode ? ` (${item.programCode})` : "";
      await downloadApprovedFolderZip(
        item.offeredCourseId,
        teacherUserId,
        `${item.courseTitle} - ${item.sectionName}${programCode} Course Folder.zip`
      );
    } catch (error) {
      showAlert("Download failed", error.message);
    } finally {
      setDownloadingId(null);
    }
  };

  // Loads the teacher's courses with their folder status.
  const loadCourses = useCallback(async () => {
    if (!teacherUserId) {
      setLoading(false);
      return;
    }
    if (programsLoading) return;

    try {
      setLoading(true);
      setCourses([]);
      const result = await getAllTeacherCourses(teacherUserId, selectedProgramId);
      const enriched = await enrichCoursesWithFolderReview(result);
      setCourses(enriched);
    } catch (error) {
      showAlert("Error", error.message);
    } finally {
      setLoading(false);
    }
  }, [teacherUserId, selectedProgramId, programsLoading]);

  // Loads courses when the page opens.
  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  return (
    <div className="min-h-full bg-page">
      <div className="flex flex-wrap items-start gap-3 border-b border-gray-200 bg-white px-4 py-3.5 sm:px-6 lg:px-8">
        <PageBackButton className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-semibold text-gray-900">Submit folders</h1>
          <p className="mt-0.5 text-xs text-gray-500">{user?.fullName || user?.name || "Teacher"}</p>
          <p className="mt-2 text-sm text-gray-600">
            Upload files to any of your sections. No HOD permission is required. A section locks only
            after you submit it and HOD approves it.
          </p>
        </div>
      </div>

      <div className="w-full px-4 pb-8 pt-3 sm:px-6 lg:px-8">
        {loading ? (
          <div className="flex justify-center py-20">
            <div
              className="h-12 w-12 animate-spin rounded-full border-4 border-gray-200 border-t-transparent"
              style={{ borderTopColor: theme.colors.primary }}
            />
          </div>
        ) : (
          <div className="flex flex-col gap-2.5 pt-2">
            {courses.map((item) => {
              const status = teacherFolderSubmissionStatus(item);
              // Opens the course folder page.
              const openFolder = () =>
                navigate(
                  `/teacher/course/${item.offeredCourseId}/folder?teacherUserId=${teacherUserId ?? ""}`,
                  { state: { folderStatus: status } }
                );
              return (
              <div
                key={item.offeredCourseId}
                role="button"
                tabIndex={0}
                onClick={openFolder}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openFolder();
                  }
                }}
                className={`flex min-h-[48px] cursor-pointer items-center rounded-2xl border px-4 py-3 text-left shadow-card shadow-sm transition ${
                  status === "Approved"
                    ? "border-emerald-200 bg-emerald-50 hover:bg-emerald-100/70"
                    : "border-gray-100 bg-white hover:bg-brand-muted/40"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-900">
                    {item.courseTitle} — {item.sectionName}
                  </p>
                  <span
                    className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${teacherFolderStatusBadgeClass(status)}`}
                  >
                    {status}
                  </span>
                </div>
                {/* Always available: downloads the folder as it is right now. */}
                {(
                  <button
                    type="button"
                    onClick={(e) => handleDownload(e, item)}
                    disabled={downloadingId === item.offeredCourseId}
                    title="Download folder with its current contents (ZIP)"
                    aria-label={`Download ${item.courseTitle} ${item.sectionName} folder`}
                    className="mr-2 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-300 bg-white text-emerald-700 transition hover:bg-emerald-600 hover:text-white disabled:opacity-60"
                  >
                    {downloadingId === item.offeredCourseId ? (
                      <span className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-300 border-t-transparent" />
                    ) : (
                      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5 5-5M12 15V3" />
                      </svg>
                    )}
                  </button>
                )}
                <span className="shrink-0 text-xl text-gray-300">›</span>
              </div>
            );
            })}
            {courses.length === 0 && (
              <p className="py-16 text-center text-sm text-gray-500">
                No courses assigned to you yet.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
