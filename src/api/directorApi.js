/** API calls for the Director (university level, read only + one-way announcements). */
import request from "./apiClient";

/** Every program with its HOD and counts (GET /Director/overview). */
export const getDirectorOverview = () => request("/Director/overview");

/** All HODs and their programs (GET /Director/hods). */
export const getDirectorHods = () => request("/Director/hods");

/** Course progress of one program (GET /Director/programs/{id}/courses). */
export const getDirectorProgramCourses = (programId) =>
  request(`/Director/programs/${encodeURIComponent(programId)}/courses`);

/** Teachers with their courses (GET /Director/teachers?programId=). */
export const getDirectorTeachers = (programId) =>
  request(`/Director/teachers${programId ? `?programId=${encodeURIComponent(programId)}` : ""}`);

/** Submitted / approved folders (GET /Director/folders?programId=&status=). */
export const getDirectorFolders = ({ programId, status } = {}) => {
  const q = new URLSearchParams();
  if (programId) q.set("programId", programId);
  if (status) q.set("status", status);
  const s = q.toString();
  return request(`/Director/folders${s ? `?${s}` : ""}`);
};

/** HODs and teachers, for "send to one person" (GET /Director/people). */
export const getDirectorPeople = () => request("/Director/people");

/** Sent announcements and reviews (GET /Director/announcements). */
export const getDirectorAnnouncements = () => request("/Director/announcements");

/** Send an announcement or a review (POST /Director/announcements). */
export const sendDirectorAnnouncement = (body) =>
  request("/Director/announcements", { method: "POST", body: JSON.stringify(body) });
