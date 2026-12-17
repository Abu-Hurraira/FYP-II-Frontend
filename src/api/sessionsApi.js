/** API calls for academic sessions: list, by program, create, update, delete. */
import request from "./apiClient";
import { asList } from "../utils/helpers";

/** Get sessions (GET /AcademicSessions). */
export const getSessions = async () => {
  return asList(await request("/AcademicSessions"));
};

/** Get sessions by program (GET /AcademicSessions/by-program/{programId}). */
export const getSessionsByProgram = async (programId) => {
  return asList(await request(`/AcademicSessions/by-program/${programId}`));
};

/** Create session (POST /AcademicSessions). */
export const createSession = async (session) => {
  return await request("/AcademicSessions", {
    method: "POST",
    body: JSON.stringify(session),
  });
};

/** Update session (PUT /AcademicSessions/{sessionId}). */
export const updateSession = async (sessionId, session) => {
  return await request(`/AcademicSessions/${sessionId}`, {
    method: "PUT",
    body: JSON.stringify(session),
  });
};

/** Delete session (DELETE /AcademicSessions/{sessionId}). */
export const deleteSession = async (sessionId) => {
  return await request(`/AcademicSessions/${sessionId}`, {
    method: "DELETE",
  });
};
