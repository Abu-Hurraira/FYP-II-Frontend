/** Data imports accept Excel and Word: the server reads the table inside a .docx like a sheet. */
export const IMPORT_ACCEPT =
  ".xlsx,.docx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export const IMPORT_FILE_HINT = "Excel (.xlsx) or Word (.docx)";

export function isImportFile(name) {
  return /\.(xlsx|docx)$/i.test(String(name || "").trim());
}

export function isWordFile(name) {
  return /\.docx$/i.test(String(name || "").trim());
}
