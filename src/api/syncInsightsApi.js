/** API calls for Sync Insights (the optional extra sync view behind the "Sync Insights" button). */
import request from "./apiClient";

/** Adds ?startDate=yyyy-mm-dd when a date is given. */
function withDate(path, startDate) {
  return startDate ? `${path}${path.includes("?") ? "&" : "?"}startDate=${encodeURIComponent(startDate)}` : path;
}

/** One course with all its sections (GET /SyncInsights/offered-course/{id}). */
export async function getSyncInsights(offeredCourseId, startDate) {
  return await request(withDate(`/SyncInsights/offered-course/${offeredCourseId}`, startDate));
}

/** Sends the HOD an alert for sections too far behind (POST /SyncInsights/offered-course/{id}/notify-hod). */
export async function notifyHodAboutSync(offeredCourseId, startDate) {
  return await request(withDate(`/SyncInsights/offered-course/${offeredCourseId}/notify-hod`, startDate), { method: "POST" });
}

/** Every course of a program (GET /SyncInsights/overview). */
export async function getSyncOverview(programId, { sessionId, startDate } = {}) {
  let path = `/SyncInsights/overview?programId=${programId}`;
  if (sessionId) path += `&sessionId=${sessionId}`;
  return await request(withDate(path, startDate));
}

/** Saves the semester start date of a session (PUT /SyncInsights/session/{id}/start-date). */
export async function saveSessionStartDate(sessionId, startDate) {
  return await request(`/SyncInsights/session/${sessionId}/start-date`, {
    method: "PUT",
    body: JSON.stringify({ startDate: startDate || null }),
  });
}
