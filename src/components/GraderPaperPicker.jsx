/**
 * Paper picker under a ticked grader task: for each selected course the teacher chooses "All" papers or only
 * some of them (e.g. Quiz 1 and Quiz 2 for this grader, the rest for another grader).
 */
import React from "react";
import { papersForTask, pickKey } from "../utils/graderPapers";

/**
 * @param {string} taskCode - Task the papers are picked for
 * @param {Array} courses - Selected courses (with their papers)
 * @param {object} picks - Picked paper ids by pickKey(course, task); no entry means all papers
 * @param {Function} onChange - (key, ids | null) => void; null means all papers
 * @param {Function} otherGradersFor - (course, taskCode, paperId) => names of other graders who have it
 */
export default function GraderPaperPicker({ taskCode, courses, picks, onChange, otherGradersFor }) {
  return (
    <div className="ml-7 mt-1.5 space-y-2">
      {courses.map((course) => {
        const papers = papersForTask(course.papers, taskCode);
        const key = pickKey(course.offeredCourseId, taskCode);
        const picked = picks[key];
        const limited = Array.isArray(picked);
        const modeClass = (active) =>
          `rounded-lg px-2.5 py-1 text-xs font-bold transition ${
            active
              ? "bg-emerald-700 text-white"
              : "text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-[#122225]"
          }`;

        return (
          <div key={key} className="rounded-xl border border-gray-100 bg-gray-50/70 px-3 py-2 dark:border-[#1b2c2e] dark:bg-[#0a1517]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                {courses.length > 1 ? `${course.courseCode} · ${course.sectionName}` : "Which papers?"}
              </span>
              {papers.length > 0 && (
                <div className="flex gap-1">
                  <button type="button" aria-pressed={!limited} className={modeClass(!limited)} onClick={() => onChange(key, null)}>
                    All ({papers.length})
                  </button>
                  <button type="button" aria-pressed={limited} className={modeClass(limited)} onClick={() => !limited && onChange(key, [])}>
                    {limited ? `Selected (${picked.length})` : "Choose"}
                  </button>
                </div>
              )}
            </div>

            {papers.length === 0 && <p className="mt-1 text-xs text-gray-500">No papers created on this course yet.</p>}

            {limited && papers.length > 0 && (
              <ul className="mt-2 grid gap-1 sm:grid-cols-2">
                {papers.map((paper) => {
                  const checked = picked.includes(paper.assessmentId);
                  const others = otherGradersFor(course, taskCode, paper.assessmentId);
                  return (
                    <li key={paper.assessmentId}>
                      <label className="flex cursor-pointer items-start gap-2 rounded-lg px-1.5 py-1 hover:bg-white dark:hover:bg-[#122225]">
                        <input
                          type="checkbox"
                          className="mt-0.5 h-4 w-4 accent-emerald-600"
                          checked={checked}
                          onChange={() =>
                            onChange(
                              key,
                              checked ? picked.filter((id) => id !== paper.assessmentId) : [...picked, paper.assessmentId]
                            )
                          }
                        />
                        <span className="min-w-0">
                          <span className="block text-xs font-semibold text-gray-900 dark:text-white">{paper.title}</span>
                          {others.length > 0 && (
                            <span className="block text-[11px] text-amber-700 dark:text-amber-400">
                              Also given to {others.join(", ")}
                            </span>
                          )}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        );
      })}
    </div>
  );
}
