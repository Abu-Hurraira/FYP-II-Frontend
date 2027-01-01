/** API call for the Admin audit log (who did what). */
import request from "./apiClient";

/**
 * Get audit log lines (GET /AuditLogs).
 * params: { search, action, role, from, to, failedOnly, page, pageSize } — empty values are left out.
 */
export async function getAuditLogs(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "" && value !== false) {
      query.set(key, String(value));
    }
  });
  const text = query.toString();
  return await request(`/AuditLogs${text ? `?${text}` : ""}`);
}
