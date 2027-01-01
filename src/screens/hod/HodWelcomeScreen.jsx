/**
 * HOD home page: course cards of the selected program with weekly progress and folder status, search, status
 * filter and endless scrolling.
 */
import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  deduplicateHodCourses,
  getHodDashboardCoursesPage,
  getOfferedCoursesFallbackPage,
} from "../../api/hodApi";
import { AuthContext } from "../../context/AuthContext.jsx";
import { COURSES_CACHE_KEY, useHodProgram } from "../../context/HodProgramContext.jsx";
import DashboardWelcomeBanner from "../../components/DashboardWelcomeBanner.jsx";
import AppSelect from "../../components/AppSelect.jsx";
import { folderStatusLabel } from "../../utils/weeklyProgressHelpers";
import { showAlert } from "../../utils/dialogs";
import { getAuthDisplayName, getAuthUserId } from "../../utils/helpers";
import { getHodContentReviewQueue } from "../../api/hodContentReviewApi";

const PAGE_SIZE = 12;

/** Reads the cached first page of courses for this program (sessionStorage). */
function readCoursesCache(programId) {
  try {
    const raw = sessionStorage.getItem(COURSES_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed?.items) || parsed.items.length === 0) return null;
    if (programId != null && Number(parsed.programId) !== Number(programId)) return null;
    return parsed;
  } catch {
    return null;
  }
}

/** Saves the first page of courses in sessionStorage for a fast next visit. */
function writeCoursesCache(payload) {
  try {
    sessionStorage.setItem(COURSES_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage issues
  }
}

const AVATAR_PALETTES = [
  { gradient: "from-emerald-600 to-teal-500", bar: "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]", text: "text-emerald-400" },
  { gradient: "from-purple-600 to-indigo-500", bar: "bg-purple-500 shadow-[0_0_10px_rgba(168,85,247,0.5)]", text: "text-purple-400" },
  { gradient: "from-blue-600 to-cyan-500", bar: "bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]", text: "text-blue-400" },
  { gradient: "from-amber-600 to-yellow-500", bar: "bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]", text: "text-amber-400" },
  { gradient: "from-cyan-600 to-teal-500", bar: "bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.5)]", text: "text-cyan-400" },
  { gradient: "from-pink-600 to-rose-500", bar: "bg-pink-500 shadow-[0_0_10px_rgba(236,72,153,0.5)]", text: "text-pink-400" },
];

/** Picks a colour set for an avatar from a name (always the same for the same name). */
function getPalette(name = "") {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const index = Math.abs(hash) % AVATAR_PALETTES.length;
  return AVATAR_PALETTES[index];
}

/** Initials from a name. */
function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "U";
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** One course card: teacher, section, weekly progress bar, folder status and buttons. */
function CourseMonitorCard({ course, onOpen, onWeekly, onCompare }) {
  const pct = Math.round(course.weeklyProgressPercentage || 0);
  const status = folderStatusLabel(course);
  const isOpen = status === "Open";
  const initials = getInitials(course.teacherName || "Teacher");
  const palette = getPalette(course.teacherName || "");

  return (
    <article className="group relative flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-500/40 hover:shadow-lg dark:border-[#1b2c2e] dark:bg-[#0d181a]">
      <div>
        {/* Top Header Row */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {/* Initials Avatar */}
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br ${palette.gradient} text-sm font-bold text-white shadow-sm`}
            >
              {initials}
            </div>
            <div className="min-w-0">
              <h3 className="truncate text-base font-bold text-gray-900 dark:text-white">
                {course.teacherName || "Teacher"}
              </h3>
              <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                {course.sectionName || "Section"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                isOpen
                  ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-400 dark:border dark:border-emerald-500/30"
                  : "bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-400 dark:border dark:border-blue-500/30"
              }`}
            >
              {status}
            </span>
            <button
              type="button"
              onClick={onOpen}
              className="flex h-7 w-7 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800 dark:hover:text-gray-200"
              title="Options"
            >
              <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
              </svg>
            </button>
          </div>
        </div>

        {/* Course Title */}
        <div className="mt-4">
          <h4 className="line-clamp-1 text-sm font-bold text-gray-800 dark:text-gray-200">
            {course.courseTitle || "Course Title"}
          </h4>
        </div>

        {/* Progress Bar & Percentage */}
        <div className="mt-3">
          <div className="mb-1.5 flex items-center justify-end">
            <span className="text-xs font-extrabold text-gray-900 dark:text-gray-200">
              {pct}% <span className="font-normal text-gray-400">Progress</span>
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
            <div
              className={`h-2 rounded-full transition-all duration-500 ${palette.bar}`}
              style={{ width: `${Math.min(Math.max(pct, 0), 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Footer Controls */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3.5 dark:border-gray-800/80">
        <button
          type="button"
          onClick={onWeekly}
          className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 transition hover:text-emerald-600 dark:text-gray-400 dark:hover:text-emerald-400"
        >
          <svg className="h-3.5 w-3.5 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <span>CLOs & Weekly Content</span>
        </button>

        <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onCompare}
          title="Compare weekly topics with the other sections"
          className="rounded-xl bg-gray-100 px-3.5 py-1.5 text-xs font-bold text-gray-700 transition hover:bg-emerald-600 hover:text-white dark:bg-[#122023] dark:text-gray-200 dark:border dark:border-[#1b2c2e] dark:hover:bg-emerald-600 dark:hover:text-white"
        >
          Compare
        </button>
        <button
          type="button"
          onClick={onOpen}
          className="flex items-center gap-1.5 rounded-xl bg-gray-100 px-3.5 py-1.5 text-xs font-bold text-gray-700 transition hover:bg-emerald-600 hover:text-white dark:bg-[#122023] dark:text-gray-200 dark:border dark:border-[#1b2c2e] dark:hover:bg-emerald-600 dark:hover:text-white"
        >
          <span>View</span>
          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
          </svg>
        </button>
        </div>
      </div>
    </article>
  );
}

/** Grey placeholder card shown while loading. */
function CourseMonitorCardSkeleton() {
  return (
    <article className="flex animate-pulse flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-card dark:border-[#1b2c2e] dark:bg-[#0d181a]">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-11 w-11 shrink-0 rounded-full bg-gray-200 dark:bg-gray-800" />
            <div className="min-w-0">
              <div className="h-4 w-28 rounded bg-gray-200 dark:bg-gray-800" />
              <div className="mt-2 h-3 w-16 rounded bg-gray-100 dark:bg-gray-800/80" />
            </div>
          </div>
          <div className="h-5 w-16 rounded-full bg-gray-200 dark:bg-gray-800" />
        </div>
        <div className="mt-4 h-4 w-3/4 rounded bg-gray-200 dark:bg-gray-800" />
        <div className="mt-3 h-2 w-full rounded-full bg-gray-100 dark:bg-gray-800" />
      </div>
      <div className="mt-5 h-8 w-full rounded-xl bg-gray-100 dark:bg-gray-800/80" />
    </article>
  );
}

/** The HOD home page. */
export default function HodWelcomeScreen() {
  const { user } = useContext(AuthContext);
  const { selectedProgramId, selectedProgram, loading: programsLoading } = useHodProgram();
  const navigate = useNavigate();
  // Cached first page of courses (shown instantly while fresh data loads).
  const cachedFirstPage = useMemo(
    () => (selectedProgramId ? readCoursesCache(selectedProgramId) : null),
    [selectedProgramId]
  );
  const [courses, setCourses] = useState(() => cachedFirstPage?.items ?? []);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState(cachedFirstPage?.page ?? 0);
  const [hasMore, setHasMore] = useState(cachedFirstPage?.hasMore ?? true);
  const [totalCount, setTotalCount] = useState(cachedFirstPage?.totalCount ?? 0);

  const [search, setSearch] = useState(() => {
    try {
      return sessionStorage.getItem("hodWelcomeSearch") || "";
    } catch {
      return "";
    }
  });
  const [debouncedSearch, setDebouncedSearch] = useState(search);
  const [selectedStatus, setSelectedStatus] = useState("All Status");
  const [viewMode, setViewMode] = useState("grid"); // 'grid' | 'list'

  const sentinelRef = useRef(null);
  const loadingMoreRef = useRef(false);
  const requestIdRef = useRef(0);

  const displayName = getAuthDisplayName(user, "Head of Department");
  const hodUserId = getAuthUserId(user);
  const [pendingApprovalsCount, setPendingApprovalsCount] = useState(0);

  // Loads the number of submissions waiting for the HOD's approval.
  useEffect(() => {
    if (!hodUserId) return;
    getHodContentReviewQueue(hodUserId)
      .then((q) => setPendingApprovalsCount(Array.isArray(q) ? q.length : 0))
      .catch(() => setPendingApprovalsCount(0));
  }, [hodUserId]);

  // Waits 300 ms after typing before searching.
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Remembers the search text for this browser tab.
  useEffect(() => {
    try {
      sessionStorage.setItem("hodWelcomeSearch", search);
    } catch {
      // Ignore storage issues
    }
  }, [search]);

  // Adds new courses to the list without duplicates.
  const mergeCourses = useCallback((existing, incoming) => {
    return deduplicateHodCourses([...(existing || []), ...(incoming || [])]);
  }, []);

  // Loads one page of course cards (replace or append) for the program and search text.
  const loadPage = useCallback(
    async (nextPage, { replace = false, searchTerm = "" } = {}) => {
      if (!selectedProgramId) {
        setCourses([]);
        setLoading(false);
        setHasMore(false);
        setTotalCount(0);
        return;
      }

      const requestId = ++requestIdRef.current;

      if (replace) {
        setLoading(true);
        setHasMore(true);
      } else {
        if (loadingMoreRef.current) return;
        loadingMoreRef.current = true;
        setLoadingMore(true);
      }

      try {
        let result;
        try {
          result = await getHodDashboardCoursesPage({
            page: nextPage,
            pageSize: PAGE_SIZE,
            search: searchTerm,
            lite: false,
            hodUserId: user?.userId,
            programId: selectedProgramId,
          });
        } catch {
          result = await getOfferedCoursesFallbackPage({
            page: nextPage,
            pageSize: PAGE_SIZE,
            search: searchTerm,
            programId: selectedProgramId,
          });
        }

        if (requestId !== requestIdRef.current) return;

        setCourses((prev) => (replace ? result.items : mergeCourses(prev, result.items)));
        setPage(result.page);
        setHasMore(Boolean(result.hasMore));
        setTotalCount(result.totalCount ?? result.items.length);
        setLoading(false);
        setLoadingMore(false);
        loadingMoreRef.current = false;

        if (replace && !searchTerm && result.items.length > 0) {
          writeCoursesCache({
            programId: selectedProgramId,
            items: result.items,
            page: result.page,
            hasMore: result.hasMore,
            totalCount: result.totalCount,
          });
        }
      } catch (error) {
        if (requestId === requestIdRef.current) {
          showAlert("Error", error.message);
          setLoading(false);
          setLoadingMore(false);
          loadingMoreRef.current = false;
        }
      }
    },
    [mergeCourses, user?.userId, selectedProgramId]
  );

  // Reloads from page 1 when the search text or program changes.
  useEffect(() => {
    if (programsLoading) return;
    loadPage(1, { replace: true, searchTerm: debouncedSearch });
  }, [debouncedSearch, loadPage, programsLoading, selectedProgramId]);

  // Loads the next page when the user scrolls to the bottom of the list.
  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || loading || !hasMore || !selectedProgramId) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting) && hasMore && !loadingMoreRef.current) {
          loadPage(page + 1, { searchTerm: debouncedSearch });
        }
      },
      { root: null, rootMargin: "240px", threshold: 0 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [loading, hasMore, page, debouncedSearch, loadPage, selectedProgramId]);

  // Courses filtered by the chosen folder status.
  const filteredCourses = useMemo(() => {
    return courses.filter((c) => {
      if (selectedStatus !== "All Status") {
        const st = folderStatusLabel(c);
        if (st.toLowerCase() !== selectedStatus.toLowerCase()) return false;
      }
      return true;
    });
  }, [courses, selectedStatus]);

  return (
    <div className="min-h-full bg-page">
      <div className="w-full px-4 pb-10 pt-4 sm:px-6 lg:px-8">
        <DashboardWelcomeBanner name={displayName} />

        {pendingApprovalsCount > 0 && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50/90 p-4 shadow-sm dark:border-amber-800/40 dark:bg-amber-950/40">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-200/80 text-xl text-amber-900 shadow-xs dark:bg-amber-900/60 dark:text-amber-200">
                ⏳
              </span>
              <div>
                <p className="text-sm font-bold text-amber-950 dark:text-amber-200">
                  {pendingApprovalsCount} pending submission{pendingApprovalsCount === 1 ? "" : "s"} awaiting your approval
                </p>
                <p className="mt-0.5 text-xs text-amber-900/80 dark:text-amber-400">
                  Weekly content and course mappings have been submitted by teachers for review.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate("/hod/clo-approvals")}
              className="app-btn-primary rounded-xl px-4 py-2.5 text-xs font-bold shadow-sm"
            >
              Review Approvals →
            </button>
          </div>
        )}

        {/* Courses Section Header & Controls */}
        <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white">Courses</h2>
            <p className="mt-0.5 text-xs font-semibold text-gray-500 dark:text-gray-400">
              {selectedProgram
                ? `${selectedProgram.programCode || selectedProgram.programName} · monitor teacher progress`
                : "Select a program to monitor teacher progress"}
              {!loading && totalCount > 0 ? ` · showing ${filteredCourses.length} of ${totalCount}` : ""}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* View Mode Buttons */}
            <div className="flex items-center rounded-xl border border-gray-200 bg-white p-1 dark:border-[#1b2c2e] dark:bg-[#0d181a]">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`flex h-7 w-7 items-center justify-center rounded-lg transition ${
                  viewMode === "grid" ? "bg-emerald-600 text-white" : "text-gray-400 hover:text-white"
                }`}
                title="Grid View"
              >
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M5 3a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2H5zM5 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2H5zM11 5a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2V5a2 2 0 00-2-2h-2zM11 11a2 2 0 00-2 2v2a2 2 0 002 2h2a2 2 0 002-2v-2a2 2 0 00-2-2h-2z" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={`flex h-7 w-7 items-center justify-center rounded-lg transition ${
                  viewMode === "list" ? "bg-emerald-600 text-white" : "text-gray-400 hover:text-white"
                }`}
                title="List View"
              >
                <svg className="h-4 w-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M3 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zm0 4a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                </svg>
              </button>
            </div>

            {/* Status Dropdown */}
            <AppSelect
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 outline-none dark:border-[#1b2c2e] dark:bg-[#0d181a] dark:text-gray-200"
            >
              <option value="All Status">All Status</option>
              <option value="Open">Open</option>
              <option value="Submitted">Submitted</option>
              <option value="Pending">Pending</option>
            </AppSelect>

            {/* Search Input */}
            <div className="w-full sm:w-64">
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search teacher, section..."
                className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2 text-xs font-semibold focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 dark:border-[#1b2c2e] dark:bg-[#0d181a] dark:text-gray-100"
              />
            </div>
          </div>
        </div>

        {/* Courses Cards List/Grid */}
        <div className="mt-5">
          {loading && courses.length === 0 ? (
            <p className="py-10 text-center text-sm text-gray-500 dark:text-gray-400">
              Loading courses…
            </p>
          ) : (
            <>
              <div className={viewMode === "grid" ? "grid gap-5 sm:grid-cols-2 xl:grid-cols-3" : "space-y-3"}>
                {filteredCourses.map((course) => (
                  <CourseMonitorCard
                    key={`${course.offeredCourseId}-${course.sectionName}-${course.courseTitle}`}
                    course={course}
                    onOpen={() => navigate(`/hod/offered-course/${course.offeredCourseId}/progress`)}
                    onWeekly={() => navigate(`/hod/offered-course/${course.offeredCourseId}/weekly`)}
                    onCompare={() => navigate(`/hod/offered-course/${course.offeredCourseId}/compare`)}
                  />
                ))}
              </div>

              {filteredCourses.length === 0 && (
                <p className="py-16 text-center text-gray-500 dark:text-gray-400">
                  {!selectedProgramId
                    ? "Select a program from the top bar to load its courses."
                    : debouncedSearch.trim() || selectedStatus !== "All Status"
                      ? "No courses match your active search/filters."
                      : "No offered courses for this program. Add them under Programs → Sessions."}
                </p>
              )}

              <div ref={sentinelRef} className="h-8 w-full" aria-hidden />

              {loadingMore && (
                <div className={viewMode === "grid" ? "mt-5 grid gap-5 sm:grid-cols-2 xl:grid-cols-3" : "mt-3 space-y-3"}>
                  {Array.from({ length: 3 }, (_, i) => (
                    <CourseMonitorCardSkeleton key={`more-${i}`} />
                  ))}
                </div>
              )}

              {!hasMore && filteredCourses.length > 0 && (
                <p className="py-4 text-center text-xs text-gray-400">All courses loaded</p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
