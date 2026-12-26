/**
 * HOD "Quality Settings" of one program (all optional, defaults keep the old behaviour):
 *  - Module 2: short-attendance % (default 75).
 *  - Module 5: PLO pass target per PLO (default 50).
 *  - Module 9: course folder deadline per session (none = nothing is counted late).
 * Route: /hod/program/:programId/quality
 */
import React, { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import HodMintHeader from "../../components/HodMintHeader.jsx";
import {
  getAttendanceRule,
  getFolderDeadlines,
  getPloTargets,
  saveAttendanceRule,
  saveFolderDeadline,
  savePloTarget,
} from "../../api/qualityApi";
import { useHodProgram } from "../../context/HodProgramContext.jsx";
import { showAlert } from "../../utils/dialogs";

function Box({ title, hint, children }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
      <h2 className="text-base font-semibold text-gray-900">{title}</h2>
      {hint ? <p className="mt-0.5 text-xs text-gray-500">{hint}</p> : null}
      <div className="mt-3">{children}</div>
    </div>
  );
}

const btn = "rounded-xl bg-emerald-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40";
const btnLight = "rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-700";

function AttendanceRuleBox({ programId }) {
  const [value, setValue] = useState("");
  const [saved, setSaved] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const r = await getAttendanceRule(programId);
      setSaved(r);
      setValue(String(Number(r.shortAttendancePercent)));
    } catch {
      setSaved(null);
    }
  }, [programId]);
  useEffect(() => {
    load();
  }, [load]);

  const save = async (reset) => {
    try {
      setBusy(true);
      const res = await saveAttendanceRule(programId, reset ? null : Number(value));
      showAlert("Attendance rule", res.message);
      await load();
    } catch (err) {
      showAlert("Error", err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box
      title="Short attendance"
      hint="A student below this % is shown as short on the teacher's attendance page and on the student's course page."
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-gray-700">Below</span>
        <input
          type="number"
          min={0}
          max={100}
          step="0.5"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="w-24 rounded-xl border border-gray-200 px-3 py-2 text-sm"
        />
        <span className="text-sm text-gray-700">% is short attendance</span>
        <button type="button" className={btn} disabled={busy || value === "" || Number(value) === Number(saved?.shortAttendancePercent)} onClick={() => save(false)}>
          Save
        </button>
        {saved && !saved.isDefault ? (
          <button type="button" className={btnLight} disabled={busy} onClick={() => save(true)}>
            Reset to 75%
          </button>
        ) : null}
      </div>
      {saved?.isDefault ? <p className="mt-2 text-xs text-gray-500">Using the default (75%).</p> : null}
    </Box>
  );
}

function PloTargetsBox({ programId }) {
  const [rows, setRows] = useState(null);
  const [edits, setEdits] = useState({});
  const [busy, setBusy] = useState(null);

  const load = useCallback(async () => {
    try {
      setRows((await getPloTargets(programId)) || []);
      setEdits({});
    } catch {
      setRows([]);
    }
  }, [programId]);
  useEffect(() => {
    load();
  }, [load]);

  const save = async (plo, value) => {
    try {
      setBusy(plo.ploId);
      const res = await savePloTarget(plo.ploId, value === null ? null : Number(value));
      showAlert("PLO target", res.message);
      await load();
    } catch (err) {
      showAlert("Error", err.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Box
      title="PLO pass target"
      hint="A student passes a PLO when their PLO % is at least this target. Default is 50% for every PLO."
    >
      {rows == null ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-gray-500">This program has no PLOs yet.</p>
      ) : (
        <div className="divide-y divide-gray-100">
          {rows.map((p) => {
            const current = edits[p.ploId] ?? String(Number(p.passTargetPercent));
            return (
              <div key={p.ploId} className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-gray-900">
                    {p.ploCode}{" "}
                    {p.isDefault ? <span className="text-xs font-normal text-gray-400">(default)</span> : null}
                  </p>
                  <p className="truncate text-xs text-gray-500" title={p.ploDescription}>{p.ploDescription}</p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={current}
                    onChange={(e) => setEdits({ ...edits, [p.ploId]: e.target.value })}
                    className="w-20 rounded-xl border border-gray-200 px-2 py-1.5 text-sm"
                  />
                  <span className="text-sm text-gray-600">%</span>
                  <button
                    type="button"
                    className={btn}
                    disabled={busy === p.ploId || current === "" || Number(current) === Number(p.passTargetPercent)}
                    onClick={() => save(p, current)}
                  >
                    Save
                  </button>
                  {!p.isDefault ? (
                    <button type="button" className={btnLight} disabled={busy === p.ploId} onClick={() => save(p, null)}>
                      50%
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Box>
  );
}

/** Folder submission deadline per session (HOD). Also shown on the HOD "Submitted Folders" page. */
export function FolderDeadlinesBox({ programId }) {
  const [rows, setRows] = useState(null);
  const [edits, setEdits] = useState({});
  const [busy, setBusy] = useState(null);

  const load = useCallback(async () => {
    try {
      setRows((await getFolderDeadlines(programId)) || []);
      setEdits({});
    } catch {
      setRows([]);
    }
  }, [programId]);
  useEffect(() => {
    load();
  }, [load]);

  const save = async (s, value) => {
    try {
      setBusy(s.sessionId);
      const res = await saveFolderDeadline(s.sessionId, value);
      showAlert("Folder deadline", res.message);
      await load();
    } catch (err) {
      showAlert("Error", err.message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Box
      title="Folder submission deadline"
      hint="Optional. Teachers see this date on their course folder page. A folder first submitted after it (or still not submitted when it has passed) is counted as late."
    >
      {rows == null ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-gray-500">This program has no sessions yet.</p>
      ) : (
        <div className="divide-y divide-gray-100">
          {rows.map((s) => {
            const current = edits[s.sessionId] ?? s.folderDeadline ?? "";
            return (
              <div key={s.sessionId} className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center">
                <p className="min-w-0 flex-1 text-sm font-semibold text-gray-900">
                  {s.sessionTitle}
                  {s.academicYear ? <span className="font-normal text-gray-500"> · {s.academicYear}</span> : null}
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    value={current}
                    onChange={(e) => setEdits({ ...edits, [s.sessionId]: e.target.value })}
                    className="rounded-xl border border-gray-200 px-2 py-1.5 text-sm"
                  />
                  <button
                    type="button"
                    className={btn}
                    disabled={busy === s.sessionId || !current || current === s.folderDeadline}
                    onClick={() => save(s, current)}
                  >
                    Save
                  </button>
                  {s.folderDeadline ? (
                    <button type="button" className={btnLight} disabled={busy === s.sessionId} onClick={() => save(s, null)}>
                      Remove
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Box>
  );
}

export default function HodQualitySettingsScreen() {
  const { programId: pid } = useParams();
  const programId = Number(pid);
  const { programs } = useHodProgram();
  const program = (programs || []).find((p) => p.programId === programId);

  return (
    <div className="min-h-full bg-page pb-12">
      <HodMintHeader
        back
        title="Quality Settings"
        subtitle={`${program ? `${program.programCode} · ` : ""}All optional. If you change nothing, the system works as before.`}
      />
      <div className="grid w-full gap-4 px-4 pt-4 sm:px-6 lg:px-8 xl:grid-cols-2">
        <div className="space-y-4">
          <AttendanceRuleBox programId={programId} />
          <FolderDeadlinesBox programId={programId} />
        </div>
        <PloTargetsBox programId={programId} />
      </div>
    </div>
  );
}
