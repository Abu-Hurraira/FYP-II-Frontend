/** Page frame for Director screens: sidebar menu, top bar and logout. The Director can only view. */
import React, { useContext } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext.jsx";
import LoggedInUserBar from "../components/LoggedInUserBar.jsx";
import ScreenPages from "../components/ScreenPages.jsx";
import AppBrandMark from "../components/AppBrandMark.jsx";
import { getAuthDisplayName, getAuthRoleLabel } from "../utils/helpers";
import { sidebarNavClassFromActive } from "../styles/sidebarNav";
import { useSidebarDrawer } from "../hooks/useSidebarDrawer";

/** Sidebar links: path, label and a small icon. */
const LINKS = [
  { to: "/director", label: "Home", icon: "▦", exact: true },
  { to: "/director/courses", label: "Courses", icon: "📚" },
  { to: "/director/teachers", label: "HODs & Teachers", icon: "👥" },
  { to: "/director/plo-results", label: "PLO Results", icon: "📊" },
  { to: "/director/transcripts", label: "Transcripts", icon: "🎓" },
  { to: "/director/folder-dashboard", label: "Folder Dashboard", icon: "🗂", also: ["/director/folders"] },
  { to: "/director/program-details", label: "Program Details", icon: "🏛" },
  { to: "/director/clo-trend", label: "CLO Trend", icon: "↗" },
  { to: "/director/teacher-feedback", label: "Student Feedback", icon: "💬" },
  { to: "/director/announcements", label: "Announcements", icon: "📢" },
];

/** True when the current page is this link (or a page under it). */
function isActive(pathname, link) {
  const current = pathname.replace(/\/+$/, "") || "/";
  if (link.exact) return current === link.to;
  return [link.to, ...(link.also || [])].some((to) => current === to || current.startsWith(`${to}/`));
}

/** The sidebar, top bar and page area for Director screens. */
export default function DirectorLayout() {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { sidebarOpen, openSidebar, closeSidebar } = useSidebarDrawer();

  const displayName = getAuthDisplayName(user, "Director");
  const roleLabel = getAuthRoleLabel(user, "Director");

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
              <p className="text-xs font-medium text-white/70">Director</p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeSidebar}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 lg:hidden"
            aria-label="Close navigation menu"
          >
            ✕
          </button>
        </div>

        <nav className="app-sidebar-nav" onClick={closeSidebar}>
          {LINKS.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.exact} className={sidebarNavClassFromActive(isActive(pathname, link))}>
              <span className="w-5 text-center text-base leading-none">{link.icon}</span>
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="app-sidebar-footer">
          <div className="app-sidebar-user">
            <div className="app-sidebar-avatar">{displayName.charAt(0).toUpperCase() || "D"}</div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-white">{displayName}</p>
              <p className="truncate text-xs text-white/70">{roleLabel} · view only</p>
            </div>
          </div>
          <button type="button" onClick={handleLogout} className="app-logout-btn">
            Logout
          </button>
        </div>
      </aside>

      <main className="min-h-screen w-full min-w-0 flex-1 bg-page">
        <LoggedInUserBar
          roleFallback="Director"
          profilePath="/director/profile"
          notificationsPath="/director/notifications"
          onMenuClick={openSidebar}
        />
        <ScreenPages />
        <Outlet />
      </main>
    </div>
  );
}
