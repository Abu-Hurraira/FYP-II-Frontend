/** ARID number format: YYYY-Arid-NNNN (e.g. 2023-Arid-0184). Any letter case is accepted. */
export const ARID_FORMAT_HINT = "ARID number must be in the format YYYY-Arid-NNNN, e.g. 2023-Arid-0184.";
export const ARID_PLACEHOLDER = "e.g. 2023-Arid-0184";

/** Returns the standard form (2023-Arid-0184), or null when the value is not a valid ARID number. */
export function normalizeAridNumber(value) {
  const match = String(value ?? "").trim().match(/^(\d{4})-arid-(\d{4})$/i);
  return match ? `${match[1]}-Arid-${match[2]}` : null;
}
