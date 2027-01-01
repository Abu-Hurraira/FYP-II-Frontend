/** API calls for Teacher Requests: attendance edit limit / unlock, deadline extension, re-open approved folder. */
import request from "./apiClient";

/** Are the tables there? (GET /TeacherRequests/status) */
export const getTeacherRequestsStatus = () => request("/TeacherRequests/status");

/** HOD rule of a program: attendance edit limit on/off + X days. */
export const getRequestPolicy = (programId) => request(`/TeacherRequests/policy/program/${programId}`);
export const saveRequestPolicy = (programId, body) =>
  request(`/TeacherRequests/policy/program/${programId}`, { method: "PUT", body: JSON.stringify(body) });

/** Lock state of a section's attendance for the signed-in user. */
export const getAttendanceLock = (offeredCourseId) => request(`/TeacherRequests/attendance-lock/offered-course/${offeredCourseId}`);

/** Session deadline + approved extra days of a section. */
export const getSectionDeadline = (offeredCourseId) => request(`/TeacherRequests/deadline/offered-course/${offeredCourseId}`);

/** Requests of one section (type: AttendanceUnlock | DeadlineExtension, optional). */
export const getSectionRequests = (offeredCourseId, type) =>
  request(`/TeacherRequests/offered-course/${offeredCourseId}${type ? `?type=${type}` : ""}`);

/** Teacher: new request { requestType, reason, days }. */
export const createTeacherRequest = (offeredCourseId, body) =>
  request(`/TeacherRequests/offered-course/${offeredCourseId}`, { method: "POST", body: JSON.stringify(body) });

export const cancelTeacherRequest = (requestId) => request(`/TeacherRequests/${requestId}/cancel`, { method: "POST" });

/** HOD: requests of own programs. */
export const getHodRequests = (status = "Pending", programId) =>
  request(`/TeacherRequests/hod?status=${encodeURIComponent(status)}${programId ? `&programId=${programId}` : ""}`);

export const approveTeacherRequest = (requestId, body) =>
  request(`/TeacherRequests/${requestId}/approve`, { method: "POST", body: JSON.stringify(body || {}) });
export const rejectTeacherRequest = (requestId, body) =>
  request(`/TeacherRequests/${requestId}/reject`, { method: "POST", body: JSON.stringify(body || {}) });

/** HOD: re-open an APPROVED folder with a reason; and its history. */
export const reopenApprovedFolder = (offeredCourseId, reason) =>
  request(`/TeacherRequests/folder-reopen/offered-course/${offeredCourseId}`, { method: "POST", body: JSON.stringify({ reason }) });
export const getFolderReopens = (offeredCourseId) => request(`/TeacherRequests/folder-reopen/offered-course/${offeredCourseId}`);
