/** API calls for the HOD to review submitted course folders (view, approve, reject, unlock). */
import request from "./apiClient";

/** Approve submitted folder (POST /HodFolder/submitted/{offeredCourseId}/approve). */
export async function approveSubmittedFolder(offeredCourseId, hodUserId, feedback) {
  return await request(`/HodFolder/submitted/${offeredCourseId}/approve`, {
    method: "POST",
    body: JSON.stringify({ hodUserId, feedback: feedback || null }),
  });
}

/** Reject submitted folder (POST /HodFolder/submitted/{offeredCourseId}/reject). */
export async function rejectSubmittedFolder(offeredCourseId, hodUserId, reason) {
  return await request(`/HodFolder/submitted/${offeredCourseId}/reject`, {
    method: "POST",
    body: JSON.stringify({ hodUserId, feedback: reason }),
  });
}

/** Unlock submitted folder (POST /HodFolder/submitted/{offeredCourseId}/unlock). */
export async function unlockSubmittedFolder(offeredCourseId, hodUserId, feedback) {
  return await request(`/HodFolder/submitted/${offeredCourseId}/unlock`, {
    method: "POST",
    body: JSON.stringify({ hodUserId, feedback: feedback || null }),
  });
}

/** Get HOD submitted folder overview (GET /HodFolder/submitted/{offeredCourseId}). */
export async function getHodSubmittedFolderOverview(offeredCourseId) {
  return await request(`/HodFolder/submitted/${offeredCourseId}`);
}

/** Get HOD submitted folder files (GET /HodFolder/submitted/{offeredCourseId}/folders/{directoryId}/files). */
export async function getHodSubmittedFolderFiles(offeredCourseId, directoryId) {
  return await request(`/HodFolder/submitted/${offeredCourseId}/folders/${directoryId}/files`);
}
