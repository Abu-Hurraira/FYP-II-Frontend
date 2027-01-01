/** API calls for the teacher "Fail Students" page (always the logged-in teacher's own courses). */
import request from "./apiClient";

/** All my courses with the number of fail students (GET /TeacherFailStudents/courses). */
export const getFailStudentCourses = () => request("/TeacherFailStudents/courses");

/** Fail students of one course: failed PLO -> failed CLOs -> topics (GET /TeacherFailStudents/courses/{id}). */
export const getFailStudents = (offeredCourseId) =>
  request(`/TeacherFailStudents/courses/${encodeURIComponent(offeredCourseId)}`);
