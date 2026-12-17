/** HOD page listing the sessions of a program: add, edit, delete and open a session. */
import React, { useEffect, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import theme from "../../styles/theme";
import {
  createSession,
  deleteSession,
  getSessionsByProgram,
  updateSession,
} from "../../api/sessionsApi";
import { useHodProgram } from "../../context/HodProgramContext.jsx";
import PageBackButton from "../../components/PageBackButton.jsx";
import HodMintHeader from "../../components/HodMintHeader.jsx";
import AddHeaderButton from "../../components/AddHeaderButton.jsx";
import ListRowActions from "../../components/ListRowActions.jsx";
import { showAlert, showConfirm } from "../../utils/dialogs";

const DEGREE_YEARS = 4;

/** Academic year from a session title, e.g. "Fall 2024" -> "2024-2028". */
function academicYearFromTitle(title) {
  const match = String(title || "").match(/\b((?:19|20)\d{2})\b/);
  if (!match) return "";
  const startYear = Number(match[1]);
  return `${startYear}-${startYear + DEGREE_YEARS}`;
}

/** The sessions page. */
export default function HodSessionsScreen() {
  const { programId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { programs } = useHodProgram();
  const program = location.state?.program;

  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editing, setEditing] = useState(null);
  const [sessionTitle, setSessionTitle] = useState("");
  const [academicYear, setAcademicYear] = useState("");

  const targetProgramId = Number(programId || program?.programId);
  const contextProgram = programs.find((p) => String(p.programId) === String(targetProgramId));
  const effectiveProgram =
    program && String(program.programId) === String(programId)
      ? program
      : contextProgram ||
        (targetProgramId
          ? { programId: targetProgramId, programName: program?.programName }
          : null);

  // Loads the program's sessions.
  const loadSessions = async () => {
    if (!effectiveProgram?.programId) return;
    try {
      setLoading(true);
      const data = await getSessionsByProgram(effectiveProgram.programId);
      setSessions(data || []);
    } catch (error) {
      showAlert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  // Loads sessions when the program changes.
  useEffect(() => {
    loadSessions();
  }, [effectiveProgram?.programId]);

  // Opens the form to add a session.
  const openAdd = () => {
    setEditing(null);
    setSessionTitle("");
    setAcademicYear("");
    setModalVisible(true);
  };

  // Opens the form filled with a session's details for editing.
  const openEdit = (item) => {
    setEditing(item);
    setSessionTitle(item.sessionTitle || item.SessionTitle || "");
    setAcademicYear(item.academicYear || item.AcademicYear || "");
    setModalVisible(true);
  };

  // Creates or updates a session, then reloads.
  const handleSaveSession = async () => {
    if (!sessionTitle.trim()) {
      showAlert("Validation Error", "Session title is required.");
      return;
    }

    try {
      const payload = {
        programId: effectiveProgram.programId,
        sessionTitle: sessionTitle.trim(),
        academicYear: academicYear.trim() || null,
      };
      if (editing) {
        await updateSession(editing.sessionId ?? editing.SessionId, payload);
        showAlert("Saved", "Session updated.");
      } else {
        await createSession(payload);
        showAlert("Saved", "Session created.");
      }
      setModalVisible(false);
      setEditing(null);
      setSessionTitle("");
      setAcademicYear("");
      await loadSessions();
    } catch (error) {
      showAlert("Error", error.message);
    }
  };

  // Deletes a session after confirmation.
  const handleDelete = async (item) => {
    if (
      !(await showConfirm(
        "Delete session",
        `Delete ${item.sessionTitle || item.SessionTitle}? Sections under it may block this.`
      ))
    ) {
      return;
    }
    try {
      await deleteSession(item.sessionId ?? item.SessionId);
      showAlert("Deleted", "Session deleted.");
      await loadSessions();
    } catch (error) {
      showAlert("Error", error.message);
    }
  };

  if (!effectiveProgram) {
    return (
      <div className="min-h-full bg-page">
        <div className="flex flex-wrap items-start gap-3 border-b border-gray-200 bg-white px-4 py-3.5 sm:px-6 lg:px-8">
          <PageBackButton className="mt-0.5" />
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-semibold text-gray-900">Sessions</h1>
            <p className="mt-0.5 text-xs text-gray-500">Program not found in navigation state.</p>
            <button type="button" className="mt-4 font-bold text-brand" onClick={() => navigate("/hod/programs")}>
              Programs
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-page">
      <HodMintHeader
        title="Sessions"
        subtitle="Manage academic sessions and their details."
        action={<AddHeaderButton label="Add Session" onClick={openAdd} />}
        back
      />

      <div className="w-full px-4 pb-8 pt-3 sm:px-6 lg:px-8">
        {loading ? (
          <div className="flex justify-center py-10">
            <div
              className="h-10 w-10 animate-spin rounded-full border-4 border-gray-200 border-t-transparent"
              style={{ borderTopColor: theme.colors.primary }}
            />
          </div>
        ) : (
          <div className="space-y-2.5">
            {sessions.map((item) => {
              const sid = item.sessionId ?? item.SessionId;
              const count = item.sectionCount ?? item.SectionCount ?? 0;
              return (
                <div
                  key={sid}
                  className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-card transition hover:border-emerald-200 dark:border-[#1b2c2e] dark:bg-[#0c181a]"
                >
                  <button
                    type="button"
                    className="group min-w-0 flex-1 text-left"
                    onClick={() =>
                      navigate(
                        `/hod/program/${effectiveProgram.programId}/session/${sid}`,
                        { state: { program: effectiveProgram, session: item } }
                      )
                    }
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      <p className="text-sm font-bold text-gray-900 transition group-hover:text-emerald-700 dark:text-white dark:group-hover:text-emerald-400">
                        {item.sessionTitle || item.SessionTitle}
                      </p>
                    </div>
                    {(item.academicYear || item.AcademicYear) && (
                      <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                        Academic Year: {item.academicYear || item.AcademicYear}
                      </p>
                    )}
                  </button>

                  <div className="flex shrink-0 items-center gap-3">
                    <span
                      title={`${count} ${count === 1 ? "Section" : "Sections"}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-800 shadow-xs dark:border-emerald-700/60 dark:bg-emerald-950/60 dark:text-emerald-300"
                    >
                      <svg
                        className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={2.2}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                        />
                      </svg>
                      {count} {count === 1 ? "Section" : "Sections"}
                    </span>

                    <ListRowActions onEdit={() => openEdit(item)} onDelete={() => handleDelete(item)} />
                  </div>
                </div>
              );
            })}
            {sessions.length === 0 && (
              <p className="py-6 text-center text-sm font-medium text-gray-500">No sessions yet.</p>
            )}
          </div>
        )}
      </div>

      {modalVisible && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-6 backdrop-blur-xs"
          onClick={() => setModalVisible(false)}
          role="presentation"
        >
          <div
            className="max-h-[calc(100dvh-1.5rem)] sm:max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl bg-white p-5 sm:p-6 shadow-xl dark:bg-[#0c181a] dark:text-white"
            onClick={(e) => e.stopPropagation()}
            role="presentation"
          >
            <h2 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">
              {editing ? "Edit Session" : "Add Session"}
            </h2>
            <label className="mb-3 block text-sm font-semibold text-gray-700 dark:text-gray-300">
              Session title
              <input
                className="mt-1 min-h-[40px] w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 dark:border-[#1b2c2e] dark:bg-[#122427] dark:text-white"
                placeholder="e.g. Spring 2026"
                value={sessionTitle}
                onChange={(e) => {
                  const nextTitle = e.target.value;
                  setSessionTitle(nextTitle);
                  const derived = academicYearFromTitle(nextTitle);
                  if (derived) setAcademicYear(derived);
                }}
              />
            </label>
            <label className="mb-4 block text-sm font-semibold text-gray-700 dark:text-gray-300">
              Academic year
              <input
                className="mt-1 min-h-[40px] w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 dark:border-[#1b2c2e] dark:bg-[#122427] dark:text-white"
                placeholder="e.g. 2026-2030"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
              />
            </label>
            <button type="button" onClick={handleSaveSession} className="app-btn-primary min-h-[44px] w-full py-3 font-extrabold">
              Save
            </button>
            <button
              type="button"
              onClick={() => setModalVisible(false)}
              className="mt-3 min-h-[44px] w-full font-bold text-gray-500 hover:text-gray-800 dark:hover:text-gray-200"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
