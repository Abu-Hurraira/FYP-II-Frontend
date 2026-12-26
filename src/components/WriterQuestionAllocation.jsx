/**
 * On a teacher's own Mid / Final page: "Question Allocation" — questions the Main Teacher of this course gave to
 * this teacher. Shows the Main Teacher's box read-only (all questions, marks, CLO %, writers) and, for each of
 * this teacher's questions, the editor to write it, map its CLOs, save and submit. Hidden when nothing is given.
 */
import React, { useCallback, useEffect, useState } from "react";
import { getWriterPapers } from "../api/examQuestionAllocationApi";
import PaperTaskEditor from "./PaperTaskEditor.jsx";
import { PlanTable } from "./QuestionAllocationBox.jsx";

export default function WriterQuestionAllocation({ offeredCourseId, examType, teacherUserId }) {
  const [papers, setPapers] = useState([]);
  const [openId, setOpenId] = useState(null);

  const load = useCallback(async () => {
    if (!offeredCourseId || !teacherUserId) return;
    try {
      const list = await getWriterPapers(offeredCourseId, examType, teacherUserId);
      setPapers(Array.isArray(list) ? list : []);
    } catch {
      setPapers([]);
    }
  }, [offeredCourseId, examType, teacherUserId]);

  useEffect(() => {
    load();
  }, [load]);

  if (papers.length === 0) return null;

  return (
    <div className="space-y-4">
      {papers.map(({ plan, myAllocationIds }) => {
        const mine = plan.rows.filter((r) => r.isMine);
        const toDo = mine.filter((r) => r.status !== "Submitted").length;
        return (
          <div key={plan.assessmentId} className="space-y-3 rounded-2xl border border-indigo-200 bg-white p-4 shadow-card">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-gray-900">Question Allocation</h3>
                <p className="text-xs text-gray-500">
                  {plan.mainTeacherName} (Main Teacher, {plan.sectionName}) gave you {mine.map((r) => r.questionNo).join(", ")} of the{" "}
                  {plan.examType} paper. Write {mine.length > 1 ? "them" : "it"}, map the CLOs, save and submit.
                </p>
              </div>
              <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${toDo ? "bg-amber-100 text-amber-900" : "bg-emerald-100 text-emerald-800"}`}>
                {toDo ? `${toDo} to do` : "All submitted"}
              </span>
            </div>

            <PlanTable plan={plan} />

            <div className="flex flex-wrap gap-2">
              {mine.map((r) => (
                <button
                  key={r.allocationId}
                  type="button"
                  onClick={() => setOpenId((cur) => (cur === r.allocationId ? null : r.allocationId))}
                  className={`rounded-xl border px-3 py-1.5 text-sm font-semibold ${
                    openId === r.allocationId ? "border-emerald-600 bg-emerald-50 text-emerald-800" : "border-gray-200 bg-white text-gray-800"
                  }`}
                >
                  {openId === r.allocationId ? "Close" : r.status === "Submitted" ? "View" : "Write"} {r.questionNo}
                </button>
              ))}
            </div>

            {openId && myAllocationIds.includes(openId) ? (
              <PaperTaskEditor key={openId} allocationId={openId} teacherUserId={teacherUserId} onChanged={load} compact />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
