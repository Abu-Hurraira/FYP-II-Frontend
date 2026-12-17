/** API calls for the HOD upload allocation (which tasks each section must do). */
import request from "./apiClient";
import { normalizeAllocationConfig } from "../utils/hodUploadAllocationStorage";

/** Get HOD upload allocation (GET /HodUploadAllocation). */
export async function getHodUploadAllocation() {
  const data = await request("/HodUploadAllocation");
  return normalizeAllocationConfig(data);
}

/** Per-section upload flags for teacher UI. */
export function normalizeOfferedCourseUploadPermissions(raw) {
  if (!raw || typeof raw !== "object") {
    return {
      clos: false,
      cloPloMapping: false,
      cloTaskMapping: false,
      mid: false,
      final: false,
      folderTemplate: false,
      configured: false,
      isAllocatedTeacher: false,
    };
  }
  return {
    offeredCourseId: raw.offeredCourseId ?? raw.OfferedCourseId,
    configured: Boolean(raw.configured ?? raw.Configured),
    clos: Boolean(raw.clos ?? raw.Clos),
    cloPloMapping: Boolean(raw.cloPloMapping ?? raw.CloPloMapping),
    cloTaskMapping: Boolean(raw.cloTaskMapping ?? raw.CloTaskMapping),
    mid: Boolean(raw.mid ?? raw.Mid),
    final: Boolean(raw.final ?? raw.Final),
    folderTemplate: Boolean(raw.folderTemplate ?? raw.FolderTemplate),
    isAllocatedTeacher: Boolean(raw.isAllocatedTeacher ?? raw.IsAllocatedTeacher),
  };
}

/**
 * Gets the allocated tasks/permissions of one section (GET /HodUploadAllocation/offered-
 * course/{offeredCourseId}).
 */
export async function getOfferedCourseUploadPermissions(offeredCourseId, teacherUserId) {
  const qs =
    teacherUserId != null && teacherUserId !== ""
      ? `?teacherUserId=${encodeURIComponent(teacherUserId)}`
      : "";
  const data = await request(`/HodUploadAllocation/offered-course/${offeredCourseId}${qs}`);
  return normalizeOfferedCourseUploadPermissions(data);
}

/** Tasks the HOD allocated to this teacher, grouped by course (selected program only). */
export async function getTeacherAllocatedTasks(teacherUserId, programId) {
  const pid = Number(programId);
  const qs = Number.isFinite(pid) && pid > 0 ? `?programId=${pid}` : "";
  const data = await request(`/HodUploadAllocation/teacher/${teacherUserId}${qs}`);
  const courses = data?.courses ?? data?.Courses ?? [];
  return courses.map((c) => ({
    courseId: c.courseId ?? c.CourseId,
    courseTitle: c.courseTitle ?? c.CourseTitle ?? "",
    courseCode: c.courseCode ?? c.CourseCode ?? "",
    sections: c.sections ?? c.Sections ?? [],
    allocatedSections: c.allocatedSections ?? c.AllocatedSections ?? [],
    clos: Boolean(c.clos ?? c.Clos),
    mid: Boolean(c.mid ?? c.Mid),
    final: Boolean(c.final ?? c.Final),
    folderContents: Boolean(c.folderContents ?? c.FolderContents),
    closDone: Boolean(c.closDone ?? c.ClosDone),
    midDone: Boolean(c.midDone ?? c.MidDone),
    finalDone: Boolean(c.finalDone ?? c.FinalDone),
    folderContentsDone: Boolean(c.folderContentsDone ?? c.FolderContentsDone),
  }));
}

/** Every task of one course section with whether it is complete (HOD tasks + course work). */
export async function getCourseChecklist(offeredCourseId, teacherUserId) {
  const qs = teacherUserId ? `?teacherUserId=${encodeURIComponent(teacherUserId)}` : "";
  return await request(`/HodUploadAllocation/offered-course/${offeredCourseId}/checklist${qs}`, { timeoutMs: 60000 });
}

/** Save HOD upload allocation (PUT /HodUploadAllocation). */
export async function saveHodUploadAllocation(config, hodUserId) {
  const allocations = config?.allocations ?? {};
  const payload = {
    hodUserId: Number(hodUserId) || 0,
    configured: Boolean(config?.configured),
    allocations,
    items: Object.entries(allocations).map(([id, row]) => ({
      offeredCourseId: Number(id),
      clos: Boolean(row?.clos),
      cloPloMapping: Boolean(row?.cloPloMapping),
      cloTaskMapping: Boolean(row?.cloTaskMapping),
      mid: Boolean(row?.mid),
      final: Boolean(row?.final),
      folderTemplate: Boolean(row?.folderTemplate),
    })),
    updatedAt: new Date().toISOString(),
  };

  const data = await request("/HodUploadAllocation", {
    method: "PUT",
    body: JSON.stringify(payload),
    timeoutMs: 120000,
  });
  return normalizeAllocationConfig(data ?? payload);
}

/** Clear HOD upload allocation (DELETE /HodUploadAllocation). */
export async function clearHodUploadAllocation() {
  const data = await request("/HodUploadAllocation", {
    method: "DELETE",
    timeoutMs: 60000,
  });
  return normalizeAllocationConfig(data);
}
