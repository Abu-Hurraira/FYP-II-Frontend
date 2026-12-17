/** API calls for grader allocations (which grader works for which teacher). */
import request from "./apiClient";

/** Get grader allocations (GET /GraderAllocations). */
export const getGraderAllocations = async () => {
  return await request("/GraderAllocations");
};

/** Create grader allocation (POST /GraderAllocations). */
export const createGraderAllocation = async (allocation) => {
  return await request("/GraderAllocations", {
    method: "POST",
    body: JSON.stringify(allocation),
  });
};

/** Delete grader allocation (DELETE /GraderAllocations/{allocationId}). */
export const deleteGraderAllocation = async (allocationId) => {
  return await request(`/GraderAllocations/${allocationId}`, {
    method: "DELETE",
  });
};
/** Teacher/HOD creates a grader account by hand; it is allocated to that teacher. */
export const createTeacherGrader = async (payload) => {
  return await request("/GraderAllocations/teacher-grader", {
    method: "POST",
    body: JSON.stringify(payload),
  });
};
