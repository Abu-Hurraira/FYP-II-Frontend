/**
 * Director: PLO results of any program. It reuses the HOD PLO Results page: we give that page the
 * program chosen here through the same context the HOD layout uses.
 */
import React, { useEffect, useMemo, useState } from "react";
import HodProgramContext from "../../context/HodProgramContext.jsx";
import HodPloResultsScreen from "../hod/HodPloResultsScreen.jsx";
import useDirectorPrograms from "./useDirectorPrograms";
import { ProgramSelect } from "./DirectorUi.jsx";

export default function DirectorPloResultsScreen() {
  const { programs, loading } = useDirectorPrograms();
  const [programId, setProgramId] = useState(null);

  // Pick the first program when the list arrives.
  useEffect(() => {
    if (!programId && programs.length > 0) setProgramId(programs[0].programId);
  }, [programs, programId]);

  const value = useMemo(
    () => ({
      programs,
      selectedProgramId: programId,
      selectedProgram: programs.find((p) => p.programId === programId) || null,
      loading,
      loadFailed: false,
      setSelectedProgramId: setProgramId,
      refreshPrograms: async () => {},
    }),
    [programs, programId, loading]
  );

  return (
    <div>
      <div className="flex flex-col gap-2 px-4 pt-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <span className="text-sm font-bold text-gray-600">Program:</span>
        <ProgramSelect programs={programs} value={programId} onChange={setProgramId} />
      </div>
      <HodProgramContext.Provider value={value}>
        <HodPloResultsScreen />
      </HodProgramContext.Provider>
    </div>
  );
}
