/** API calls for the HOD content review queue (details, approve, reject). */
import request from "./apiClient";

/** Get HOD content review queue (GET /HodContentReview/{hodUserId}/queue). */
export async function getHodContentReviewQueue(hodUserId) {
  return await request(`/HodContentReview/${hodUserId}/queue`);
}

/** Get HOD submission details (GET /HodContentReview/{submissionId}/details). */
export async function getHodSubmissionDetails(submissionId, hodUserId) {
  return await request(`/HodContentReview/${submissionId}/details?hodUserId=${hodUserId}`);
}

/** Approve HOD submission (POST /HodContentReview/{submissionId}/approve). */
export async function approveHodSubmission(submissionId, hodUserId, feedback = "") {
  return await request(`/HodContentReview/${submissionId}/approve`, {
    method: "POST",
    body: JSON.stringify({
      hodUserId,
      hodFeedback: feedback,
    }),
  });
}

/** Reject HOD submission (POST /HodContentReview/{submissionId}/reject). */
export async function rejectHodSubmission(submissionId, hodUserId, feedback = "") {
  return await request(`/HodContentReview/${submissionId}/reject`, {
    method: "POST",
    body: JSON.stringify({
      hodUserId,
      hodFeedback: feedback,
    }),
  });
}
