/** API calls for final course results: mark schemes, component marks, generate and view results. */
import request from "./apiClient";

/** Get course result readiness (GET /CourseResults/offered-course/{offeredCourseId}/readiness). */
export async function getCourseResultReadiness(offeredCourseId, teacherUserId) {
  return await request(
    `/CourseResults/offered-course/${offeredCourseId}/readiness?teacherUserId=${encodeURIComponent(
      teacherUserId
    )}`
  );
}

/** Get course fixed scheme (GET /CourseResults/offered-course/{offeredCourseId}/fixed-scheme). */
export async function getCourseFixedScheme(offeredCourseId, teacherUserId) {
  return await request(
    `/CourseResults/offered-course/${offeredCourseId}/fixed-scheme?teacherUserId=${encodeURIComponent(
      teacherUserId
    )}`
  );
}

/** Save course result best of (PUT /CourseResults/offered-course/{offeredCourseId}/best-of). */
export async function saveCourseResultBestOf(offeredCourseId, payload) {
  return await request(`/CourseResults/offered-course/${offeredCourseId}/best-of`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

/** Get lab mark scheme (GET /CourseResults/offered-course/{offeredCourseId}/lab-scheme). */
export async function getLabMarkScheme(offeredCourseId, teacherUserId) {
  return await request(
    `/CourseResults/offered-course/${offeredCourseId}/lab-scheme?teacherUserId=${encodeURIComponent(
      teacherUserId
    )}`
  );
}

/** Save lab mark scheme (PUT /CourseResults/offered-course/{offeredCourseId}/lab-scheme). */
export async function saveLabMarkScheme(offeredCourseId, payload) {
  return await request(`/CourseResults/offered-course/${offeredCourseId}/lab-scheme`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

/** Get homework mark scheme (GET /CourseResults/offered-course/{offeredCourseId}/homework-scheme). */
export async function getHomeworkMarkScheme(offeredCourseId, teacherUserId) {
  return await request(
    `/CourseResults/offered-course/${offeredCourseId}/homework-scheme?teacherUserId=${encodeURIComponent(
      teacherUserId
    )}`
  );
}

/** Save homework mark scheme (PUT /CourseResults/offered-course/{offeredCourseId}/homework-scheme). */
export async function saveHomeworkMarkScheme(offeredCourseId, payload) {
  return await request(`/CourseResults/offered-course/${offeredCourseId}/homework-scheme`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

/** Generate course results (POST /CourseResults/offered-course/{offeredCourseId}/generate). */
export async function generateCourseResults(offeredCourseId, teacherUserId) {
  return await request(`/CourseResults/offered-course/${offeredCourseId}/generate`, {
    method: "POST",
    body: JSON.stringify({ teacherUserId }),
  });
}

/** Get course results (GET /CourseResults/offered-course/{offeredCourseId}/results). */
export async function getCourseResults(offeredCourseId, teacherUserId) {
  return await request(
    `/CourseResults/offered-course/${offeredCourseId}/results?teacherUserId=${encodeURIComponent(
      teacherUserId
    )}`
  );
}

/** Get component marks (GET /CourseResults/offered-course/{offeredCourseId}/component-marks). */
export async function getComponentMarks(offeredCourseId, teacherUserId) {
  return await request(
    `/CourseResults/offered-course/${offeredCourseId}/component-marks?teacherUserId=${encodeURIComponent(
      teacherUserId
    )}`
  );
}

/** Save component marks (PUT /CourseResults/offered-course/{offeredCourseId}/component-marks). */
export async function saveComponentMarks(offeredCourseId, payload) {
  return await request(`/CourseResults/offered-course/${offeredCourseId}/component-marks`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}
