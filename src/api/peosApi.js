/** API calls for program PEOs (Program Educational Objectives): list, create, update, delete, restore, import. */
import request from "./apiClient";
import { appendFormFile } from "../utils/appendFormFile";
import { applyLatestOutcomeCatalog } from "./outcomeCatalogApi";

/** Makes a PEO from the server use the same field names (camelCase). */
function normalizePeo(raw) {
  if (!raw || typeof raw !== "object") return raw;
  return {
    peoId: raw.peoId ?? raw.PeoId ?? raw.peoid,
    programId: raw.programId ?? raw.ProgramId,
    peoCode: raw.peoCode ?? raw.PeoCode ?? raw.peocode ?? "",
    peoDescription: raw.peoDescription ?? raw.PeoDescription ?? raw.peodescription ?? "",
    outcomeStatus: raw.outcomeStatus ?? raw.OutcomeStatus ?? "New",
  };
}

/** Get PEOs by program (GET /PEOs/by-program/{programId}). */
export const getPEOsByProgram = async (programId) => {
  const data = await request(`/PEOs/by-program/${programId}`);
  return (Array.isArray(data) ? data : []).map(normalizePeo);
};

/** Create PEO (POST /PEOs). */
export const createPEO = async (peo) => {
  return await request("/PEOs", {
    method: "POST",
    body: JSON.stringify({
      programId: peo.programId,
      peoCode: peo.peoCode,
      peoDescription: peo.peoDescription,
    }),
  });
};

/** Update PEO (PUT /PEOs/{peoId}). */
export const updatePEO = async (peoId, peo) => {
  return await request(`/PEOs/${peoId}`, {
    method: "PUT",
    body: JSON.stringify({
      peoCode: peo.peoCode,
      peoDescription: peo.peoDescription,
    }),
  });
};

/** Delete PEO (DELETE /PEOs/{peoId}). */
export const deletePEO = async (peoId) => {
  return await request(`/PEOs/${peoId}`, {
    method: "DELETE",
  });
};

/** Restores the program's PEOs from the latest saved PEO catalog version. */
export const restorePEOsByProgram = async (programId) => {
  return await applyLatestOutcomeCatalog("PEO", programId);
};

/** Import PEOs (POST /PEOs/import/{programId}). */
export const importPEOs = async (programId, file) => {
  const formData = new FormData();
  appendFormFile(formData, "file", file, "peos.xlsx");

  return await request(`/PEOs/import/${programId}`, {
    method: "POST",
    body: formData,
    timeoutMs: 120000,
  });
};
