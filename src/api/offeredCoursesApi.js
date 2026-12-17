/** API calls for offered courses (course + section + session): list, create, update, delete, import. */
import request from "./apiClient";
import { appendFormFile } from "../utils/appendFormFile";
import { asList } from "../utils/helpers";

/** Get offered courses (GET /OfferedCourses). */
export const getOfferedCourses = async () => {
  return asList(await request("/OfferedCourses"));
};

/** Get offered courses by session (GET /OfferedCourses/by-session/{sessionId}). */
export const getOfferedCoursesBySession = async (sessionId) => {
  return asList(await request(`/OfferedCourses/by-session/${sessionId}`));
};

/** Create offered course (POST /OfferedCourses). */
export const createOfferedCourse = async (offeredCourse) => {
  return await request("/OfferedCourses", {
    method: "POST",
    body: JSON.stringify(offeredCourse),
  });
};

/** Update offered course (PUT /OfferedCourses/{offeredCourseId}). */
export const updateOfferedCourse = async (offeredCourseId, offeredCourse) => {
  return await request(`/OfferedCourses/${offeredCourseId}`, {
    method: "PUT",
    body: JSON.stringify(offeredCourse),
  });
};

/** Delete offered course (DELETE /OfferedCourses/{offeredCourseId}). */
export const deleteOfferedCourse = async (offeredCourseId) => {
  return await request(`/OfferedCourses/${offeredCourseId}`, {
    method: "DELETE",
  });
};

/** Import course details for session (POST /OfferedCourses/import-session/{sessionId}). */
export const importCourseDetailsForSession = async (sessionId, file) => {
  const formData = new FormData();
  appendFormFile(formData, "file", file, "offered-courses.xlsx");

  return await request(`/OfferedCourses/import-session/${sessionId}`, {
    method: "POST",
    body: formData,
    timeoutMs: 120000,
  });
};
