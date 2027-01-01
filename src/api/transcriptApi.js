/** API calls for the student transcript (courses, grades, GPA per semester, CGPA) and its PDF. */
import request, { API_BASE_URL, getAuthToken } from "./apiClient";

/** Signed-in student's own transcript (GET /StudentPortal/transcript). */
export async function getMyTranscript() {
  return await request("/StudentPortal/transcript");
}

/** Staff (Admin / HOD / Director): transcript by ARID number (GET /Transcripts/student?arid=). */
export async function getTranscriptByArid(arid) {
  return await request(`/Transcripts/student?arid=${encodeURIComponent(arid)}`);
}

/** Downloads the student's own transcript PDF. */
export async function downloadMyTranscriptPdf() {
  await downloadPdf(`${API_BASE_URL}/StudentPortal/transcript/pdf`, "Transcript.pdf");
}

/** Downloads a student's transcript PDF by ARID number (staff). */
export async function downloadTranscriptPdfByArid(arid) {
  await downloadPdf(
    `${API_BASE_URL}/Transcripts/student/pdf?arid=${encodeURIComponent(arid)}`,
    `Transcript_${arid}.pdf`,
  );
}

/** Fetches a PDF with the login token and saves it to the computer. */
async function downloadPdf(url, fallbackName) {
  const response = await fetch(url, { headers: { Authorization: `Bearer ${getAuthToken()}` } });
  if (!response.ok) {
    const text = await response.text();
    let message = text;
    try {
      message = JSON.parse(text)?.message || text;
    } catch {
      // Keep the plain-text server response.
    }
    throw new Error(message || "Could not make the transcript PDF.");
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
