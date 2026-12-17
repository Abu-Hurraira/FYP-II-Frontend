/** API calls for sections of a session: list, create, update, delete, upload attendance. */
import request from "./apiClient";
import { appendFormFile } from "../utils/appendFormFile";
import { asList } from "../utils/helpers";

/** Get sections by session (GET /Sections/by-session/{sessionId}). */
export const getSectionsBySession = async (sessionId) => {
  return asList(await request(`/Sections/by-session/${sessionId}`));
};

/** Create section (POST /Sections). */
export const createSection = async (section) => {
  return await request("/Sections", {
    method: "POST",
    body: JSON.stringify(section),
  });
};

/** Update section (PUT /Sections/{sectionId}). */
export const updateSection = async (sectionId, section) => {
  return await request(`/Sections/${sectionId}`, {
    method: "PUT",
    body: JSON.stringify(section),
  });
};

/** Delete section (DELETE /Sections/{sectionId}). */
export const deleteSection = async (sectionId) => {
  return await request(`/Sections/${sectionId}`, {
    method: "DELETE",
  });
};

/** Upload attendance sheet (POST /Sections/upload-attendance/{sectionId}). */
export const uploadAttendanceSheet = async (sectionId, file) => {
  const formData = new FormData();
  appendFormFile(formData, "file", file, "attendance.xlsx");

  return await request(`/Sections/upload-attendance/${sectionId}`, {
    method: "POST",
    body: formData,
    timeoutMs: 120000,
  });
};