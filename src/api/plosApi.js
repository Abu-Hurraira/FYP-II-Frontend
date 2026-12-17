/** API calls for program PLOs (Program Learning Outcomes): list, create, update, delete, restore, import. */
import request from "./apiClient";
import { appendFormFile } from "../utils/appendFormFile";
import { applyLatestOutcomeCatalog } from "./outcomeCatalogApi";

/** Makes a PLO from the server use the same field names (camelCase). */
function normalizePlo(raw) {
  if (!raw || typeof raw !== "object") return raw;
  return {
    ploId: raw.ploId ?? raw.PloId ?? raw.ploid,
    programId: raw.programId ?? raw.ProgramId,
    ploCode: raw.ploCode ?? raw.PloCode ?? raw.plocode ?? "",
    ploDescription: raw.ploDescription ?? raw.PloDescription ?? raw.plodescription ?? "",
    outcomeStatus: raw.outcomeStatus ?? raw.OutcomeStatus ?? "New",
  };
}

/** Get PLOs by program (GET /PLOs/by-program/{programId}). */
export const getPLOsByProgram = async (programId) => {
  const data = await request(`/PLOs/by-program/${programId}`);
  return (Array.isArray(data) ? data : []).map(normalizePlo);
};

/** Create PLO (POST /PLOs). */
export const createPLO = async (plo) => {
  return await request("/PLOs", {
    method: "POST",
    body: JSON.stringify({
      programId: plo.programId,
      ploCode: plo.ploCode,
      ploDescription: plo.ploDescription,
    }),
  });
};

/** Update PLO (PUT /PLOs/{ploId}). */
export const updatePLO = async (ploId, plo) => {
  return await request(`/PLOs/${ploId}`, {
    method: "PUT",
    body: JSON.stringify({
      ploCode: plo.ploCode,
      ploDescription: plo.ploDescription,
    }),
  });
};

/** Delete PLO (DELETE /PLOs/{ploId}). */
export const deletePLO = async (ploId) => {
  return await request(`/PLOs/${ploId}`, {
    method: "DELETE",
  });
};

/** Restores the program's PLOs from the latest saved PLO catalog version. */
export const restorePLOsByProgram = async (programId) => {
  return await applyLatestOutcomeCatalog("PLO", programId);
};

/** Import PLOs (POST /PLOs/import/{programId}). */
export const importPLOs = async (programId, file) => {
  const formData = new FormData();
  appendFormFile(formData, "file", file, "plos.xlsx");

  return await request(`/PLOs/import/${programId}`, {
    method: "POST",
    body: formData,
    timeoutMs: 120000,
  });
};
