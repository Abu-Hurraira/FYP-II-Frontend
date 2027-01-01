/**
 * Teacher page comparing weekly topic coverage of this section with other sections of the same course
 * (matrix, common topics, gaps).
 * The HOD opens the same page for any course of the program: /hod/offered-course/:offeredCourseId/compare
 */
import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useParams } from "react-router-dom";
import { getTeacherSynchronization } from "../../api/teacherApi";
import PageBackButton from "../../components/PageBackButton.jsx";
import { showAlert } from "../../utils/dialogs";
import theme from "../../styles/theme";
// Sync Insights (optional view behind the button).
import SyncInsightsToggle from "../../components/SyncInsightsToggle.jsx";
import SyncInsightsPanel from "../../components/SyncInsightsPanel.jsx";
import MatrixTools from "../../components/MatrixTools.jsx";

/** Done / total sections and percent for one topic row. */
function rowCoverage(row) {
  const statuses = row.statuses ?? [];
  const done = statuses.filter((s) => s.isCompleted).length;
  const total = statuses.length;
  return { done, total };
}


/** One table cell showing a done or not-done mark. */
function StatusCell({ status }) {
  return (
    <td className="px-2 text-center">
      {status.isCompleted ? (
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-emerald-500 text-white">
          ✓
        </span>
      ) : (
        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-red-500 text-white">
          ×
        </span>
      )}
    </td>
  );
}

/** Column header: teacher name + section (always visible). */
function TeacherColumnHeader({ teacher }) {
  const name = (teacher.teacherName || "?").trim();
  const section = (teacher.sectionName || "").trim();
  return (
    <th
      className="w-28 min-w-[5.5rem] max-w-[8rem] px-1 py-2 text-center align-bottom"
      title={section ? `${name} — ${section}` : name}
    >
      <span className="block text-[11px] font-extrabold leading-tight text-gray-800 dark:text-gray-200">{name}</span>
      {section ? (
        <span className="mt-1 block text-[10px] font-semibold leading-snug text-gray-500 dark:text-gray-400">{section}</span>
      ) : null}
    </th>
  );
}

/** The synchronization page. */
export default function TeacherSynchronizationScreen() {
  const { offeredCourseId: oc } = useParams();
  const offeredCourseId = Number(oc);
  const isHod = useLocation().pathname.startsWith("/hod"); // only changes "Your section" wording
  const [activeTab, setActiveTab] = useState("matrix");
  const [insights, setInsights] = useState(false); // OFF = the normal page
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Loads the synchronization data.
  const loadData = async () => {
    try {
      const result = await getTeacherSynchronization(offeredCourseId);
      setData(result);
    } catch (error) {
      showAlert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  // Loads data when the section changes.
  useEffect(() => {
    loadData();
  }, [offeredCourseId]);

  const currentOc = data?.currentOfferedCourseId ?? offeredCourseId;

  return (
    <div className="relative min-h-full bg-page pb-24">
      <div className="border-b border-gray-200 bg-white px-4 py-3.5 sm:px-6 lg:px-8 dark:border-[#1b2c2e] dark:bg-[#071113]">
        <div className="flex flex-wrap items-start gap-3">
          <PageBackButton className="mt-0.5 shrink-0" />
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-semibold text-gray-900 dark:text-white">Compare</h1>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
              {data?.courseTitle ? `${data.courseTitle} · ` : ""}
              {data?.currentTeacherName || "Teacher"}
              {data?.currentSectionName ? ` (${data.currentSectionName})` : ""}
              {data?.teachers?.length > 1
                ? ` · ${data.teachers.length} sections`
                : ""}
            </p>
          </div>
          <SyncInsightsToggle on={insights} onChange={setInsights} />
        </div>
      </div>

      {insights ? (
        <SyncInsightsPanel offeredCourseId={offeredCourseId} />
      ) : (
      <>
      <div className="flex gap-2.5 px-4 pt-3 sm:px-6 lg:px-8">
        <TabButton title="All Matrix" active={activeTab === "matrix"} onPress={() => setActiveTab("matrix")} />
        <TabButton title="Common" active={activeTab === "common"} onPress={() => setActiveTab("common")} />
        <TabButton title="Gaps" active={activeTab === "gaps"} onPress={() => setActiveTab("gaps")} />
      </div>

      {loading ? (
        <div className="flex justify-center py-20">
          <div
            className="h-12 w-12 animate-spin rounded-full border-4 border-gray-200 border-t-transparent"
            style={{ borderTopColor: theme.colors.primary }}
          />
        </div>
      ) : (
        <>
          {activeTab === "matrix" && <MatrixTab data={data} />}
          {activeTab === "common" && <CommonTab data={data} isHod={isHod} />}
          {activeTab === "gaps" && <GapsTab data={data} currentOfferedCourseId={currentOc} isHod={isHod} />}
        </>
      )}
      </>
      )}
    </div>
  );
}

/** A tab button. */
function TabButton({ title, active, onPress }) {
  return (
    <button
      type="button"
      onClick={onPress}
      className={`flex-1 rounded-xl py-2.5 text-sm font-extrabold transition-all ${
        active
          ? "bg-emerald-600 text-white shadow-sm"
          : "border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-[#1b2c2e] dark:bg-[#0c181a] dark:text-gray-200 dark:hover:bg-[#122225]"
      }`}
    >
      {title}
    </button>
  );
}

/** Tab "Matrix": every topic x every section with done marks. */
function MatrixTab({ data }) {
  const matrix = data?.matrix ?? [];
  const teachers = data?.teachers ?? [];

  if (!data || matrix.length === 0) {
    return <EmptyMessage text="No weekly topics found for comparison." />;
  }

  return (
    <div className="w-full max-w-full overflow-x-auto px-4 py-4 sm:px-6 lg:px-8">
      <table className="min-w-max w-full border-collapse">
        <MatrixTools id="sync-matrix" />
        <thead>
          <tr className="border-b border-gray-100 dark:border-[#1b2c2e]">
            <th className="sticky left-0 z-10 w-44 min-w-[11rem] max-w-[16rem] bg-gray-50 px-3 py-2 text-left text-xs font-black uppercase text-gray-500 shadow-[2px_0_4px_rgba(0,0,0,0.05)] dark:bg-[#071113] dark:text-gray-400 sm:w-56 sm:px-4">
              Topic Name
            </th>
            {teachers.map((teacher) => (
              <TeacherColumnHeader key={teacher.offeredCourseId} teacher={teacher} />
            ))}
            {/* MATRIX sync-matrix: new heading goes above this line */}
          </tr>
        </thead>
        <tbody className="space-y-1">
          {matrix.map((row) => (
            <tr key={row.topicId} className="bg-white shadow-sm dark:bg-[#0c181a] dark:border-b dark:border-[#1b2c2e]">
              <td className="sticky left-0 z-10 w-44 min-w-[11rem] max-w-[16rem] bg-white px-3 py-3 text-sm font-bold text-gray-900 shadow-[2px_0_4px_rgba(0,0,0,0.05)] dark:bg-[#0c181a] dark:text-gray-100 sm:w-56 sm:px-4 sm:py-4">
                {row.topicName}
              </td>
              {(row.statuses ?? []).map((status) => (
                <StatusCell key={status.offeredCourseId} status={status} />
              ))}
              {/* MATRIX sync-matrix: new cell goes above this line */}
            </tr>
          ))}
          {/* MATRIX sync-matrix: new row goes above this line */}
        </tbody>
      </table>
    </div>
  );
}

/** Tab "Common": topic coverage of this teacher's sections compared with all sections. */
function CommonTab({ data, isHod = false }) {
  const matrix = data?.matrix ?? [];
  const teachers = data?.teachers ?? [];
  const [scope, setScope] = useState("all"); // "all" = topics done by every teacher; "my" = only this teacher's sections

  // Identify current teacher's sections vs all sections
  const mySections = useMemo(() => {
    const curTeacherName = (data?.currentTeacherName || "").trim().toLowerCase();
    const curTeacherId = teachers.find((t) => t.offeredCourseId === data?.currentOfferedCourseId)?.teacherUserId;
    return teachers.filter((t) => {
      if (curTeacherId && t.teacherUserId === curTeacherId) return true;
      if (curTeacherName && (t.teacherName || "").trim().toLowerCase() === curTeacherName) return true;
      return false;
    });
  }, [teachers, data?.currentTeacherName, data?.currentOfferedCourseId]);

  const activeTeachers = scope === "my" && mySections.length > 1 ? mySections : teachers;

  // Only show topics where EVERY active section completed it (100% green, no red/uncommon)
  const commonRows = useMemo(() => {
    if (activeTeachers.length === 0) return [];
    return matrix.filter((row) => {
      const statuses = row.statuses ?? [];
      return activeTeachers.every((teacher) => {
        const s = statuses.find((x) => x.offeredCourseId === teacher.offeredCourseId);
        return s && s.isCompleted;
      });
    });
  }, [matrix, activeTeachers]);

  if (!data || matrix.length === 0) {
    return <EmptyMessage text="No weekly topics found for comparison." />;
  }

  return (
    <div className="w-full max-w-full overflow-x-auto px-4 py-4 sm:px-6 lg:px-8">
      {mySections.length > 1 && mySections.length < teachers.length && (
        <div className="mb-4 flex items-center gap-2">
          <span className="text-xs font-bold text-gray-500 dark:text-gray-400">Scope:</span>
          <button
            type="button"
            onClick={() => setScope("my")}
            className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition-all ${
              scope === "my"
                ? "bg-emerald-600 text-white shadow-sm"
                : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-[#1b2c2e] dark:bg-[#0c181a] dark:text-gray-300"
            }`}
          >
            {isHod ? "This Teacher's Sections" : "My Sections"} ({mySections.length})
          </button>
          <button
            type="button"
            onClick={() => setScope("all")}
            className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition-all ${
              scope === "all"
                ? "bg-emerald-600 text-white shadow-sm"
                : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-[#1b2c2e] dark:bg-[#0c181a] dark:text-gray-300"
            }`}
          >
            All Sections ({teachers.length})
          </button>
        </div>
      )}

      {commonRows.length === 0 ? (
        <EmptyMessage
          text={
            scope === "my"
              ? `No topics completed by all ${isHod ? "this teacher's" : "your"} sections yet.`
              : "No topics completed by all sections yet."
          }
        />
      ) : (
        <table className="min-w-max w-full border-collapse">
          <MatrixTools id="sync-common" />
          <thead>
            <tr className="border-b border-gray-100 dark:border-[#1b2c2e]">
              <th className="sticky left-0 z-10 w-44 min-w-[11rem] max-w-[16rem] bg-gray-50 px-3 py-2 text-left text-xs font-black uppercase text-gray-500 shadow-[2px_0_4px_rgba(0,0,0,0.05)] dark:bg-[#071113] dark:text-gray-400 sm:w-56 sm:px-4">
                Topic Name
              </th>
              {activeTeachers.map((teacher) => (
                <TeacherColumnHeader key={teacher.offeredCourseId} teacher={teacher} />
              ))}
              {/* MATRIX sync-common: new heading goes above this line */}
            </tr>
          </thead>
          <tbody className="space-y-1">
            {commonRows.map((row) => (
              <tr key={row.topicId} className="bg-white shadow-sm dark:bg-[#0c181a] dark:border-b dark:border-[#1b2c2e]">
                <td className="sticky left-0 z-10 w-44 min-w-[11rem] max-w-[16rem] bg-white px-3 py-3 text-sm font-bold text-gray-900 shadow-[2px_0_4px_rgba(0,0,0,0.05)] dark:bg-[#0c181a] dark:text-gray-100 sm:w-56 sm:px-4 sm:py-4">
                  {row.topicName}
                </td>
                {activeTeachers.map((teacher) => {
                  const status = (row.statuses ?? []).find((s) => s.offeredCourseId === teacher.offeredCourseId);
                  return <StatusCell key={teacher.offeredCourseId} status={status || { isCompleted: true }} />;
                })}
                {/* MATRIX sync-common: new cell goes above this line */}
              </tr>
            ))}
            {/* MATRIX sync-common: new row goes above this line */}
          </tbody>
        </table>
      )}
    </div>
  );
}

/** Tab "Gaps": topics this section has not done but another section has. */
function GapsTab({ data, currentOfferedCourseId, isHod = false }) {
  const matrix = data?.matrix ?? [];
  const teachers = data?.teachers ?? [];
  const [filter, setFilter] = useState("my");

  // Rows where current section is incomplete (red) but at least one other section completed it (green)
  const myGaps = useMemo(() => {
    return matrix.filter((row) => {
      const statuses = row.statuses ?? [];
      const currentStatus = statuses.find((s) => s.offeredCourseId === currentOfferedCourseId);
      if (!currentStatus || currentStatus.isCompleted) return false;
      return statuses.some((s) => s.offeredCourseId !== currentOfferedCourseId && s.isCompleted);
    });
  }, [matrix, currentOfferedCourseId]);

  // Rows where there is any disparity across sections
  const allGaps = useMemo(() => {
    return matrix.filter((row) => {
      const cov = rowCoverage(row);
      return cov.total > 1 && cov.done > 0 && cov.done < cov.total;
    });
  }, [matrix]);

  const displayRows = filter === "my" ? myGaps : allGaps;

  if (!data || matrix.length === 0) {
    return <EmptyMessage text="No weekly topics found for comparison." />;
  }

  return (
    <div className="w-full max-w-full overflow-x-auto px-4 py-4 sm:px-6 lg:px-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilter("my")}
            className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition-all ${
              filter === "my"
                ? "bg-red-600 text-white shadow-sm"
                : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-[#1b2c2e] dark:bg-[#0c181a] dark:text-gray-300"
            }`}
          >
            Missing in {isHod ? "This" : "Your"} Section ({myGaps.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`rounded-lg px-3 py-1.5 text-xs font-extrabold transition-all ${
              filter === "all"
                ? "bg-red-600 text-white shadow-sm"
                : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-[#1b2c2e] dark:bg-[#0c181a] dark:text-gray-300"
            }`}
          >
            All Section Gaps ({allGaps.length})
          </button>
        </div>
      </div>

      {displayRows.length === 0 ? (
        <EmptyMessage
          text={
            filter === "my"
              ? `No gaps for ${isHod ? "this" : "your"} section: ${isHod ? "this" : "your"} section is not behind on any topic that other sections have completed.`
              : "No gaps across sections: all topics are either completed by all sections or incomplete by all."
          }
        />
      ) : (
        <table className="min-w-max w-full border-collapse">
          <MatrixTools id="sync-gaps" />
          <thead>
            <tr className="border-b border-gray-100 dark:border-[#1b2c2e]">
              <th className="sticky left-0 z-10 w-44 min-w-[11rem] max-w-[16rem] bg-gray-50 px-3 py-2 text-left text-xs font-black uppercase text-gray-500 shadow-[2px_0_4px_rgba(0,0,0,0.05)] dark:bg-[#071113] dark:text-gray-400 sm:w-56 sm:px-4">
                Topic Name
              </th>
              {teachers.map((teacher) => (
                <TeacherColumnHeader key={teacher.offeredCourseId} teacher={teacher} />
              ))}
              {/* MATRIX sync-gaps: new heading goes above this line */}
            </tr>
          </thead>
          <tbody className="space-y-1">
            {displayRows.map((row) => (
              <tr key={row.topicId} className="bg-white shadow-sm dark:bg-[#0c181a] dark:border-b dark:border-[#1b2c2e]">
                <td className="sticky left-0 z-10 w-44 min-w-[11rem] max-w-[16rem] bg-white px-3 py-3 text-sm font-bold text-gray-900 shadow-[2px_0_4px_rgba(0,0,0,0.05)] dark:bg-[#0c181a] dark:text-gray-100 sm:w-56 sm:px-4 sm:py-4">
                  {row.topicName}
                </td>
                {(row.statuses ?? []).map((status) => (
                  <StatusCell key={status.offeredCourseId} status={status} />
                ))}
                {/* MATRIX sync-gaps: new cell goes above this line */}
              </tr>
            ))}
            {/* MATRIX sync-gaps: new row goes above this line */}
          </tbody>
        </table>
      )}
    </div>
  );
}

/** Empty-state message. */
function EmptyMessage({ text }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 sm:px-6">
      <p className="max-w-md text-center text-base font-bold text-gray-500 dark:text-gray-400">{text}</p>
    </div>
  );
}
