/** HOD "CLO Trend" (module 6): CLO attainment of a course across the sessions of the selected program. */
import React from "react";
import HodMintHeader from "../../components/HodMintHeader.jsx";
import { useHodProgram } from "../../context/HodProgramContext.jsx";
import CloTrendView from "../quality/CloTrendView.jsx";

export default function HodCloTrendScreen() {
  const { selectedProgramId, selectedProgram } = useHodProgram();
  return (
    <div className="min-h-full bg-page pb-12">
      <HodMintHeader
        title="CLO Trend"
        subtitle={`Is each CLO getting better or worse from session to session${
          selectedProgram ? ` in ${selectedProgram.programCode || selectedProgram.programName}` : ""
        }?`}
      />
      <div className="w-full px-4 pt-4 sm:px-6 lg:px-8">
        {selectedProgramId ? <CloTrendView programId={selectedProgramId} /> : <p className="text-sm text-gray-500">Choose a program first.</p>}
      </div>
    </div>
  );
}
