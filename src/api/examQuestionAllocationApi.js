/**
 * Teacher-wise question paper (api/ExamQuestionAllocation):
 * the Main Teacher gives questions of a Mid / Final paper to other teachers of the same course,
 * those teachers write and submit them, and the Main Teacher can return a question with a comment.
 */
import request from "./apiClient";

/** Main Teacher: questions of the paper, who writes each, and the teachers to choose from. */
export function getPaperAllocation(assessmentId, teacherUserId) {
  return request(`/ExamQuestionAllocation/assessment/${assessmentId}?teacherUserId=${teacherUserId || ""}`);
}

/** Main Teacher: saves who writes each main question (allocatedToUserId null = Main Teacher). */
export function savePaperAllocation(assessmentId, teacherUserId, items) {
  return request(`/ExamQuestionAllocation/assessment/${assessmentId}`, {
    method: "PUT",
    body: JSON.stringify({ teacherUserId, items }),
  });
}

/** Main Teacher: sends a submitted question back to its teacher with a comment. */
export function returnPaperQuestion(allocationId, teacherUserId, comment) {
  return request(`/ExamQuestionAllocation/allocation/${allocationId}/return`, {
    method: "POST",
    body: JSON.stringify({ teacherUserId, comment }),
  });
}

/** Teacher: every question given to me. */
export function getMyPaperTasks(teacherUserId) {
  return request(`/ExamQuestionAllocation/my-tasks?teacherUserId=${teacherUserId || ""}`);
}

/** Teacher: one question to write (text, parts, CLOs). */
export function getPaperTask(allocationId, teacherUserId) {
  return request(`/ExamQuestionAllocation/task/${allocationId}?teacherUserId=${teacherUserId || ""}`);
}

/** Teacher: saves the question text and parts as a draft (parts may carry their own CLO %: [{ cloId, percentage }]). */
export function savePaperTask(allocationId, teacherUserId, questionText, parts) {
  return request(`/ExamQuestionAllocation/task/${allocationId}`, {
    method: "PUT",
    body: JSON.stringify({ teacherUserId, questionText, parts }),
  });
}

/** Teacher: sends the finished question to the Main Teacher. */
export function submitPaperTask(allocationId, teacherUserId) {
  return request(`/ExamQuestionAllocation/task/${allocationId}/submit`, {
    method: "POST",
    body: JSON.stringify({ teacherUserId }),
  });
}

/** HOD (optional): Mid / Final papers of one program that have questions. */
export function getHodPapers(hodUserId, programId) {
  return request(`/ExamQuestionAllocation/hod/papers?hodUserId=${hodUserId || ""}&programId=${programId || ""}`);
}

/** HOD (optional): the allocation panel of one paper. */
export function getHodPaperAllocation(assessmentId, hodUserId) {
  return request(`/ExamQuestionAllocation/hod/assessment/${assessmentId}?hodUserId=${hodUserId || ""}`);
}

/** HOD (optional): chooses who writes each question (only the HOD can change these choices later). */
export function saveHodPaperAllocation(assessmentId, hodUserId, items) {
  return request(`/ExamQuestionAllocation/hod/assessment/${assessmentId}`, {
    method: "PUT",
    body: JSON.stringify({ hodUserId, items }),
  });
}

/* ---------- "Question Allocation" box (plan form) ---------- */

/** Main Teacher: the box — questions, marks, CLO %, writers, and the CLO budget. */
export function getPaperPlan(assessmentId, teacherUserId) {
  return request(`/ExamQuestionAllocation/plan/${assessmentId}?teacherUserId=${teacherUserId || ""}`);
}

/** Main Teacher: "Allocate" — saves the whole box. rows = [{ questionId, questionNo, marks, clos: [{ cloId, percentage }], allocatedToUserId }]. */
export function savePaperPlan(assessmentId, teacherUserId, rows) {
  return request(`/ExamQuestionAllocation/plan/${assessmentId}`, {
    method: "PUT",
    body: JSON.stringify({ teacherUserId, rows }),
  });
}

/** HOD: the same box for one paper of the HOD's program. */
export function getHodPaperPlan(assessmentId, hodUserId) {
  return request(`/ExamQuestionAllocation/hod/plan/${assessmentId}?hodUserId=${hodUserId || ""}`);
}

/** HOD: "Allocate" — saves the whole box (same rows as savePaperPlan). */
export function saveHodPaperPlan(assessmentId, hodUserId, rows) {
  return request(`/ExamQuestionAllocation/hod/plan/${assessmentId}`, {
    method: "PUT",
    body: JSON.stringify({ hodUserId, rows }),
  });
}

/** Writer: papers of my course (Mid or Final) with questions given to me, each with the read-only box. */
export function getWriterPapers(offeredCourseId, examType, teacherUserId) {
  return request(
    `/ExamQuestionAllocation/writer-papers?offeredCourseId=${offeredCourseId}&examType=${encodeURIComponent(examType || "")}&teacherUserId=${teacherUserId || ""}`
  );
}

/** Where a notification about an allocated question should open. */
export function getAllocationOpenTarget(allocationId, teacherUserId) {
  return request(`/ExamQuestionAllocation/allocation/${allocationId}/open?teacherUserId=${teacherUserId || ""}`);
}
