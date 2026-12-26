/** HOD menu for one program: cards for courses, sessions, PEOs, PLOs and mappings with their counts. */
import React, { useEffect, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import HodMintHeader from "../../components/HodMintHeader.jsx";
import { useHodProgram } from "../../context/HodProgramContext.jsx";
import { getProgramCoursesForMapping } from "../../api/ploCourseMappingApi";
import { getSessionsByProgram } from "../../api/sessionsApi";
import { getPLOsByProgram } from "../../api/plosApi";
import { getPEOsByProgram } from "../../api/peosApi";

/** Book icon. */
function IconBook() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.5c-1.6-1-3.5-1.5-6-1.5v13c2.5 0 4.4.5 6 1.5 1.6-1 3.5-1.5 6-1.5v-13c-2.5 0-4.4.5-6 1.5z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.5v13" />
    </svg>
  );
}

/** Calendar icon. */
function IconCalendar() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  );
}

/** Target icon. */
function IconTarget() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="12" cy="12" r="1" fill="currentColor" />
    </svg>
  );
}

/** People icon. */
function IconPeople() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a4 4 0 00-4-4h-1M9 20H2v-2a4 4 0 014-4h3m0-4a4 4 0 11-8 0 4 4 0 018 0zm8 2a3 3 0 10-6 0 3 3 0 006 0z" />
    </svg>
  );
}

/** Link icon. */
function IconLink() {
  return (
    <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 010 5.656l-3 3a4 4 0 01-5.656-5.656l1.5-1.5M10.172 13.828a4 4 0 010-5.656l3-3a4 4 0 115.656 5.656l-1.5 1.5" />
    </svg>
  );
}

const MENU = [
  {
    key: "courses",
    title: "Course Catalog",
    subtitle: "View and manage all courses for this program.",
    icon: IconBook,
    tinted: true,
    path: "courses",
  },
  {
    key: "sessions",
    title: "Sessions",
    subtitle: "Manage academic sessions and their details.",
    icon: IconCalendar,
    path: "sessions",
  },
  {
    key: "plos",
    title: "PLOs",
    subtitle: "View and manage program learning outcomes.",
    icon: IconTarget,
    path: "plos",
  },
  {
    key: "peos",
    title: "PEOs",
    subtitle: "View and manage program educational objectives.",
    icon: IconPeople,
    path: "peos",
  },
  {
    key: "mapping",
    title: "Mapping",
    subtitle: "Manage CLO-PLO and PEO mappings.",
    icon: IconLink,
    path: "mapping",
  },
  {
    key: "quality",
    title: "Quality Settings",
    subtitle: "Optional: short attendance %, PLO pass targets and folder deadlines.",
    icon: IconTarget,
    path: "quality",
  },
];

/** The program menu page. */
export default function HodProgramMenuScreen() {
  const { programId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { programs } = useHodProgram();

  const program =
    location.state?.program ||
    programs.find((p) => String(p.programId) === String(programId));
  const programName = program?.programName || program?.ProgramName || "";
  const storedId = program?.programId ?? program?.ProgramId;

  const [counts, setCounts] = useState({
    courses: null,
    sessions: null,
    plos: null,
    peos: null,
  });
  const [loadingCounts, setLoadingCounts] = useState(true);

  // Loads the program's courses, sessions, PLOs and PEOs to show their counts.
  useEffect(() => {
    let isMounted = true;
    if (!programId) return;

    setLoadingCounts(true);
    Promise.allSettled([
      getProgramCoursesForMapping(programId),
      getSessionsByProgram(programId),
      getPLOsByProgram(programId),
      getPEOsByProgram(programId),
    ]).then(([coursesRes, sessionsRes, plosRes, peosRes]) => {
      if (!isMounted) return;
      setCounts({
        courses:
          coursesRes.status === "fulfilled" && Array.isArray(coursesRes.value)
            ? coursesRes.value.length
            : null,
        sessions:
          sessionsRes.status === "fulfilled" && Array.isArray(sessionsRes.value)
            ? sessionsRes.value.length
            : null,
        plos:
          plosRes.status === "fulfilled" && Array.isArray(plosRes.value)
            ? plosRes.value.length
            : null,
        peos:
          peosRes.status === "fulfilled" && Array.isArray(peosRes.value)
            ? peosRes.value.length
            : null,
      });
      setLoadingCounts(false);
    });

    return () => {
      isMounted = false;
    };
  }, [programId]);

  if (!program && String(storedId) !== String(programId)) {
    return (
      <div className="min-h-full bg-page px-4 py-8 sm:px-6 lg:px-8">
        <p className="text-sm text-gray-500">Program data missing. Open from Programs.</p>
        <button
          type="button"
          className="mt-4 font-bold text-brand"
          onClick={() => navigate("/hod/programs")}
        >
          Back to Programs
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-full bg-page">
      <HodMintHeader
        title={programName || "Program Menu"}
        subtitle="Manage program structure, learning outcomes, and course mappings."
        back
      />

      <div className="w-full space-y-3 px-4 pb-8 pt-4 sm:px-6 lg:px-8">
        {MENU.map((item) => {
          const Icon = item.icon;
          const count = counts[item.key];
          return (
            <button
              key={item.key}
              type="button"
              onClick={() =>
                navigate(`/hod/program/${programId}/${item.path}`, { state: { program } })
              }
              className={`group flex w-full items-center gap-3.5 rounded-2xl border px-4 py-4 text-left transition ${
                item.tinted
                  ? "border-emerald-200/80 bg-emerald-50/70 hover:bg-emerald-50 dark:border-emerald-800/50 dark:bg-emerald-950/20 dark:hover:bg-emerald-950/40"
                  : "border-gray-200/70 bg-white hover:border-emerald-200 hover:bg-emerald-50/30 dark:border-[#1b2c2e] dark:bg-[#0c181a] dark:hover:border-emerald-800/50 dark:hover:bg-[#0f2326]"
              }`}
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
                <Icon />
              </div>
              <span className="min-w-0 flex-1">
                <span className="block text-base font-bold text-gray-900 dark:text-white">
                  {item.title}
                </span>
                <span className="mt-0.5 block text-sm text-gray-500 dark:text-gray-400">
                  {item.subtitle}
                </span>
              </span>

              {count != null ? (
                <span className="mr-2 inline-flex items-center rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-black text-emerald-800 shadow-xs dark:border-emerald-700/60 dark:bg-emerald-950/60 dark:text-emerald-300">
                  {count}
                </span>
              ) : loadingCounts && item.key !== "mapping" ? (
                <span className="mr-2 inline-block h-6 w-9 animate-pulse rounded-full bg-gray-200/80 dark:bg-gray-800" />
              ) : null}

              <span className="text-xl text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-emerald-600 dark:text-gray-600 dark:group-hover:text-emerald-400">
                ›
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
