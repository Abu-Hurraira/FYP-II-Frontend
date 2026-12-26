/** Director home: every program with its HOD and counts, plus university totals. */
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getDirectorOverview } from "../../api/directorApi";
import { showAlert } from "../../utils/dialogs";
import { Card, DirectorHeader, Spinner } from "./DirectorUi.jsx";

/** One number box. */
function Stat({ label, value, className = "" }) {
  return (
    <Card className={`text-center ${className}`}>
      <p className="text-2xl font-black text-gray-900 dark:text-white">{value}</p>
      <p className="mt-1 text-xs font-bold uppercase tracking-wide text-gray-500">{label}</p>
    </Card>
  );
}

export default function DirectorHomeScreen() {
  const navigate = useNavigate();
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load the overview once.
  useEffect(() => {
    getDirectorOverview()
      .then((rows) => setPrograms(rows || []))
      .catch((e) => showAlert("Overview", e.message))
      .finally(() => setLoading(false));
  }, []);

  const sum = (key) => programs.reduce((t, p) => t + (Number(p[key]) || 0), 0);

  return (
    <div className="min-h-full bg-page pb-16">
      <DirectorHeader title="University Overview" subtitle="All programs, their HODs and course folders. You can view everything here, but you can't change anything." />
      <div className="w-full space-y-6 px-4 pt-4 sm:px-6 lg:px-8">
        {loading ? (
          <Spinner />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              <Stat label="Programs" value={programs.length} />
              <Stat label="Sections" value={sum("sectionCount")} />
              <Stat label="Courses" value={sum("courseCount")} />
              <Stat label="Folders waiting" value={sum("foldersSubmitted")} />
              <Stat label="Folders approved" value={sum("foldersApproved")} className="col-span-2 sm:col-span-1" />
            </div>

            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {programs.map((p) => (
                <Card key={p.programId}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-lg font-extrabold text-gray-900 dark:text-white">{p.programCode}</p>
                      <p className="truncate text-sm text-gray-500">{p.programName}</p>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">HOD: {p.hodName}</span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                    <div><p className="text-base font-black">{p.courseCount}</p>courses</div>
                    <div><p className="text-base font-black">{p.sectionCount}</p>sections</div>
                    <div><p className="text-base font-black">{p.teacherCount}</p>teachers</div>
                  </div>
                  <p className="mt-3 text-xs font-semibold text-gray-600">
                    Folders: {p.foldersSubmitted} waiting · {p.foldersApproved} approved
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" onClick={() => navigate("/director/courses", { state: { programId: p.programId } })} className="rounded-lg border border-emerald-300 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-50">
                      Courses
                    </button>
                    <button type="button" onClick={() => navigate("/director/teachers", { state: { programId: p.programId } })} className="rounded-lg border border-emerald-300 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-50">
                      Teachers
                    </button>
                    <button type="button" onClick={() => navigate("/director/folder-dashboard", { state: { programId: p.programId } })} className="rounded-lg border border-emerald-300 px-3 py-1.5 text-xs font-bold text-emerald-800 hover:bg-emerald-50">
                      Folders
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
