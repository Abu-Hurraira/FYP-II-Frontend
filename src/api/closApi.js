/** API calls for a course's CLOs: list, add, edit, delete, import and submit for HOD approval. */
import request from "./apiClient";
import { appendFormFile } from "../utils/appendFormFile";

/** Adds non-empty values to a URL as a query string. */
function withQuery(path, params = {}) {
  const entries = Object.entries(params).filter(([, v]) => v != null && v !== "");
  if (!entries.length) return path;
  const qs = entries
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join("&");
  return `${path}${path.includes("?") ? "&" : "?"}${qs}`;
}

/** Gets the CLOs of a course (GET /CLOs/program-course/{programCourseId}); teacherUserId is required. */
export const getCLOsByProgramCourse = async (
  programCourseId,
  { includeArchived = false, offeredCourseId, teacherUserId, sessionId } = {}
) => {
  if (teacherUserId == null || teacherUserId === "") {
    throw new Error("teacherUserId is required to load CLOs.");
  }
  return await request(
    withQuery(`/CLOs/program-course/${programCourseId}`, {
      offeredCourseId,
      teacherUserId,
      sessionId,
    })
  );
};

/** Create CLO (POST /CLOs/program-course/{programCourseId}). */
export const createCLO = async (clo) => {
  const programCourseId = clo.programCourseId;
  return await request(`/CLOs/program-course/${programCourseId}`, {
    method: "POST",
    body: JSON.stringify({
      teacherUserId: clo.teacherUserId,
      offeredCourseId: clo.offeredCourseId,
      sessionId: clo.sessionId,
      cloCode: clo.cloCode,
      cloDescription: clo.cloDescription,
    }),
  });
};

/** Updates a CLO (PUT /CLOs/{cloId}). */
export const updateCLO = async (cloId, clo, { archiveId, offeredCourseId, teacherUserId } = {}) => {
  // Archive catalog edits use OutcomeCatalogVersions; live CLO rows use /CLOs/{id}.
  const base = `/CLOs/${cloId}`;
  return await request(
    withQuery(base, {
      offeredCourseId,
      teacherUserId: teacherUserId ?? clo?.teacherUserId,
    }),
    {
      method: "PUT",
      body: JSON.stringify({
        teacherUserId: teacherUserId ?? clo?.teacherUserId,
        cloCode: clo?.cloCode,
        cloDescription: clo?.cloDescription,
        offeredCourseId,
      }),
    }
  );
};

/** Deletes a CLO (DELETE /CLOs/{cloId}). */
export const deleteCLO = async (cloId, { archiveId, offeredCourseId, teacherUserId } = {}) => {
  const base = `/CLOs/${cloId}`;
  return await request(withQuery(base, { offeredCourseId, teacherUserId }), {
    method: "DELETE",
  });
};

/** Sends the course's CLOs for HOD approval (POST /CLOs/submit-by-program-course/{programCourseId}). */
export const submitCLOsForApproval = async (
  programCourseId,
  { offeredCourseId, submittedByUserId } = {}
) => {
  return await request(
    withQuery(`/CLOs/submit-by-program-course/${programCourseId}`, {
      offeredCourseId,
      submittedByUserId,
    }),
    { method: "POST" }
  );
};

/** Import CLOs (POST /CLOs/program-course/{programCourseId}/import). */
export const importCLOs = async (programCourseId, file, { offeredCourseId, teacherUserId, sessionId } = {}) => {
  const formData = new FormData();
  appendFormFile(formData, "file", file, "clos.xlsx");
  if (teacherUserId) formData.append("teacherUserId", String(teacherUserId));
  if (offeredCourseId) formData.append("offeredCourseId", String(offeredCourseId));
  if (sessionId) formData.append("sessionId", String(sessionId));

  return await request(`/CLOs/program-course/${programCourseId}/import`, {
    method: "POST",
    body: formData,
    timeoutMs: 120000,
  });
};
