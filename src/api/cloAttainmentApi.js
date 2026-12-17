/** API calls for CLO/PLO attainment: marks sheets, CLO design grid, calculation, results and dashboards. */
import request from "./apiClient";

/** Get CLO attainment students (GET /CloAttainment/offered-course/{offeredCourseId}/students). */
export async function getCloAttainmentStudents(offeredCourseId, teacherUserId) {
  return await request(
    `/CloAttainment/offered-course/${offeredCourseId}/students?teacherUserId=${encodeURIComponent(
      teacherUserId
    )}`
  );
}

/** Get assessment marks sheet (GET /CloAttainment/assessments/{assessmentId}/marks-sheet). */
export async function getAssessmentMarksSheet(assessmentId, offeredCourseId, teacherUserId) {
  return await request(
    `/CloAttainment/assessments/${assessmentId}/marks-sheet?offeredCourseId=${encodeURIComponent(
      offeredCourseId
    )}&teacherUserId=${encodeURIComponent(teacherUserId)}`
  );
}

/** Save assessment marks sheet (PUT /CloAttainment/assessments/{assessmentId}/marks-sheet). */
export async function saveAssessmentMarksSheet(assessmentId, offeredCourseId, payload) {
  return await request(
    `/CloAttainment/assessments/${assessmentId}/marks-sheet?offeredCourseId=${encodeURIComponent(
      offeredCourseId
    )}`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    }
  );
}

/** Get CLO assessment design (GET /CloAttainment/offered-course/{offeredCourseId}/design). */
export async function getCloAssessmentDesign(offeredCourseId, teacherUserId) {
  return await request(
    `/CloAttainment/offered-course/${offeredCourseId}/design?teacherUserId=${encodeURIComponent(
      teacherUserId
    )}`
  );
}

/** Save CLO assessment design cell (PUT /CloAttainment/offered-course/{offeredCourseId}/design/cell). */
export async function saveCloAssessmentDesignCell(offeredCourseId, payload) {
  return await request(`/CloAttainment/offered-course/${offeredCourseId}/design/cell`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

/** Calculate CLO attainment (POST /CloAttainment/offered-course/{offeredCourseId}/calculate). */
export async function calculateCloAttainment(offeredCourseId, teacherUserId) {
  return await request(`/CloAttainment/offered-course/${offeredCourseId}/calculate`, {
    method: "POST",
    body: JSON.stringify({ teacherUserId }),
  });
}

/** Get CLO attainment results (GET /CloAttainment/offered-course/{offeredCourseId}/results). */
export async function getCloAttainmentResults(offeredCourseId, teacherUserId) {
  return await request(
    `/CloAttainment/offered-course/${offeredCourseId}/results?teacherUserId=${encodeURIComponent(
      teacherUserId
    )}`
  );
}

/** Get PLO attainment results (GET /CloAttainment/offered-course/{offeredCourseId}/plo-results). */
export async function getPloAttainmentResults(offeredCourseId, teacherUserId) {
  return await request(
    `/CloAttainment/offered-course/${offeredCourseId}/plo-results?teacherUserId=${encodeURIComponent(
      teacherUserId
    )}`
  );
}

/** Get subject attainment dashboard (GET /CloAttainment/offered-course/{offeredCourseId}/dashboard). */
export async function getSubjectAttainmentDashboard(offeredCourseId, teacherUserId) {
  return await request(
    `/CloAttainment/offered-course/${offeredCourseId}/dashboard?teacherUserId=${encodeURIComponent(
      teacherUserId
    )}`
  );
}

/**
 * Get assessment folder overview (GET /CloAttainment/offered-course/{offeredCourseId}/assessment-folder-
 * overview).
 */
export async function getAssessmentFolderOverview(offeredCourseId, teacherUserId) {
  return await request(
    `/CloAttainment/offered-course/${offeredCourseId}/assessment-folder-overview?teacherUserId=${encodeURIComponent(
      teacherUserId
    )}`
  );
}

/** Get student PLO results (GET /CloAttainment/offered-course/{offeredCourseId}/student-plo-results). */
export async function getStudentPloResults(offeredCourseId, teacherUserId) {
  return await request(
    `/CloAttainment/offered-course/${offeredCourseId}/student-plo-results?teacherUserId=${encodeURIComponent(
      teacherUserId
    )}`
  );
}

/** Student × PLO matrix: program PLO %, per-course PLO %, CLO breakdown and improvement suggestions. */
export async function getStudentPloMatrix(programId, studentId) {
  return await request(
    `/CloAttainment/program/${encodeURIComponent(programId)}/student/${encodeURIComponent(studentId)}/plo-matrix`
  );
}

/**
 * Gets a student's PLO summary across the program (GET
 * /CloAttainment/program/{programId}/student/{studentId}/plo-summary).
 */
export async function getStudentProgramPloSummary(programId, studentId) {
  return await request(
    `/CloAttainment/program/${encodeURIComponent(programId)}/student/${encodeURIComponent(studentId)}/plo-summary`
  );
}

