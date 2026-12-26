import request, { API_BASE_URL, getAuthToken } from "./apiClient";

/** Student portal: every call returns only the signed-in student's own data. */

/** Get student me (GET /StudentPortal/me). */
export const getStudentMe = () => request("/StudentPortal/me");

/**
 * Gets the question papers of one of the student's courses (GET
 * /StudentPortal/courses/{offeredCourseId}/papers).
 */
export const getStudentPapers = (offeredCourseId) =>
  request(`/StudentPortal/courses/${encodeURIComponent(offeredCourseId)}/papers`);

/** Gets the student's marks in a course (GET /StudentPortal/courses/{offeredCourseId}/marks). */
export const getStudentMarks = (offeredCourseId) =>
  request(`/StudentPortal/courses/${encodeURIComponent(offeredCourseId)}/marks`);

/** Gets the student's result in a course (GET /StudentPortal/courses/{offeredCourseId}/result). */
export const getStudentResult = (offeredCourseId) =>
  request(`/StudentPortal/courses/${encodeURIComponent(offeredCourseId)}/result`);

/** Gets the student's PLO results in a course (GET /StudentPortal/courses/{offeredCourseId}/plo). */
export const getStudentCoursePlo = (offeredCourseId) =>
  request(`/StudentPortal/courses/${encodeURIComponent(offeredCourseId)}/plo`);

/** Topics to revise: failed PLO -> failed CLOs -> mapped topics (GET /StudentPortal/courses/{id}/topics-to-study). */
export const getStudentTopicsToStudy = (offeredCourseId) =>
  request(`/StudentPortal/courses/${encodeURIComponent(offeredCourseId)}/topics-to-study`);

/** Gets the student's PLO matrix, optionally for one program (GET /StudentPortal/plo-matrix). */
export const getStudentPloMatrixForMe = (programId) =>
  request(`/StudentPortal/plo-matrix${programId ? `?programId=${encodeURIComponent(programId)}` : ""}`);

/** Change student password (POST /StudentPortal/change-password). */
export const changeStudentPassword = (currentPassword, newPassword) =>
  request("/StudentPortal/change-password", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword }),
  });

/** Downloads a question paper and saves it to the student's computer. */
export async function downloadStudentPaper(fileId, fallbackName = "Question Paper") {
  const token = getAuthToken();
  const response = await fetch(`${API_BASE_URL}/StudentPortal/papers/${encodeURIComponent(fileId)}/download`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) {
    let message = "Could not download the paper.";
    try {
      message = (await response.json())?.message || message;
    } catch {
      /* ignore */
    }
    throw new Error(message);
  }
  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") || "";
  const encodedName = disposition.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
  const basicName = disposition.match(/filename="?([^";]+)"?/i)?.[1];
  const fileName = (encodedName ? decodeURIComponent(encodedName) : basicName || fallbackName)
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, "_")
    .trim();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
