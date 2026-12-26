/**
 * HOD page showing a submitted course folder: its sections with file counts and progress; open a section to
 * see its files.
 */
import React, { useCallback, useContext, useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { getHodSubmittedFolderOverview } from "../../api/hodFolderReviewApi";
import { AuthContext } from "../../context/AuthContext.jsx";
import PageBackButton from "../../components/PageBackButton.jsx";
import {
  FolderHistoryPanel,
  FolderSectionReviews,
  RatingChip,
  useFolderReviews,
} from "../../components/FolderQualityPanels.jsx";
import theme from "../../styles/theme";
import { showAlert } from "../../utils/dialogs";
import { folderDisplayName, formatSubmittedFolderLabel } from "../../utils/helpers";

/** Reads a value by its camelCase or PascalCase name. */
function pick(obj, camel, pascal, fallback = undefined) {
  if (!obj) return fallback;
  return obj[camel] ?? obj[pascal] ?? fallback;
}

/** The submitted folder detail page. */
export default function HodSubmittedFolderDetailScreen() {
  const { user } = useContext(AuthContext);
  const { offeredCourseId: oc } = useParams();
  const offeredCourseId = Number(oc);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  // The Director opens this page under /director/folders, the HOD under /hod/submitted-folders.
  const folderBase = pathname.startsWith("/director") ? "/director/folders" : "/hod/submitted-folders";

  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // Optional: HOD rating + feedback per section (the Director sees it read only).
  const { data: reviewsData, reload: reloadReviews } = useFolderReviews(offeredCourseId);

  // Loads the submitted folder overview.
  const loadOverview = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const result = await getHodSubmittedFolderOverview(offeredCourseId);
      setOverview(result);
    } catch (err) {
      setOverview(null);
      setError(err.message || "Could not load submitted folder.");
      showAlert("Error", err.message);
    } finally {
      setLoading(false);
    }
  }, [offeredCourseId]);

  // Loads the overview when the page opens.
  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  if (loading && !overview) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div
          className="h-12 w-12 animate-spin rounded-full border-4 border-gray-200 border-t-transparent"
          style={{ borderTopColor: theme.colors.primary }}
        />
      </div>
    );
  }

  const isCreated = Boolean(pick(overview, "isCreated", "IsCreated"));
  const folders = pick(overview, "folders", "Folders", []) || [];
  const folderStatus = pick(overview, "folderStatus", "FolderStatus", "");
  const courseTitle = pick(overview, "courseTitle", "CourseTitle", "Folder");

  if (error || !isCreated) {
    return (
      <div className="min-h-full bg-page">
        <div className="flex flex-wrap items-start gap-3 border-b border-gray-200 bg-white px-4 py-3.5 sm:px-6 lg:px-8">
          <PageBackButton className="mt-0.5" />
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-semibold text-gray-900">Submitted Folder</h1>
          </div>
        </div>
        <p className="py-16 text-center text-sm text-gray-500">
          {error || "Folder not found or not awaiting HOD review."}
        </p>
      </div>
    );
  }

  const folderLabel = formatSubmittedFolderLabel(overview);
  const statusText = folderStatus || "Submitted";

  return (
    <div className="min-h-full bg-page">
      <div className="flex flex-wrap items-start gap-3 border-b border-gray-200 bg-white px-4 py-3.5 sm:px-6 lg:px-8">
        <PageBackButton className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-xl font-semibold text-gray-900">{courseTitle}</h1>
          <p className="mt-0.5 text-xs text-gray-500">{user?.roleName || "HOD"} · Read only</p>
        </div>
      </div>

      <div className="w-full px-4 pb-8 pt-3 sm:px-6 lg:px-8">
        <div className="mb-4 rounded-xl bg-emerald-100 p-4 text-center">
          <p className="font-extrabold text-emerald-800">{statusText} folder — view only</p>
          {folderLabel ? <p className="mt-1 text-sm text-emerald-900">{folderLabel}</p> : null}
        </div>

        <div className="space-y-2.5">
          {folders.map((folder) => (
            <button
              key={pick(folder, "directoryId", "DirectoryId")}
              type="button"
              onClick={() =>
                navigate(`${folderBase}/${offeredCourseId}/folder/${pick(folder, "directoryId", "DirectoryId")}`, {
                  state: {
                    folder,
                    courseTitle,
                  },
                })
              }
              className="flex w-full min-h-[48px] items-center rounded-2xl border border-gray-100 bg-white shadow-card px-4 py-3 text-left shadow-sm transition hover:bg-brand-muted/40"
            >
              {(() => {
                const count = pick(folder, "fileCount", "FileCount", 0);
                return (
                  <>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-gray-900">
                        {folderDisplayName(folder)}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {count} {count === 1 ? "file" : "files"}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2.5">
                      <RatingChip
                        review={(reviewsData?.reviews || []).find(
                          (r) => r.directoryId === pick(folder, "directoryId", "DirectoryId"),
                        )}
                      />
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          count > 0
                            ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                            : "border border-gray-200 bg-gray-50 text-gray-500"
                        }`}
                      >
                        {count} {count === 1 ? "file" : "files"}
                      </span>
                      <span className="shrink-0 text-xl text-gray-300">›</span>
                    </div>
                  </>
                );
              })()}
            </button>
          ))}
        </div>

        {folders.length === 0 && (
          <p className="py-10 text-center text-sm text-gray-500">No folder sections found.</p>
        )}

        <FolderSectionReviews
          offeredCourseId={offeredCourseId}
          folders={folders}
          reviewsData={reviewsData}
          onChanged={reloadReviews}
        />
        <FolderHistoryPanel offeredCourseId={offeredCourseId} />
      </div>
    </div>
  );
}
