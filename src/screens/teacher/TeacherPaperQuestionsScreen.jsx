/**
 * "Paper Questions": the Mid / Final questions a Main Teacher gave to this teacher.
 * The teacher writes the question (optionally in parts), saves drafts, then submits it to the Main Teacher.
 * Marks and CLO % are set by the Main Teacher; with parts the teacher maps the CLOs on the parts.
 * (The same questions also appear on the teacher's own Mid / Final page under "Question Allocation".)
 */
import React, { useCallback, useContext, useEffect, useState } from "react";
import { AuthContext } from "../../context/AuthContext.jsx";
import PageBackButton from "../../components/PageBackButton.jsx";
import theme from "../../styles/theme";
import { showAlert } from "../../utils/dialogs";
import { getMyPaperTasks } from "../../api/examQuestionAllocationApi";
import PaperTaskEditor, { TaskStatusChip as StatusChip } from "../../components/PaperTaskEditor.jsx";

const PAPER_STATUS = {
  PendingReview: "With the HOD",
  Approved: "Approved by HOD",
  Rejected: "Rejected by HOD",
};

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0;
};

/** Page: list of questions given to me + the editor of the chosen one. */
export default function TeacherPaperQuestionsScreen() {
  const { user } = useContext(AuthContext);
  const teacherUserId = user?.userId;
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState(null);

  // Loads my questions (keeps the current selection).
  const load = useCallback(async () => {
    if (!teacherUserId) return;
    try {
      const list = await getMyPaperTasks(teacherUserId);
      setTasks(list || []);
      setSelectedId((cur) => (cur && (list || []).some((t) => t.allocationId === cur) ? cur : list?.[0]?.allocationId ?? null));
    } catch (err) {
      showAlert("Paper Questions", err.message);
    } finally {
      setLoading(false);
    }
  }, [teacherUserId]);

  useEffect(() => {
    load();
  }, [load]);

  const toWrite = tasks.filter((t) => t.status !== "Submitted" && t.canEdit).length;

  return (
    <div className="min-h-full bg-page">
      <div className="flex flex-wrap items-start gap-3 border-b border-gray-200 bg-white px-4 py-3.5 sm:px-6 lg:px-8 dark:border-[#1b2c2e] dark:bg-[#0c181a]">
        <PageBackButton className="mt-0.5" />
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white">Paper Questions</h1>
          <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
            Mid / Final questions a Main Teacher gave you to write{toWrite > 0 ? ` · ${toWrite} to do` : ""}
          </p>
        </div>
      </div>

      <div className="w-full px-4 pb-10 pt-4 sm:px-6 lg:px-8">
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-gray-200 border-t-transparent" style={{ borderTopColor: theme.colors.primary }} />
          </div>
        ) : tasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-white px-6 py-12 text-center shadow-card dark:border-[#1b2c2e] dark:bg-[#0c181a]">
            <p className="text-base font-bold text-gray-800 dark:text-gray-100">No paper questions for you</p>
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">
              When the Main Teacher of a course gives you a Mid or Final question to write, it will appear here.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
            <div className="space-y-2">
              {tasks.map((t) => (
                <button
                  key={t.allocationId}
                  type="button"
                  onClick={() => setSelectedId(t.allocationId)}
                  className={`w-full rounded-2xl border p-3 text-left shadow-card transition ${
                    selectedId === t.allocationId
                      ? "border-emerald-500 bg-emerald-50/60 dark:border-emerald-700 dark:bg-emerald-950/20"
                      : "border-gray-200 bg-white hover:border-emerald-300 dark:border-[#1b2c2e] dark:bg-[#0c181a]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-black text-gray-900 dark:text-white">
                      {t.questionNo} · {num(t.marks)} marks
                    </span>
                    <StatusChip status={t.status} />
                  </div>
                  <p className="mt-1 text-xs font-semibold text-gray-600 dark:text-gray-300">
                    {t.courseCode} · {t.examType} paper
                  </p>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    Main Teacher: {t.mainTeacherName}
                    {PAPER_STATUS[t.paperStatus] ? ` · ${PAPER_STATUS[t.paperStatus]}` : ""}
                  </p>
                </button>
              ))}
            </div>
            <div>{selectedId && <PaperTaskEditor key={selectedId} allocationId={selectedId} teacherUserId={teacherUserId} onChanged={load} />}</div>
          </div>
        )}
      </div>
    </div>
  );
}
