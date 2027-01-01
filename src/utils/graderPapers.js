/** Helpers for grader tasks that work on papers (assignments, quizzes, mid/final) and can be limited to some of them. */

const PAPER_TYPES = {
  AssignmentMarks: ["Assignment"],
  Assignment: ["Assignment"],
  AssignmentSolution: ["Assignment"],
  QuizMarks: ["Quiz"],
  Quiz: ["Quiz"],
  QuizSolution: ["Quiz"],
  ExamMarks: ["Mid", "Final"],
  ExamSamples: ["Mid", "Final"],
  ExamSolution: ["Mid", "Final"],
};

/** Task codes by the page's assessment type and focus (marks, samples, solution). */
const TASK_BY_TYPE = {
  Assignment: { marks: "AssignmentMarks", samples: "Assignment", solution: "AssignmentSolution" },
  Quiz: { marks: "QuizMarks", samples: "Quiz", solution: "QuizSolution" },
  Mid: { marks: "ExamMarks", samples: "ExamSamples", solution: "ExamSolution" },
  Final: { marks: "ExamMarks", samples: "ExamSamples", solution: "ExamSolution" },
};

/** True when the teacher can pick single papers for this task (not attendance, component marks or custom). */
export function isPaperTask(taskCode) {
  return Boolean(PAPER_TYPES[taskCode]);
}

/** Papers of a course that this task is about. */
export function papersForTask(papers, taskCode) {
  const types = PAPER_TYPES[taskCode] || [];
  return (papers || []).filter((p) => types.includes(p.assessmentTypeName));
}

/** Key of one course + task in the teacher's picked papers. */
export function pickKey(offeredCourseId, taskCode) {
  return `${offeredCourseId}:${taskCode}`;
}

/** Task code for an assessment type and focus, e.g. ("Quiz", "solution") -> "QuizSolution". */
export function taskCodeFor(typeName, focus) {
  return TASK_BY_TYPE[typeName]?.[focus] || "";
}

/** True when the task lets the grader work on this paper. */
export function taskCoversPaper(task, assessmentId) {
  if (!task?.assigned) return false;
  return !task.limitToSelected || task.assessmentIds.includes(Number(assessmentId));
}

/** True when the grader has at least one paper of this type (e.g. "Mid") in the task. */
export function taskCoversType(task, papers, typeName) {
  if (!task?.assigned) return false;
  if (!task.limitToSelected) return true;
  return (papers || []).some((p) => p.assessmentTypeName === typeName && taskCoversPaper(task, p.assessmentId));
}

/** Names of the picked papers ("Quiz 1, Quiz 2"), or "" when the task covers all papers. */
export function limitedPaperNames(task, papers) {
  if (!task?.limitToSelected) return "";
  return (papers || [])
    .filter((p) => taskCoversPaper(task, p.assessmentId))
    .map((p) => p.title)
    .join(", ");
}
