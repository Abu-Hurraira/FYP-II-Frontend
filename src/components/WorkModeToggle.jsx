import React, { useContext } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext.jsx";

/** HOD accounts also teach: they can work either as HOD or as Teacher. */
export function isHodUser(user) {
  const roleId = Number(user?.roleId ?? user?.RoleId ?? user?.role?.roleId ?? NaN);
  if (roleId === 4) return true;
  const roleName = String(user?.roleName ?? user?.RoleName ?? user?.role?.roleName ?? user?.role ?? "")
    .replace(/[\s_-]/g, "")
    .toLowerCase();
  return roleName === "hod";
}

/** localStorage key for the HOD's chosen work mode. */
function storageKey(user) {
  return `hodWorkMode.${user?.userId ?? user?.UserId ?? "anonymous"}`;
}

/** "hod" (default) or "teacher" — the mode an HOD last chose. */
export function getHodWorkMode(user) {
  try {
    return localStorage.getItem(storageKey(user)) === "teacher" ? "teacher" : "hod";
  } catch {
    return "hod";
  }
}

/** Saves the HOD's work mode (hod or teacher). */
function setHodWorkMode(user, mode) {
  try {
    localStorage.setItem(storageKey(user), mode);
  } catch {
    // ignore
  }
}

/** Segmented "HOD | Teacher" switch, shown only to HOD users. */
export default function WorkModeToggle({ current }) {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  if (!isHodUser(user)) return null;

  // Switches work mode and opens the HOD or Teacher home page.
  const choose = (mode) => {
    if (mode === current) return;
    setHodWorkMode(user, mode);
    navigate(mode === "teacher" ? "/teacher" : "/hod", { replace: true });
  };

  const base =
    "px-3 py-1.5 text-xs font-bold transition whitespace-nowrap focus:outline-none";
  const active = "bg-emerald-600 text-white";
  const idle =
    "bg-white text-gray-600 hover:bg-gray-50 dark:bg-[#0c181a] dark:text-gray-300 dark:hover:bg-[#122427]";

  return (
    <div
      role="group"
      aria-label="Work as"
      className="flex shrink-0 overflow-hidden rounded-xl border border-gray-200/90 shadow-xs dark:border-[#1b2c2e]"
    >
      <button
        type="button"
        onClick={() => choose("hod")}
        aria-pressed={current === "hod"}
        className={`${base} ${current === "hod" ? active : idle}`}
      >
        HOD
      </button>
      <button
        type="button"
        onClick={() => choose("teacher")}
        aria-pressed={current === "teacher"}
        className={`${base} border-l border-gray-200/90 dark:border-[#1b2c2e] ${current === "teacher" ? active : idle}`}
      >
        Teacher
      </button>
    </div>
  );
}
