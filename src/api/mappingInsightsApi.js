/** API calls for Mapping Insights (the optional CLO-PLO view behind the "Mapping Insights" button). */
import request, { API_BASE_URL, getAuthToken } from "./apiClient";

function query(params) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== "") q.set(k, v);
  });
  const s = q.toString();
  return s ? `?${s}` : "";
}

/** Per-PLO totals / remaining, not-100% PLOs, unmapped CLOs (GET /MappingInsights/program-course/{id}). */
export async function getMappingInsights(programCourseId, { offeredCourseId, sessionId } = {}) {
  return await request(`/MappingInsights/program-course/${programCourseId}${query({ offeredCourseId, sessionId })}`);
}

/** What "copy from previous session" would do (GET .../copy-preview). */
export async function getMappingCopyPreview(programCourseId, { offeredCourseId, sessionId, fromSessionId } = {}) {
  return await request(
    `/MappingInsights/program-course/${programCourseId}/copy-preview${query({ offeredCourseId, sessionId, fromSessionId })}`
  );
}

/** Copies the missing CLO-PLO rows from another session as Draft (POST .../copy-from-session). */
export async function copyMappingFromSession(programCourseId, { offeredCourseId, sessionId, fromSessionId } = {}) {
  return await request(
    `/MappingInsights/program-course/${programCourseId}/copy-from-session${query({ offeredCourseId, sessionId, fromSessionId })}`,
    { method: "POST" }
  );
}

/** Downloads the CLO-PLO matrix PDF (GET .../export/pdf). */
export async function downloadMappingPdf(programCourseId, { offeredCourseId, sessionId } = {}, fallbackName = "CLO_PLO_Matrix.pdf") {
  const url = `${API_BASE_URL}/MappingInsights/program-course/${programCourseId}/export/pdf${query({ offeredCourseId, sessionId })}`;
  const response = await fetch(url, { headers: { Authorization: `Bearer ${getAuthToken()}` } });
  if (!response.ok) {
    const text = await response.text();
    let message = text;
    try {
      message = JSON.parse(text)?.message || text;
    } catch {
      // Keep the plain-text server response.
    }
    throw new Error(message || "Could not make the PDF.");
  }
  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") || "";
  const encodedName = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  const basicName = disposition.match(/filename="?([^";]+)"?/i)?.[1];
  const fileName = (encodedName ? decodeURIComponent(encodedName) : basicName || fallbackName)
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, "_")
    .trim();
  const link = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = link;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(link);
}
