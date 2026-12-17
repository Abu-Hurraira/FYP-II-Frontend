/** Data imports accept Excel and Word: the server reads the table inside a .docx like a sheet. */
export const IMPORT_ACCEPT =
  ".xlsx,.docx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export const IMPORT_FILE_HINT = "Excel (.xlsx) or Word (.docx)";

/** True for supported import files (.xlsx or .docx). */
export function isImportFile(name) {
  return /\.(xlsx|docx)$/i.test(String(name || "").trim());
}

/** True for Word files (.docx). */
export function isWordFile(name) {
  return /\.docx$/i.test(String(name || "").trim());
}
