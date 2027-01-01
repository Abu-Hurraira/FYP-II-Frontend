/**
 * "Student | Grader" switch in the top bar, the same idea as the "HOD | Teacher" switch.
 *
 * Shown only to a person who has BOTH a student account and a grader account (linked by ARID number).
 * It uses the switch that already exists: AuthContext.switchRole -> POST /api/Auth/switch-role.
 * That gives a new token for the other account, so the backend rules for each role stay the same.
 */
import React, { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext.jsx";
import { showAlert } from "../utils/dialogs";

/** True when the logged-in account has a linked account of the given role ("student" or "grader"). */
export function hasLinkedRole(user, role) {
  return (user?.linkedRoles ?? []).some((r) => String(r).toLowerCase() === role);
}

/** current = "student" or "grader" (the portal that is open now). */
export default function StudentGraderToggle({ current }) {
  const { user, switchRole } = useContext(AuthContext);
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  // The other role this person can switch to. No linked account = no toggle.
  const other = current === "student" ? "grader" : "student";
  if (!hasLinkedRole(user, other)) return null;

  // Swaps the session to the other account and opens its home page.
  const choose = async (mode) => {
    if (mode === current || busy) return;
    try {
      setBusy(true);
      await switchRole(mode === "grader" ? "Grader" : "Student");
      navigate(mode === "grader" ? "/grader" : "/student", { replace: true });
    } catch (error) {
      showAlert("Switch", error.message || "Could not switch the account.");
    } finally {
      setBusy(false);
    }
  };

  const base = "px-3 py-1.5 text-xs font-bold transition whitespace-nowrap focus:outline-none disabled:opacity-60";
  const idle =
    "bg-white text-gray-600 hover:bg-gray-50 dark:bg-[#0c181a] dark:text-gray-300 dark:hover:bg-[#122427]";
  // Inline colours for the active side: the app's global button styles would otherwise turn it into an outline.
  const activeStyle = { backgroundColor: "#059669", color: "#ffffff" };

  const option = (mode, label, extra = "") => (
    <button
      type="button"
      onClick={() => choose(mode)}
      disabled={busy}
      aria-pressed={current === mode}
      style={current === mode ? activeStyle : undefined}
      className={`${base} ${extra} ${current === mode ? "" : idle}`}
    >
      {busy && mode !== current ? "Opening…" : label}
    </button>
  );

  return (
    <div
      role="group"
      aria-label="Work as"
      className="flex shrink-0 overflow-hidden rounded-xl border border-gray-200/90 shadow-xs dark:border-[#1b2c2e]"
    >
      {option("student", "Student")}
      {option("grader", "Grader", "border-l border-gray-200/90 dark:border-[#1b2c2e]")}
    </div>
  );
}
