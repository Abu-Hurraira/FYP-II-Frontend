/** API calls for the course catalog: list, dropdown, create, update, delete and import. */
import request from "./apiClient";
import { appendFormFile } from "../utils/appendFormFile";

/** Get courses (GET /Courses). */
export const getCourses = async () => {
  return await request("/Courses");
};

/** Get courses dropdown (GET /Courses/dropdown). */
export const getCoursesDropdown = async () => {
  return await request("/Courses/dropdown");
};

/** Create course (POST /Courses). */
export const createCourse = async (course) => {
  return await request("/Courses", {
    method: "POST",
    body: JSON.stringify(course),
  });
};

/** Update course (PUT /Courses/{courseId}). */
export const updateCourse = async (courseId, course) => {
  return await request(`/Courses/${courseId}`, {
    method: "PUT",
    body: JSON.stringify(course),
  });
};

/** Delete course (DELETE /Courses/{courseId}). */
export const deleteCourse = async (courseId) => {
  return await request(`/Courses/${courseId}`, {
    method: "DELETE",
  });
};

/** Import courses from excel (POST /Courses/import). */
export const importCoursesFromExcel = async (file, programId) => {
  const formData = new FormData();
  appendFormFile(formData, "file", file, "courses.xlsx");
  // With a program, the server also links courses that already exist to that program's catalog.
  if (programId) formData.append("programId", String(programId));

  return await request("/Courses/import", {
    method: "POST",
    body: formData,
    timeoutMs: 120000,
  });
};
