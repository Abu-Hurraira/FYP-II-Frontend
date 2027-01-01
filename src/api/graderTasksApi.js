/** API calls for grader tasks: the grader's own tasks and the teacher's grader tasks page. */
import request from "./apiClient";

/** Converts one task from the server reply into the shape the screen uses. */
function mapTask(t) {
  return {
    taskCode: t.taskCode ?? t.TaskCode ?? "",
    label: t.label ?? t.Label ?? "",
    assigned: Boolean(t.assigned ?? t.Assigned),
    progressText: t.progressText ?? t.ProgressText ?? "",
    done: t.done ?? t.Done ?? 0,
    total: t.total ?? t.Total ?? 0,
    limitToSelected: Boolean(t.limitToSelected ?? t.LimitToSelected),
    assessmentIds: (t.assessmentIds ?? t.AssessmentIds ?? []).map(Number),
  };
}

/** Converts one course (with its tasks) from the server reply into the shape the screen uses. */
function mapCourse(c) {
  return {
    graderAllocationId: c.graderAllocationId ?? c.GraderAllocationId,
    offeredCourseId: c.offeredCourseId ?? c.OfferedCourseId,
    courseTitle: c.courseTitle ?? c.CourseTitle ?? "",
    courseCode: c.courseCode ?? c.CourseCode ?? "",
    sectionName: c.sectionName ?? c.SectionName ?? "",
    teacherUserId: c.teacherUserId ?? c.TeacherUserId,
    teacherName: c.teacherName ?? c.TeacherName ?? "",
    teacherEmail: c.teacherEmail ?? c.TeacherEmail ?? "",
    tasks: (c.tasks ?? c.Tasks ?? []).map(mapTask),
    papers: (c.papers ?? c.Papers ?? []).map((p) => ({
      assessmentId: Number(p.assessmentId ?? p.AssessmentId),
      assessmentTypeName: p.assessmentTypeName ?? p.AssessmentTypeName ?? "",
      title: p.title ?? p.Title ?? "",
    })),
  };
}

/** Converts one grader workspace from the server reply into the shape the screen uses. */
function mapWorkspace(g) {
  return {
    graderAllocationId: g.graderAllocationId ?? g.GraderAllocationId,
    graderUserId: g.graderUserId ?? g.GraderUserId,
    graderName: g.graderName ?? g.GraderName ?? "",
    graderEmail: g.graderEmail ?? g.GraderEmail ?? "",
    courses: (g.courses ?? g.Courses ?? []).map(mapCourse),
  };
}

/** Get grader tasks mine (GET /GraderTasks/mine). */
export async function getGraderTasksMine() {
  const data = await request("/GraderTasks/mine");
  return (Array.isArray(data) ? data : []).map(mapCourse);
}

/** Gets a teacher's grader tasks page (GET /GraderTasks/teacher/{teacherUserId}). */
export async function getTeacherGraderTasks(teacherUserId, programId) {
  const pid = Number(programId);
  const qs = Number.isFinite(pid) && pid > 0 ? `?programId=${pid}` : "";
  const data = await request(`/GraderTasks/teacher/${teacherUserId}${qs}`);
  return {
    catalog: (data.catalog ?? data.Catalog ?? []).map((c) => ({
      taskCode: c.taskCode ?? c.TaskCode ?? "",
      label: c.label ?? c.Label ?? "",
    })),
    graders: (data.graders ?? data.Graders ?? []).map(mapWorkspace),
  };
}

/** Save grader tasks (PUT /GraderTasks). */
export async function saveGraderTasks(payload) {
  const data = await request("/GraderTasks", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  return {
    catalog: (data.catalog ?? data.Catalog ?? []).map((c) => ({
      taskCode: c.taskCode ?? c.TaskCode ?? "",
      label: c.label ?? c.Label ?? "",
    })),
    graders: (data.graders ?? data.Graders ?? []).map(mapWorkspace),
  };
}
