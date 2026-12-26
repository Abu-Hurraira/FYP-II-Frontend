/** API calls for the optional quality modules (folder reviews, history, copy, attendance rule, PLO targets,
 * CLO trend, exam topic coverage, folder deadlines, student feedback and the Director's extra pages). */
import request from "./apiClient";

const enc = encodeURIComponent;
const put = (url, body) => request(url, { method: "PUT", body: JSON.stringify(body) });
const post = (url, body) => request(url, { method: "POST", body: JSON.stringify(body ?? {}) });

/* Module 1: HOD rating + feedback per folder section */
export const getFolderReviews = (offeredCourseId) => request(`/FolderReviews/offered-course/${enc(offeredCourseId)}`);
export const saveFolderReview = (offeredCourseId, directoryId, body) =>
  put(`/FolderReviews/offered-course/${enc(offeredCourseId)}/directory/${enc(directoryId)}`, body);
/** Saves many sections with one click; items = [{ directoryId, rating, feedback }]. */
export const saveFolderReviews = (offeredCourseId, items) =>
  put(`/FolderReviews/offered-course/${enc(offeredCourseId)}/reviews`, { items });
/** Average rating (out of 5) of several course folders: [{ offeredCourseId, averageRating, ratedCount }]. */
export const getFolderReviewSummary = (offeredCourseIds) =>
  request(`/FolderReviews/summary?ids=${enc((offeredCourseIds || []).join(","))}`);

/* Module 10: folder history */
export const getFolderHistory = (offeredCourseId) => request(`/FolderReviews/offered-course/${enc(offeredCourseId)}/history`);

/* Module 11: copy from last session */
export const getFolderCopySources = (offeredCourseId) => request(`/FolderCopy/offered-course/${enc(offeredCourseId)}/sources`);
export const copyFolderFromSession = (offeredCourseId, sourceOfferedCourseId) =>
  post(`/FolderCopy/offered-course/${enc(offeredCourseId)}/copy`, { sourceOfferedCourseId });

/* Module 2: attendance rule and % */
export const getAttendanceRule = (programId) => request(`/AttendanceRules/program/${enc(programId)}`);
export const saveAttendanceRule = (programId, shortAttendancePercent) =>
  put(`/AttendanceRules/program/${enc(programId)}`, { shortAttendancePercent });
export const getAttendanceSummary = (offeredCourseId) => request(`/AttendanceRules/offered-course/${enc(offeredCourseId)}/summary`);

/* Module 5: PLO pass targets */
export const getPloTargets = (programId) => request(`/PloTargets/program/${enc(programId)}`);
export const savePloTarget = (ploId, passTargetPercent) => put(`/PloTargets/plo/${enc(ploId)}`, { passTargetPercent });

/* Module 9: folder deadlines */
export const getFolderDeadlines = (programId) => request(`/FolderDeadlines/program/${enc(programId)}`);
export const getFolderDeadlineForCourse = (offeredCourseId) => request(`/FolderDeadlines/offered-course/${enc(offeredCourseId)}`);
/** The signed-in teacher's upcoming folder deadlines (today or later), for the dashboard. */
export const getMyFolderDeadlines = () => request(`/FolderDeadlines/mine`);
export const saveFolderDeadline = (sessionId, folderDeadline) =>
  put(`/FolderDeadlines/session/${enc(sessionId)}`, { folderDeadline: folderDeadline || null });

/* Module 6: CLO trend */
export const getCloTrendCourses = (programId) => request(`/CloTrend/program/${enc(programId)}/courses`);
export const getCloTrend = (programId, courseId) => request(`/CloTrend/program/${enc(programId)}/course/${enc(courseId)}`);

/* Modules 7 + 8: common exam topic coverage */
export const getExamPapersForCourse = (offeredCourseId) => request(`/ExamCoverage/offered-course/${enc(offeredCourseId)}/papers`);
export const getExamCoverage = (assessmentId) => request(`/ExamCoverage/assessment/${enc(assessmentId)}`);
export const setQuestionTopic = (questionId, topicId) => put(`/ExamCoverage/question/${enc(questionId)}/topic`, { topicId: topicId || null });
export const notifyExamCoverage = (assessmentId) => post(`/ExamCoverage/assessment/${enc(assessmentId)}/notify`);

/* Module 4 + 2 (student portal) */
export const getMyAttendance = (offeredCourseId) => request(`/StudentPortal/courses/${enc(offeredCourseId)}/attendance`);
export const getMyTeacherFeedback = (offeredCourseId) => request(`/StudentPortal/courses/${enc(offeredCourseId)}/teacher-feedback`);
export const saveMyTeacherFeedback = (offeredCourseId, rating, comment) =>
  put(`/StudentPortal/courses/${enc(offeredCourseId)}/teacher-feedback`, { rating, comment });

/* Director extra pages (modules 3, 4, 9) */
export const getDirectorFolderDashboard = (programId) =>
  request(`/DirectorInsights/folder-dashboard${programId ? `?programId=${enc(programId)}` : ""}`);
export const getDirectorTeacherFeedback = (programId) =>
  request(`/DirectorInsights/teacher-feedback${programId ? `?programId=${enc(programId)}` : ""}`);
export const getDirectorProgramDetails = (programId) => request(`/DirectorInsights/program/${enc(programId)}/details`);
