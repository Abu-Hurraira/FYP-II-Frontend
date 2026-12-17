/** API calls for the program course x PLO mapping matrix and the program's course list. */
import request from "./apiClient";

/** Get program PLO matrix (GET /ProgramCoursePLOMappings/programs/{programId}/matrix). */
export async function getProgramPloMatrix(programId) {
  return await request(`/ProgramCoursePLOMappings/programs/${programId}/matrix`);
}

/** Save program PLO matrix (PUT /ProgramCoursePLOMappings/programs/{programId}/matrix). */
export async function saveProgramPloMatrix(programId, payload) {
  return await request(`/ProgramCoursePLOMappings/programs/${programId}/matrix`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

/** Get program courses for mapping (GET /ProgramCoursePLOMappings/programs/{programId}/courses). */
export async function getProgramCoursesForMapping(programId) {
  return await request(`/ProgramCoursePLOMappings/programs/${programId}/courses`);
}

/** Add program course (POST /ProgramCoursePLOMappings/programs/{programId}/courses). */
export async function addProgramCourse(programId, courseId) {
  return await request(`/ProgramCoursePLOMappings/programs/${programId}/courses`, {
    method: "POST",
    body: JSON.stringify({ courseId }),
  });
}

/** Remove program course (DELETE /ProgramCoursePLOMappings/program-course/{programCourseId}). */
export async function removeProgramCourse(programCourseId) {
  return await request(`/ProgramCoursePLOMappings/program-course/${programCourseId}`, {
    method: "DELETE",
  });
}
