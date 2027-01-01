/** Page frame for the grader workspace: sidebar, back-to-student-portal button and logout. */
import React, { useContext, useState } from "react";
import { showAlert } from "../utils/dialogs";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext.jsx";
import LoggedInUserBar from "../components/LoggedInUserBar.jsx";
import ScreenPages from "../components/ScreenPages.jsx";
import StudentGraderToggle from "../components/StudentGraderToggle.jsx";
import AppBrandMark from "../components/AppBrandMark.jsx";
import { getAuthDisplayName, getAuthRoleLabel } from "../utils/helpers";
import { sidebarNavClass } from "../styles/sidebarNav";
import { useSidebarDrawer } from "../hooks/useSidebarDrawer";

/** Grader workspace layout (a grader is also a student; their home is the student portal). */
export default function GraderLayout() {
  const { user, logout, switchRole } = useContext(AuthContext);
  const [switching, setSwitching] = useState(false);
  // A grader is also a student: the student portal is their home, the grader workspace is a tab inside it.
  const isAlsoStudent = (user?.linkedRoles ?? []).some((r) => String(r).toLowerCase() === "student");

  // Switches back to the student account and opens the student portal.
  const backToStudentPortal = async () => {
    if (switching) return;
    try {
      setSwitching(true);
      await switchRole("Student");
      navigate("/student", { replace: true });
    } catch (error) {
      showAlert("Student Portal", error.message || "Could not open the student portal.");
    } finally {
      setSwitching(false);
    }
  };
  const navigate = useNavigate();
  const { sidebarOpen, openSidebar, closeSidebar } = useSidebarDrawer();
  const displayName = getAuthDisplayName(user, "Grader");
  const roleLabel = getAuthRoleLabel(user, "Grader");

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
          {isAlsoStudent && (
            <>
              <button
                type="button"
                onClick={backToStudentPortal}
                disabled={switching}
                className={`${sidebarNavClass({ isActive: false })} w-full text-left disabled:opacity-60`}
              >
                <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                {switching ? "Opening…" : "Student Portal"}
              </button>
              <div className="mx-3 my-2 border-t border-white/15" />
              <p className="px-4 pb-1 text-[10px] font-black uppercase tracking-wider text-white/50">Grader</p>
            </>
          )}
          <NavLink to="/grader" end className={sidebarNavClass}>
            <svg className="h-5 w-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
            </svg>
            Grader Dashboard
          </NavLink>
        </nav>
        <div className="app-sidebar-footer">
          <div className="app-sidebar-user">
            <div className="app-sidebar-avatar">{displayName.charAt(0).toUpperCase() || "G"}</div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-white">{displayName}</p>
              <p className="truncate text-xs text-white/70">{roleLabel}</p>
            </div>
          </div>
          <button type="button" onClick={handleLogout} className="app-logout-btn">
            Logout
          </button>
        </div>
      </aside>
      <main className="min-h-screen w-full min-w-0 flex-1 bg-page">
        <LoggedInUserBar
          roleFallback="Grader"
          profilePath="/grader/profile"
          leading={<StudentGraderToggle current="grader" />}
          onMenuClick={openSidebar}
        />
        <ScreenPages />
        <Outlet />
      </main>
    </div>
  );
}
