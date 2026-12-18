/* QUESTION-POOL (switched off): the API calls. TO SWITCH ON: add one more / at the very start of this file, so it begins with //*

// API calls for the shared Mid / Final question pool.
import request from "./apiClient";

const base = (offeredCourseId) => `/QuestionPool/offered-course/${offeredCourseId}`;

export const getQuestionPool = (offeredCourseId, examType) =>
  request(`${base(offeredCourseId)}?examType=${examType}`);

export const proposeQuestion = (offeredCourseId, form) =>
  request(base(offeredCourseId), { method: "POST", body: JSON.stringify(form) });

export const acceptQuestion = (offeredCourseId, proposalId, assessmentId, coveragePercent) =>
  request(`${base(offeredCourseId)}/${proposalId}/accept`, {
    method: "PUT",
    body: JSON.stringify({ assessmentId, coveragePercent }),
  });

export const rejectQuestion = (offeredCourseId, proposalId, reason) =>
  request(`${base(offeredCourseId)}/${proposalId}/reject`, { method: "PUT", body: JSON.stringify({ reason }) });

//*/
