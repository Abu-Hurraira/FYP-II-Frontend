import React, { useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getHodUploadAllocation, saveHodUploadAllocation } from "../../api/hodUploadAllocationApi";
import { getOfferedCourses } from "../../api/offeredCoursesApi";
import { AuthContext } from "../../context/AuthContext.jsx";
import { useHodProgram } from "../../context/HodProgramContext.jsx";
import theme from "../../styles/theme";
import HodMintHeader from "../../components/HodMintHeader.jsx";
import { showAlert, showConfirm } from "../../utils/dialogs";
import {
  buildSectionAAllocations,
  countVisibleTicks,
  isSectionA,
  normalizeAllocationRow,
  rowHasAnyPermission,
  rowsEqual,
} from "../../utils/hodUploadAllocationStorage";

/**
 * Table columns. "CLOs" covers CLOs + CLO-PLO Map + Task-CLO Map (always set together).
 * Each column lists the allocation flags it controls.
 */
const ALLOCATION_COLUMNS = [
  { key: "clos", label: "CLOs", flags: ["clos", "cloPloMapping", "cloTaskMapping"] },
  { key: "mid", label: "Mid", flags: ["mid"] },
  { key: "final", label: "Final", flags: ["final"] },
  { key: "folderTemplate", label: "Folder Contents", flags: ["folderTemplate"] },
];

/** True when any of the column's flags is ticked in the row. */
function columnChecked(row, column) {
  return column.flags.some((flag) => Boolean(row?.[flag]));
}

/** One row per teacher per course (all of that teacher's sections of the course). */
function groupKeyOf(course) {
  return `${course.courseId ?? course.courseCode}:${course.teacherUserId}`;
}

/** Groups offered courses of the same subject and teacher into one row. */
function buildTeacherCourseGroups(offeredCourses) {
  const map = new Map();
  for (const course of offeredCourses) {
    const key = groupKeyOf(course);
    if (!map.has(key)) {
      map.set(key, {
        key,
        courseId: course.courseId,
        courseTitle: course.courseTitle,
        courseCode: course.courseCode,
        teacherUserId: course.teacherUserId,
        teacherName: course.teacherName,
        members: [],
      });
    }
    map.get(key).members.push(course);
  }
  return [...map.values()].sort((a, b) => {
    const courseCmp = String(a.courseTitle).localeCompare(String(b.courseTitle));
    if (courseCmp !== 0) return courseCmp;
    return String(a.teacherName).localeCompare(String(b.teacherName));
  });
}

/** The single section of a teacher-course row that receives the permissions. */
function pickPermissionSection(members, savedRows) {
  const holder = members.find((course) =>
    rowHasAnyPermission(normalizeAllocationRow(savedRows[String(course.offeredCourseId)]))
  );
  if (holder) return holder;
  return members.find((course) => isSectionA(course.sectionName)) ?? members[0];
}

/** A teacher-course row is ticked when any of its sections holds that permission. */
function buildGroupRows(groups, offeredCourseRows) {
  const result = {};
  for (const group of groups) {
    const merged = normalizeAllocationRow(null);
    for (const course of group.members) {
      const row = normalizeAllocationRow(offeredCourseRows[String(course.offeredCourseId)]);
      for (const flag of Object.keys(merged)) {
        merged[flag] = merged[flag] || row[flag];
      }
    }
    result[group.key] = merged;
  }
  return result;
}

/** Makes an offered course from the server use the same field names. */
function normalizeOfferedCourse(raw) {
  return {
    offeredCourseId: raw.offeredCourseId ?? raw.OfferedCourseId,
    courseId: raw.courseId ?? raw.CourseId,
    sectionId: raw.sectionId ?? raw.SectionId,
    teacherUserId: raw.teacherUserId ?? raw.TeacherUserId,
    courseTitle: raw.courseTitle ?? raw.CourseTitle ?? "",
    courseCode: raw.courseCode ?? raw.CourseCode ?? "",
    sectionName: raw.sectionName ?? raw.SectionName ?? "",
    teacherName: raw.teacherName ?? raw.TeacherName ?? "",
    programId: raw.programId ?? raw.ProgramId ?? null,
    programName: raw.programName ?? raw.ProgramName ?? "",
    programCode: raw.programCode ?? raw.ProgramCode ?? "",
  };
}

/** Sorts offered courses by course title, then section. */
function sortOfferedCourses(rows) {
  return [...rows].sort((a, b) => {
    const courseCmp = String(a.courseTitle).localeCompare(String(b.courseTitle));
    if (courseCmp !== 0) return courseCmp;
    return String(a.sectionName).localeCompare(String(b.sectionName), undefined, { numeric: true });
  });
}

/** Allocation row for every offered course from the saved config. */
function buildRowsFromConfig(offeredCourses, config) {
  const saved = config?.allocations ?? {};
  const rows = {};

  for (const course of offeredCourses) {
    const key = String(course.offeredCourseId);
    rows[key] = normalizeAllocationRow(saved[key]);
  }

  return rows;
}

/** HOD page to tick which tasks (CLOs, mappings, Mid, Final, folder) each course/teacher must do. */
export default function HodAllocationScreen() {
  const { user } = useContext(AuthContext);
  const { selectedProgramId, selectedProgram } = useHodProgram();
  const [offeredCourses, setOfferedCourses] = useState([]);
  const [rows, setRows] = useState({});
  const [savedRows, setSavedRows] = useState({});
  const [otherProgramAllocations, setOtherProgramAllocations] = useState({});
  const [configured, setConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [search, setSearch] = useState("");

  // Course groups (same subject and teacher).
  const groups = useMemo(() => buildTeacherCourseGroups(offeredCourses), [offeredCourses]);
  // Current ticks for each group.
  const groupRows = useMemo(() => buildGroupRows(groups, rows), [groups, rows]);
  // Saved ticks for each group (to show what is already saved).
  const savedGroupRows = useMemo(() => buildGroupRows(groups, savedRows), [groups, savedRows]);
  const [draftGroupRows, setDraftGroupRows] = useState({});

  // Reset the editable rows whenever saved data / program changes.
  useEffect(() => {
    setDraftGroupRows(groupRows);
  }, [groupRows]);

  // Groups filtered by the search text.
  const visibleGroups = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return groups;
    return groups.filter((group) =>
      [group.teacherName, group.courseTitle, group.courseCode]
        .some((value) => String(value || "").toLowerCase().includes(term))
    );
  }, [groups, search]);

  // Loads offered courses and the saved allocation for the selected program.
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      if (!selectedProgramId) {
        setOfferedCourses([]);
        setRows({});
        setSavedRows({});
        setOtherProgramAllocations({});
        setConfigured(false);
        return;
      }
      const [coursesRaw, apiConfig] = await Promise.all([
        getOfferedCourses(),
        getHodUploadAllocation().catch(() => ({ configured: false, allocations: {} })),
      ]);
      const allCourses = (Array.isArray(coursesRaw) ? coursesRaw : []).map(normalizeOfferedCourse);
      const courses = sortOfferedCourses(
        allCourses.filter((c) => Number(c.programId) === Number(selectedProgramId))
      );
      const programIds = new Set(courses.map((c) => String(c.offeredCourseId)));
      const config = apiConfig?.allocations
        ? apiConfig
        : { configured: false, allocations: {} };
      const other = {};
      for (const [id, row] of Object.entries(config.allocations || {})) {
        if (!programIds.has(String(id))) other[id] = normalizeAllocationRow(row);
      }
      const loadedRows = buildRowsFromConfig(courses, config);
      setOfferedCourses(courses);
      setOtherProgramAllocations(other);
      setConfigured(Boolean(config?.configured) || countVisibleTicks(courses, config.allocations) > 0);
      setRows(loadedRows);
      setSavedRows(loadedRows);
    } catch (error) {
      showAlert("Error", error.message);
    } finally {
      setLoading(false);
    }
  }, [selectedProgramId]);

  // Reloads when the program changes.
  useEffect(() => {
    setSearch("");
    loadData();
  }, [loadData]);

  // Ticks or unticks one task for a group.
  const togglePermission = (group, column) => {
    setDraftGroupRows((prev) => {
      const current = normalizeAllocationRow(prev[group.key]);
      const nextVal = !columnChecked(current, column);
      const next = { ...prev };
      const updated = { ...current };
      for (const flag of column.flags) updated[flag] = nextVal;
      next[group.key] = updated;

      // One teacher per permission per course: giving it to this teacher
      // takes it away from every other teacher of the same course.
      if (nextVal) {
        for (const other of groups) {
          if (other.key === group.key || String(other.courseId) !== String(group.courseId)) continue;
          const otherRow = { ...normalizeAllocationRow(next[other.key]) };
          for (const flag of column.flags) otherRow[flag] = false;
          next[other.key] = otherRow;
        }
      }
      return next;
    });
  };

  // True when this task is ticked in the saved allocation.
  const isSavedChecked = (group, column) => {
    if (!configured) return false;
    return columnChecked(savedGroupRows[group.key], column);
  };

  // Saves the ticks (if nothing is ticked, auto-allocates section A of each subject) and reloads.
  const handleSave = async () => {
    try {
      setSaving(true);
      const hasManual = groups.some((group) => rowHasAnyPermission(draftGroupRows[group.key]));
      let programAllocations;
      if (hasManual) {
        programAllocations = {};
        for (const group of groups) {
          const draft = normalizeAllocationRow(draftGroupRows[group.key]);
          const changed = !rowsEqual(draft, savedGroupRows[group.key]);
          // Permission is for ONE section only: the section that already holds it,
          // otherwise the teacher's A section, otherwise their first section.
          const primary = changed ? pickPermissionSection(group.members, savedRows) : null;
          for (const course of group.members) {
            const id = String(course.offeredCourseId);
            if (!id || id === "undefined") continue;
            // Untouched rows keep exactly what was saved (e.g. the first-time Section A allocation).
            programAllocations[id] = !changed
              ? normalizeAllocationRow(savedRows[id])
              : course === primary
                ? { ...draft }
                : normalizeAllocationRow(null);
          }
        }
      } else {
        programAllocations = buildSectionAAllocations(offeredCourses);
      }
      // Keep other programs' allocations so save does not wipe them.
      const allocations = { ...otherProgramAllocations, ...programAllocations };
      const allocatedCount = countVisibleTicks(offeredCourses, programAllocations);
      const nextRows = buildRowsFromConfig(offeredCourses, {
        configured: allocatedCount > 0,
        allocations: programAllocations,
      });
      setConfigured(allocatedCount > 0);
      setRows(nextRows);
      setSavedRows(nextRows);

      await saveHodUploadAllocation({
        configured:
          allocatedCount > 0 ||
          Object.values(otherProgramAllocations).some(rowHasAnyPermission),
        allocations,
      }, user?.userId ?? user?.UserId);

      showAlert(
        "Saved",
        hasManual
          ? `Allocation saved for this program (${allocatedCount} section${allocatedCount === 1 ? "" : "s"} with permissions).`
          : `The first A section of each course was allocated (${allocatedCount} section${allocatedCount === 1 ? "" : "s"}).`
      );
    } catch (error) {
      showAlert("Error", error.message);
    } finally {
      setSaving(false);
    }
  };

  // Removes the whole allocation after confirmation.
  const handleRemoveAll = async () => {
    if (
      !(await showConfirm(
        "Remove allocation",
        selectedProgram
          ? `Remove allocation from all courses in ${selectedProgram.programCode || selectedProgram.programName}? Other programs stay unchanged.`
          : "Remove allocation from every course in this program?"
      ))
    ) {
      return;
    }

    try {
      setRemoving(true);
      const allocations = { ...otherProgramAllocations };
      const hasOther = Object.values(allocations).some(rowHasAnyPermission);
      await saveHodUploadAllocation(
        { configured: hasOther, allocations },
        user?.userId ?? user?.UserId
      );
      const nextRows = buildRowsFromConfig(offeredCourses, {
        configured: false,
        allocations: {},
      });
      setConfigured(false);
      setRows(nextRows);
      setSavedRows(nextRows);
      showAlert("Removed", "Allocation removed for this program.");
    } catch (error) {
      showAlert("Error", error.message);
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div className="min-h-full bg-page">
      <HodMintHeader
        title="Allocation"
        subtitle={
          selectedProgram
            ? `Assign upload responsibilities for ${selectedProgram.programCode || selectedProgram.programName}.`
            : "Select a program from the top bar to assign upload responsibilities."
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRemoveAll}
              disabled={saving || removing || loading || offeredCourses.length === 0}
              className="rounded-2xl border border-red-200 bg-white px-5 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
            >
              {removing ? "Removing…" : "Remove Allocation"}
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={saving || removing || loading}
              className="app-btn-primary rounded-2xl px-5 py-2.5 text-sm disabled:opacity-60"
            >
              {saving ? "Saving…" : "Save Allocation"}
            </button>
          </div>
        }
      />
      {configured ? (
        <p className="bg-white px-4 pb-3 text-xs font-semibold text-blue-700 sm:px-6 lg:px-8">
          Saved allocations show blue ticks. Allocation is active for teachers.
        </p>
      ) : (
        <p className="bg-white px-4 pb-3 text-xs text-amber-700 sm:px-6 lg:px-8">
          Nothing allocated yet. Click Save to auto-assign the first A section of each course, or tick rows yourself.
        </p>
      )}

      <div className="w-full px-4 pb-10 pt-4 sm:px-6 lg:px-8">
        {loading ? (
          <div className="flex justify-center py-20">
            <div
              className="h-12 w-12 animate-spin rounded-full border-4 border-gray-200 border-t-transparent"
              style={{ borderTopColor: theme.colors.primary }}
            />
          </div>
        ) : offeredCourses.length === 0 ? (
          <p className="py-16 text-center text-sm text-gray-500">
            No offered courses found. Add courses in a session first.
          </p>
        ) : (
          <>
          <div className="mb-3">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search teacher or course…"
              className="min-h-[40px] w-full max-w-md rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 dark:border-[#1b2c2e] dark:bg-[#122427] dark:text-white"
              aria-label="Search teacher or course"
            />
          </div>
          <div className="overflow-x-auto rounded-2xl border border-gray-100 bg-white shadow-card">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs font-semibold uppercase tracking-wide text-gray-600">
                <tr>
                  <th className="px-3 py-3">Course</th>
                  <th className="px-3 py-3">Teacher</th>
                  {ALLOCATION_COLUMNS.map((column) => (
                    <th key={column.key} className="px-3 py-3 text-center">
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {visibleGroups.length === 0 ? (
                  <tr>
                    <td colSpan={2 + ALLOCATION_COLUMNS.length} className="px-3 py-10 text-center text-sm text-gray-500">
                      No teacher or course matches “{search}”.
                    </td>
                  </tr>
                ) : null}
                {visibleGroups.map((group) => {
                  const row = normalizeAllocationRow(draftGroupRows[group.key]);

                  return (
                    <tr key={group.key} className="hover:bg-brand-muted/40/80">
                      <td className="px-3 py-3 align-middle">
                        <p className="font-semibold text-gray-900">{group.courseTitle}</p>
                        {group.courseCode ? (
                          <p className="text-xs text-gray-500">{group.courseCode}</p>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 align-middle text-gray-700">{group.teacherName || "—"}</td>
                      {ALLOCATION_COLUMNS.map((column) => {
                        const checked = columnChecked(row, column);
                        const saved = isSavedChecked(group, column);
                        return (
                          <td key={column.key} className="px-3 py-3 text-center align-middle">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => togglePermission(group, column)}
                              className={`h-4 w-4 cursor-pointer rounded border-gray-300 focus:ring-blue-500 ${
                                saved && checked
                                  ? "accent-blue-600 ring-2 ring-blue-300"
                                  : "accent-brand"
                              }`}
                              aria-label={`${column.label} for ${group.teacherName}`}
                            />
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>
    </div>
  );
}
