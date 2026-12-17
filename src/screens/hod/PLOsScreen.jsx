/** HOD page for a program's PLOs (uses the shared outcome screen). */
import React from "react";
import OutcomeScreen from "./OutcomeScreen.jsx";
import {
  createPLO,
  deletePLO,
  getPLOsByProgram,
  importPLOs,
  restorePLOsByProgram,
  updatePLO,
} from "../../api/plosApi";

/** Shows the outcome screen set up for PLOs. */
const PLOsScreen = () => {
  return (
    <OutcomeScreen
      type="PLO"
      getItems={getPLOsByProgram}
      createItem={createPLO}
      updateItem={updatePLO}
      deleteItem={deletePLO}
      importItems={importPLOs}
      restoreAllByProgram={restorePLOsByProgram}
    />
  );
};

export default PLOsScreen;
