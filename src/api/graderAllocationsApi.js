import request from "./apiClient";

export const getGraderAllocations = async () => {
  return await request("/GraderAllocations");
};

export const createGraderAllocation = async (allocation) => {
  return await request("/GraderAllocations", {
    method: "POST",
    body: JSON.stringify(allocation),
  });
};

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
