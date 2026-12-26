/** Director "CLO Trend" (module 6): same view as the HOD page, for any program. */
import React, { useEffect, useState } from "react";
import CloTrendView from "../quality/CloTrendView.jsx";
import useDirectorPrograms from "./useDirectorPrograms";
import { DirectorHeader, ProgramSelect } from "./DirectorUi.jsx";

export default function DirectorCloTrendScreen() {
  const { programs } = useDirectorPrograms();
  const [programId, setProgramId] = useState(null);

  useEffect(() => {
    if (!programId && programs.length) setProgramId(programs[0].programId);
  }, [programs, programId]);

  return (
    <div className="min-h-full">
      <DirectorHeader
        title="CLO Trend"
        subtitle="Is each CLO getting better or worse from session to session?"
        right={<ProgramSelect programs={programs} value={programId} onChange={setProgramId} />}
      />
      <div className="w-full px-4 pb-8 pt-4 sm:px-6 lg:px-8">{programId ? <CloTrendView programId={programId} /> : null}</div>
    </div>
  );
}
