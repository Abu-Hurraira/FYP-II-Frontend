/**
 * Director "Program Details" (module 3): what the HOD sees for a program, read only:
 * PLOs (with pass targets), PEOs and the PEO-PLO map, sessions / sections / students, the HOD review queue,
 * teachers, graders and the attendance rule.
 */
import React, { useEffect, useState } from "react";
import { getDirectorProgramDetails } from "../../api/qualityApi";
import useDirectorPrograms from "./useDirectorPrograms";
import { Card, DirectorHeader, ProgramSelect, Spinner } from "./DirectorUi.jsx";

function Small({ label, value }) {
  return (
    <div className="rounded-xl bg-gray-50 px-3 py-2 dark:bg-[#071113]">
      <p className="text-lg font-black text-gray-900 dark:text-white">{value}</p>
      <p className="text-[11px] font-semibold text-gray-500">{label}</p>
    </div>
  );
}

export default function DirectorProgramDetailsScreen() {
  const { programs } = useDirectorPrograms();
  const [programId, setProgramId] = useState(null);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!programId && programs.length) setProgramId(programs[0].programId);
  }, [programs, programId]);

  useEffect(() => {
    if (!programId) return;
    setData(null);
    getDirectorProgramDetails(programId)
      .then((res) => {
        setData(res);
        setError("");
      })
      .catch((err) => setError(err.message));
  }, [programId]);

  const ploCode = (id) => data?.plos.find((p) => p.ploId === id)?.ploCode || id;

  return (
    <div className="min-h-full">
      <DirectorHeader
        title="Program Details"
        subtitle="Outcomes, sessions, sections and the HOD's review queue of each department (view only)."
        right={<ProgramSelect programs={programs} value={programId} onChange={setProgramId} />}
      />
      <div className="w-full space-y-4 px-4 pb-8 pt-4 sm:px-6 lg:px-8">
        {error ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p> : null}
        {!data ? (
          <Spinner />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              <Small label="HOD" value={data.hodName} />
              <Small label="Teachers" value={data.teacherCount} />
              <Small label="Graders" value={data.graderCount} />
              <Small label="PLOs" value={data.plos.length} />
              <Small label="PEOs" value={data.peos.length} />
              <Small label="Short attendance below" value={`${Number(data.shortAttendancePercent)}%`} />
            </div>

            <div className="grid gap-4 xl:grid-cols-2">
              <Card>
                <h2 className="text-base font-semibold text-gray-900 dark:text-white">PLOs and pass targets</h2>
                <div className="mt-2 divide-y divide-gray-100 dark:divide-[#1b2c2e]">
                  {data.plos.map((p) => (
                    <div key={p.ploId} className="flex items-start gap-3 py-2">
                      <span className="w-14 shrink-0 text-sm font-bold text-gray-900 dark:text-white">{p.ploCode}</span>
                      <p className="min-w-0 flex-1 text-xs text-gray-600 dark:text-gray-300">{p.ploDescription}</p>
                      <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                        pass {Number(p.passTargetPercent)}%
                      </span>
                    </div>
                  ))}
                  {data.plos.length === 0 ? <p className="py-3 text-sm text-gray-500">No PLOs yet.</p> : null}
                </div>
              </Card>

              <Card>
                <h2 className="text-base font-semibold text-gray-900 dark:text-white">PEOs and their PLOs</h2>
                <div className="mt-2 divide-y divide-gray-100 dark:divide-[#1b2c2e]">
                  {data.peos.map((p) => (
                    <div key={p.peoId} className="py-2">
                      <p className="text-sm font-bold text-gray-900 dark:text-white">{p.peoCode}</p>
                      <p className="text-xs text-gray-600 dark:text-gray-300">{p.peoDescription}</p>
                      <p className="mt-1 text-xs font-semibold text-emerald-800">
                        {p.mappedPloIds.length ? p.mappedPloIds.map(ploCode).join(", ") : "No PLO mapped"}
                      </p>
                    </div>
                  ))}
                  {data.peos.length === 0 ? <p className="py-3 text-sm text-gray-500">No PEOs yet.</p> : null}
                </div>
              </Card>

              <Card>
                <h2 className="text-base font-semibold text-gray-900 dark:text-white">Sessions, sections and students</h2>
                <div className="mt-2 space-y-3">
                  {data.sessions.map((s) => (
                    <div key={s.sessionId}>
                      <p className="text-sm font-semibold text-gray-900 dark:text-white">
                        {s.sessionTitle}
                        <span className="font-normal text-gray-500">
                          {" "}
                          · {s.sections.length} section(s) · {s.studentCount} student(s)
                          {s.folderDeadline ? ` · folder deadline ${s.folderDeadline}` : ""}
                        </span>
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {s.sections.map((x) => (
                          <span key={x.sectionId} className="rounded-lg border border-gray-200 px-2 py-0.5 text-xs text-gray-700 dark:border-[#1b2c2e] dark:text-gray-200">
                            {x.sectionName} · {x.studentCount} st · {x.courseCount} courses
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card>
                <h2 className="text-base font-semibold text-gray-900 dark:text-white">HOD review queue (CLOs, mappings, content)</h2>
                {data.reviewQueue.length === 0 ? (
                  <p className="mt-2 text-sm text-gray-500">Nothing submitted for review yet.</p>
                ) : (
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {data.reviewQueue.map((q) => (
                      <Small key={q.status} label={q.status} value={q.count} />
                    ))}
                  </div>
                )}
              </Card>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
