/**
 * Helpers that link grader accounts to students (by ARID number/email) and to teachers (allocations), plus
 * grader import helpers.
 */
import { GRADER_ROLE_ID } from "./constants";
import { API_BASE_URL, getAuthToken } from "../api/apiClient";
import { isWordFile } from "./importFile";

export { GRADER_ROLE_ID };

/** ARID number in a standard form (trimmed, uppercase). */
export function normalizeArid(value) {
  if (value == null || value === "") return "";
  return String(value).trim().toUpperCase();
}

/** Set of ARID numbers of all graders. */
export function buildGraderAridSet(graders) {
  const set = new Set();
  for (const g of graders || []) {
    const arid = normalizeArid(g.aridNo ?? g.AridNo);
    if (arid) set.add(arid);
  }
  return set;
}

/** True when the student is already a grader. */
export function isStudentNominatedGrader(student, graderAridSet) {
  return graderAridSet.has(normalizeArid(student?.aridNo));
}

/** Finds the student record of a grader account (by ARID number, then email). */
export function findStudentForGraderUser(grader, students) {
  const { byArid, byEmail } = buildStudentLookupMaps(students);
  const arid = normalizeArid(grader?.aridNo ?? grader?.AridNo);
  if (arid && byArid.has(arid)) return byArid.get(arid);

  const email = String(grader?.email ?? grader?.Email ?? "").trim().toLowerCase();
  if (email && byEmail.has(email)) return byEmail.get(email);

  return null;
}

/** Only the graders that are linked to a student in the list. */
export function filterGradersLinkedToStudents(graders, students) {
  return (graders || []).filter((grader) => findStudentForGraderUser(grader, students));
}

/** True when the grader account is linked to a registered student. */
export function isGraderLinkedToRegisteredStudent(grader, students) {
  return !!findStudentForGraderUser(grader, students);
}

/** Finds the grader account of a student (by ARID number or email). */
export function findGraderUserForStudent(student, graders) {
  const arid = normalizeArid(student?.aridNo);
  const email = String(student?.email || "").trim().toLowerCase();
  return (
    (graders || []).find((grader) => {
      if (arid && normalizeArid(grader.aridNo ?? grader.AridNo) === arid) return true;
      if (email && String(grader.email ?? grader.Email ?? "").trim().toLowerCase() === email) return true;
      return false;
    }) || null
  );
}

/** Finds the grader allocation (teacher link) of a student. */
export function findGraderAllocationForStudent(student, graders, allocations) {
  const graderUser = findGraderUserForStudent(student, graders);
  if (!graderUser?.userId) return null;

  return (
    (allocations || []).find(
      (item) => Number(item.graderUserId ?? item.GraderUserId) === Number(graderUser.userId)
    ) || null
  );
}

/** Name of the teacher in an allocation. */
export function getAssignedTeacherName(allocation) {
  if (!allocation) return "";
  return String(allocation.teacherName ?? allocation.TeacherName ?? "").trim();
}

/** Finds the allocation of a grader account. */
export function findAllocationForGraderUser(graderUserId, allocations) {
  return (
    (allocations || []).find(
      (item) => Number(item.graderUserId ?? item.GraderUserId) === Number(graderUserId)
    ) || null
  );
}

/** True when the grader is allocated to any teacher. */
export function isGraderAssignedToTeacher(graderUserId, allocations) {
  return !!findAllocationForGraderUser(graderUserId, allocations);
}

/** Finds the allocation between a grader and a specific teacher. */
export function findAllocationForGraderAndTeacher(graderUserId, teacherUserId, allocations) {
  return (
    (allocations || []).find(
      (item) =>
        Number(item.graderUserId ?? item.GraderUserId) === Number(graderUserId) &&
        Number(item.teacherUserId ?? item.TeacherUserId) === Number(teacherUserId)
    ) || null
  );
}

/** True when the grader is allocated to this teacher. */
export function isGraderAssignedToTeacherUser(graderUserId, teacherUserId, allocations) {
  if (!teacherUserId) return false;
  return !!findAllocationForGraderAndTeacher(graderUserId, teacherUserId, allocations);
}

/** All grader allocations of a teacher. */
export function getGradersAssignedToTeacher(teacherUserId, allocations) {
  if (!teacherUserId) return [];
  return (allocations || []).filter(
    (item) => Number(item.teacherUserId ?? item.TeacherUserId) === Number(teacherUserId)
  );
}

/** True when the user's email (or name) matches the search text. */
export function matchesEmailSearch(user, query) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return true;
  const email = String(user?.email ?? user?.Email ?? "").toLowerCase();
  const name = String(user?.fullName ?? user?.FullName ?? "").toLowerCase();
  return email.includes(q) || name.includes(q);
}

/** True when the grader matches the search text. */
export function matchesGraderSearch(grader, query) {
  const q = String(query || "").trim().toLowerCase();
  if (!q) return true;
  const email = String(grader?.email ?? "").toLowerCase();
  const arid = normalizeArid(grader?.aridNo).toLowerCase();
  const name = String(grader?.fullName ?? "").toLowerCase();
  return email.includes(q) || arid.includes(q) || name.includes(q);
}

/** Example rows shown in the grader Excel import modal. */
export const GRADER_IMPORT_SAMPLE_ROWS = [
  { ARID: "23-ARID-0123", Email: "aliislam@gmail.com" },
  { ARID: "24-ARID-0456", Email: "" },
  { ARID: "24-ARID-0789", Email: "student@biit.edu.pk" },
];

/** The grader's email: the student's email, or "<arid>@biit.edu.pk". */
export function defaultGraderEmail(student) {
  const email = String(student?.email || "").trim();
  if (email) return email;
  const slug = normalizeArid(student.aridNo).replace(/-/g, "").toLowerCase();
  return `${slug}@biit.edu.pk`;
}

/** Data for creating a grader account from a student (password = ARID number). */
export function buildGraderUserPayload(student) {
  const aridNo = String(student.aridNo || "").trim();
  return {
    fullName: String(student.fullName || "").trim(),
    email: defaultGraderEmail(student),
    password: aridNo,
    roleId: GRADER_ROLE_ID,
    rank: "Grader",
    aridNo,
  };
}

/** Reads a value from an imported row by any of the possible column names (case-insensitive). */
function pickRowValue(row, keys) {
  const entries = Object.entries(row || {});
  for (const key of keys) {
    const target = key.toLowerCase();
    const hit = entries.find(([k]) => String(k).trim().toLowerCase() === target);
    if (hit && String(hit[1] ?? "").trim()) return String(hit[1]).trim();
  }
  for (const [k, v] of entries) {
    const lower = String(k).trim().toLowerCase();
    if (keys.some((key) => lower.includes(key.toLowerCase())) && String(v ?? "").trim()) {
      return String(v).trim();
    }
  }
  return "";
}

/** Finds the student for an imported row (by ARID number, then email). */
export function matchStudentFromImportRow(row, studentsByArid, studentsByEmail) {
  const arid = normalizeArid(
    pickRowValue(row, ["arid", "aridno", "arid no", "arid number", "ardi", "ardi no", "ardi number", "roll", "roll no", "rollno"])
  );
  if (arid && studentsByArid.has(arid)) return studentsByArid.get(arid);

  const email = pickRowValue(row, ["email", "mail"]).toLowerCase();
  if (email && studentsByEmail.has(email)) return studentsByEmail.get(email);

  const firstValue = Object.values(row || {}).map((v) => String(v ?? "").trim()).find(Boolean);
  const fromFirst = normalizeArid(firstValue);
  if (fromFirst && studentsByArid.has(fromFirst)) return studentsByArid.get(fromFirst);

  return null;
}

/** Word (.docx) files are converted by the server into an .xlsx of the document's table. */
async function readImportBuffer(file) {
  if (!isWordFile(file?.name)) return file.arrayBuffer();
  const formData = new FormData();
  formData.append("file", file, file.name);
  const token = getAuthToken();
  const res = await fetch(`${API_BASE_URL}/ImportFiles/to-excel`, {
    method: "POST",
    body: formData,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  if (!res.ok) {
    let message = "The Word file could not be read.";
    try {
      message = (await res.json())?.message || message;
    } catch {
      // keep the default message
    }
    throw new Error(message);
  }
  return res.arrayBuffer();
}

/** Reads all rows of the first sheet of an uploaded Excel/Word file. */
export async function parseExcelRows(file) {
  const XLSX = await import("xlsx");
  const buffer = await readImportBuffer(file);
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) return [];
  return XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { defval: "" });
}

/** Lookup maps of students by ARID number and by email. */
export function buildStudentLookupMaps(students) {
  const byArid = new Map();
  const byEmail = new Map();
  for (const student of students || []) {
    const arid = normalizeArid(student.aridNo);
    if (arid) byArid.set(arid, student);
    const email = String(student.email || "").trim().toLowerCase();
    if (email) byEmail.set(email, student);
  }
  return { byArid, byEmail };
}
