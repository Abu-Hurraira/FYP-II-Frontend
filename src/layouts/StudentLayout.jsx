/**
 * Page frame for the student portal: sidebar menu, grader-workspace button (if the student is also a grader)
 * and logout.
 */
import React, { useContext, useState } from "react";
import { showAlert } from "../utils/dialogs";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext.jsx";
import LoggedInUserBar from "../components/LoggedInUserBar.jsx";
import ScreenPages from "../components/ScreenPages.jsx";
import StudentGraderToggle from "../components/StudentGraderToggle.jsx";
import AppBrandMark from "../components/AppBrandMark.jsx";
import { getAuthDisplayName } from "../utils/helpers";
import { sidebarNavClass } from "../styles/sidebarNav";
import { useSidebarDrawer } from "../hooks/useSidebarDrawer";

/** Sidebar icon: grid. */
function IconGrid() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h7v7H4V6zm9 0h7v7h-7V6zM4 15h7v5H4v-5zm9 0h7v5h-7v-5z" />
    </svg>
  );
}

/** Sidebar icon: chart. */
function IconChart() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  );
}

/** Sidebar icon: user. */
function IconUser() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
    </svg>
  );
}

/** Sidebar icon: clipboard with check. */
function IconClipboardCheck() {
  return (
    <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
    </svg>
  );
}

/** Student portal layout. */
export default function StudentLayout() {
  const { user, logout, switchRole } = useContext(AuthContext);
  const [switching, setSwitching] = useState(false);
  const isAlsoGrader = (user?.linkedRoles ?? []).some((r) => String(r).toLowerCase() === "grader");

  // Switches to the linked grader account and opens the grader workspace.
  const openGraderWorkspace = async () => {
    if (switching) return;
    try {
      setSwitching(true);
      await switchRole("Grader");
      navigate("/grader", { replace: true });
    } catch (error) {
      showAlert("Grader", error.message || "Could not open the grader workspace.");
    } finally {
      setSwitching(false);
    }
  };
  const navigate = useNavigate();
  const { sidebarOpen, openSidebar, closeSidebar } = useSidebarDrawer();
  const displayName = getAuthDisplayName(user, "Student");
  const aridNo = user?.aridNo ?? user?.AridNo ?? "";

  // Logs out and goes to the login page.
  const handleLogout = async () => {
    closeSidebar();
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="flex min-h-screen bg-page">
      {sidebarOpen && <div className="app-sidebar-backdrop" onClick={closeSidebar} aria-hidden="true" />}

      <aside className={`app-sidebar${sidebarOpen ? " app-sidebar--open" : ""}`}>
        <div className="app-sidebar-brand justify-between">
          <div className="flex items-center gap-3">
            <AppBrandMark />
            <div>
              <p className="text-sm font-bold text-white">Folder Management</p>
              <p className="text-xs font-medium text-white/70">Student Portal</p>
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
          <NavLink to="/student" end className={sidebarNavClass}>
            <IconGrid />
            My Courses
          </NavLink>
          <NavLink to="/student/plo-results" className={sidebarNavClass}>
            <IconChart />
            PLO Results
          </NavLink>
          <NavLink to="/student/transcript" className={sidebarNavClass}>
            <IconClipboardCheck />
            Transcript
          </NavLink>
          <NavLink to="/student/profile" className={sidebarNavClass}>
            <IconUser />
            Profile
          </NavLink>
          {isAlsoGrader && (
            <>
              <div className="mx-3 my-2 border-t border-white/15" />
              <p className="px-4 pb-1 text-[10px] font-black uppercase tracking-wider text-white/50">Grader</p>
              <button type="button" onClick={openGraderWorkspace} disabled={switching} className={`${sidebarNavClass({ isActive: false })} w-full text-left disabled:opacity-60`}>
                <IconClipboardCheck />
                {switching ? "Opening…" : "Grader"}
              </button>
            </>
          )}
        </nav>

        <div className="app-sidebar-footer">
          <div className="app-sidebar-user">
            <div className="app-sidebar-avatar">{displayName.charAt(0).toUpperCase() || "S"}</div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-white">{displayName}</p>
              <p className="truncate text-xs text-white/70">{aridNo || "Student"}</p>
            </div>
          </div>
          <button type="button" onClick={handleLogout} className="app-logout-btn">
            Logout
          </button>
        </div>
      </aside>

      <main className="min-h-screen w-full min-w-0 flex-1 bg-page">
        <LoggedInUserBar
          roleFallback="Student"
          profilePath="/student/profile"
          leading={<StudentGraderToggle current="student" />}
          onMenuClick={openSidebar}
        />
        <ScreenPages />
        <Outlet />
      </main>
    </div>
  );
}
