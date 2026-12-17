/** API calls for academic programs: list, dropdown, create, update, delete. */
import request from "./apiClient";
import { asList } from "../utils/helpers";

/** Get programs (GET /AcademicPrograms). */
export const getPrograms = async () => {
  return asList(await request("/AcademicPrograms"));
};

/** Get programs dropdown (GET /AcademicPrograms/dropdown). */
export const getProgramsDropdown = async () => {
  return asList(await request("/AcademicPrograms/dropdown"));
};

/** Create program (POST /AcademicPrograms). */
export const createProgram = async (program) => {
  return await request("/AcademicPrograms", {
    method: "POST",
    body: JSON.stringify(program),
  });
};

/** Update program (PUT /AcademicPrograms/{programId}). */
export const updateProgram = async (programId, program) => {
  return await request(`/AcademicPrograms/${programId}`, {
    method: "PUT",
    body: JSON.stringify(program),
  });
};

/** Delete program (DELETE /AcademicPrograms/{programId}). */
export const deleteProgram = async (programId) => {
  return await request(`/AcademicPrograms/${programId}`, {
    method: "DELETE",
  });
};
