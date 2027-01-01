/** Page frame for HOD screens: sidebar menu, program switcher, header and logout. */
import React, { useContext, useEffect } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext.jsx";
import { HodProgramProvider, useHodProgram } from "../context/HodProgramContext.jsx";
import LoggedInUserBar from "../components/LoggedInUserBar.jsx";
import ScreenPages from "../components/ScreenPages.jsx";
import AppBrandMark from "../components/AppBrandMark.jsx";
import ProgramSwitcher from "../components/ProgramSwitcher.jsx";
import WorkModeToggle from "../components/WorkModeToggle.jsx";
import { getAuthDisplayName, getAuthRoleLabel } from "../utils/helpers";
import { sidebarNavClassFromActive } from "../styles/sidebarNav";
import { useSidebarDrawer } from "../hooks/useSidebarDrawer";

/** Removes trailing slashes from a path ("/" stays "/"). */
function normalizePath(path) {
  return String(path || "/").replace(/\/+$/, "") || "/";
}

/** True when the current path is exactly the target path. */
function isExactPath(pathname, target) {
  return normalizePath(pathname) === normalizePath(target);
}

/** True when the current path is the target or a page under it. */
function isPathOrChild(pathname, target) {
  const current = normalizePath(pathname);
  const base = normalizePath(target);
  return current === base || current.startsWith(`${base}/`);
}

/** Sidebar icon: grid (dashboard). */
function SidebarIconGrid() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h7v7H4V6zm9 0h7v7h-7V6zM4 15h7v5H4v-5zm9 0h7v5h-7v-5z" />
    </svg>
  );
}

/** Sidebar icon: academic cap. */
function SidebarIconAcademic() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 14l9-5-9-5-9 5 9 5zm0 0l6.16-3.422A12.083 12.083 0 0112 21.5c-2.305 0-4.463-.65-6.16-1.922L12 14z" />
    </svg>
  );
}

/** Sidebar icon: users. */
function SidebarIconUsers() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a4 4 0 00-4-4h-1m-4 6H2v-2a4 4 0 014-4h3m4-8a4 4 0 11-8 0 4 4 0 018 0zm7 4a3 3 0 10-6 0 3 3 0 006 0z" />
    </svg>
  );
}

/** Sidebar icon: folder. */
function SidebarIconFolder() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
    </svg>
  );
}

/** Sidebar icon: chart. */
function SidebarIconChart() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  );
}

/** Sidebar icon: clipboard. */
function SidebarIconClipboard() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
    </svg>
  );
}

/** Sidebar icon: check mark. */
function SidebarIconCheck() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );
}

/** Dropdown to choose which program the HOD is working on. */
function HodProgramSwitcher() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { programs, selectedProgramId, loading, loadFailed, setSelectedProgramId } = useHodProgram();

  // Keep context in sync when browsing nested /hod/program/:programId routes.
  // A program that is not this HOD's own sends them back to their home page.
  useEffect(() => {
    const match = pathname.match(/^\/hod\/program\/(\d+)/);
    if (!match) return;
    const id = Number(match[1]);
    if (loading || loadFailed) return;
    if (!programs.some((p) => p.programId === id)) {
      navigate("/hod", { replace: true });
      return;
    }
    if (Number.isFinite(id) && id > 0 && id !== selectedProgramId) {
      setSelectedProgramId(id);
    }
  }, [pathname, selectedProgramId, setSelectedProgramId, programs, loading, loadFailed, navigate]);

  // Changes the selected program (and refreshes the page data for it).
  const handleChange = (e) => {
    const nextId = Number(e.target.value);
    if (!Number.isFinite(nextId) || nextId <= 0) return;
    const nextProgram = programs.find((p) => p.programId === nextId);
    setSelectedProgramId(nextId);

    if (pathname.startsWith("/hod/program/")) {
      navigate(`/hod/program/${nextId}/menu`, {
        replace: true,
        state: { program: nextProgram },
      });
    }
  };

  return (
    <ProgramSwitcher
      programs={programs}
      selectedProgramId={selectedProgramId}
      loading={loading}
      onChange={handleChange}
    />
  );
}

/** The sidebar, top bar and page area for HOD screens. */
function HodLayoutInner() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { sidebarOpen, openSidebar, closeSidebar } = useSidebarDrawer();
  const { programs, loading: programsLoading, loadFailed } = useHodProgram();

  const displayName = getAuthDisplayName(user, "HOD");
  const roleLabel = getAuthRoleLabel(user, "HOD");

  // Logs out and goes to the login page.
  const handleLogout = async () => {
    closeSidebar();
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-page">
      {sidebarOpen && (
        <div
          className="app-sidebar-backdrop"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      )}

      <aside className={`app-sidebar${sidebarOpen ? " app-sidebar--open" : ""}`}>
        <div className="app-sidebar-brand justify-between">
          <div className="flex items-center gap-3">
            <AppBrandMark />
            <div>
              <p className="text-sm font-bold text-white">Folder Management</p>
              <p className="text-xs font-medium text-white/70">System</p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeSidebar}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/70 transition hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <nav className="app-sidebar-nav" onClick={closeSidebar}>
          <NavLink to="/hod" end className={sidebarNavClassFromActive(isExactPath(pathname, "/hod"))}>
            <SidebarIconGrid />
            Home
          </NavLink>
          <NavLink to="/hod/programs" className={sidebarNavClassFromActive(isPathOrChild(pathname, "/hod/programs"))}>
            <SidebarIconAcademic />
            Programs
          </NavLink>
          <NavLink to="/hod/clo-approvals" className={sidebarNavClassFromActive(isPathOrChild(pathname, "/hod/clo-approvals"))}>
            <SidebarIconCheck />
            Approvals
          </NavLink>
          <NavLink to="/hod/graders" className={sidebarNavClassFromActive(isExactPath(pathname, "/hod/graders"))}>
            <SidebarIconUsers />
            Graders
          </NavLink>
          <NavLink to="/hod/allocation" end className={sidebarNavClassFromActive(isExactPath(pathname, "/hod/allocation"))}>
            <SidebarIconClipboard />
            Allocation
          </NavLink>
          <NavLink to="/hod/paper-questions" className={sidebarNavClassFromActive(isExactPath(pathname, "/hod/paper-questions"))}>
            <span className="w-5 text-center text-lg leading-none">✎</span>
            Paper Questions
          </NavLink>
          <NavLink to="/hod/plo-results" className={sidebarNavClassFromActive(isExactPath(pathname, "/hod/plo-results"))}>
            <SidebarIconChart />
            PLO Results
          </NavLink>
          <NavLink to="/hod/transcripts" className={sidebarNavClassFromActive(isExactPath(pathname, "/hod/transcripts"))}>
            <SidebarIconAcademic />
            Transcripts
          </NavLink>
          <NavLink to="/hod/clo-trend" className={sidebarNavClassFromActive(isExactPath(pathname, "/hod/clo-trend"))}>
            <span className="w-5 text-center text-lg leading-none">↗</span>
            CLO Trend
          </NavLink>
          <NavLink
            to="/hod/submitted-folders"
            className={sidebarNavClassFromActive(isPathOrChild(pathname, "/hod/submitted-folders"))}
          >
            <SidebarIconFolder />
            Submitted Folders
          </NavLink>
          <NavLink to="/hod/teacher-requests" className={sidebarNavClassFromActive(isExactPath(pathname, "/hod/teacher-requests"))}>
            <SidebarIconClipboard />
            Teacher Requests
          </NavLink>
        </nav>

        <div className="app-sidebar-footer">
          <div className="app-sidebar-user">
            <div className="app-sidebar-avatar">
              {displayName.charAt(0).toUpperCase() || "H"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-white">{displayName}</p>
              <p className="truncate text-xs text-white/70">{roleLabel}</p>
            </div>
          </div>
          <button type="button" onClick={handleLogout} className="app-logout-btn">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Logout
          </button>
        </div>
      </aside>

      <main className="min-h-screen w-full min-w-0 flex-1 bg-page">
        <LoggedInUserBar
          roleFallback="HOD"
          profilePath="/hod/profile"
          notificationsPath="/hod/notifications"
          leading={
            <div className="flex min-w-0 items-center gap-2">
              <HodProgramSwitcher />
              <WorkModeToggle current="hod" />
            </div>
          }
          onMenuClick={openSidebar}
        />
        {!programsLoading && !loadFailed && programs.length === 0 ? (
          <p className="mx-4 mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900 sm:mx-6 lg:mx-8 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
            You have no programs yet. Open Programs and add your first program.
          </p>
        ) : null}
        <ScreenPages />
        <Outlet />
      </main>
    </div>
  );
}

/** HOD layout wrapped in the program provider. */
export default function HodLayout() {
  return (
    <HodProgramProvider>
      <HodLayoutInner />
    </HodProgramProvider>
  );
}
