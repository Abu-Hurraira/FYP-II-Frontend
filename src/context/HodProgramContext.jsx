/**
 * Shared "selected program" for HOD, Teacher and Admin screens: loads the programs, remembers the choice in
 * localStorage.
 */
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getPrograms } from "../api/programsApi";

const STORAGE_KEY = "hodSelectedProgramId";
export const COURSES_CACHE_KEY = "hodWelcomeCoursesCache.v5";

/** Reads the remembered program ID from localStorage. */
function readStoredProgramId(storageKey = STORAGE_KEY) {
  try {
    const raw = localStorage.getItem(storageKey);
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? n : null;
  } catch {
    return null;
  }
}

/** Saves (or clears) the remembered program ID in localStorage. */
function writeStoredProgramId(id, storageKey = STORAGE_KEY) {
  try {
    if (id == null) localStorage.removeItem(storageKey);
    else localStorage.setItem(storageKey, String(id));
  } catch {
    // ignore
  }
}

/** Clears the cached HOD welcome-page course list (it depends on the program). */
function clearWelcomeCoursesCache() {
  try {
    sessionStorage.removeItem(COURSES_CACHE_KEY);
    sessionStorage.removeItem("hodWelcomeCoursesCache.v4");
  } catch {
    // ignore
  }
}

/** Makes a program from the server use the same field names (camelCase). */
function normalizeProgram(raw) {
  if (!raw) return null;
  return {
    programId: Number(raw.programId ?? raw.ProgramId),
    programName: raw.programName ?? raw.ProgramName ?? "",
    programCode: raw.programCode ?? raw.ProgramCode ?? "",
  };
}

const HodProgramContext = createContext({
  programs: [],
  selectedProgramId: null,
  selectedProgram: null,
  loading: true,
  loadFailed: false,
  setSelectedProgramId: () => {},
  refreshPrograms: async () => {},
});

/**
 * Program selection shared by HOD, Teacher and Admin layouts.
 * - storageKey: where the selected ProgramId is remembered (per role / user).
 * - loadPrograms: which programs the user may select (default: all the API returns;
 *   for an HOD the API returns only the programs they head).
 */
export function HodProgramProvider({ children, storageKey = STORAGE_KEY, loadPrograms = getPrograms }) {
  const [programs, setPrograms] = useState([]);
  const [selectedProgramId, setSelectedProgramIdState] = useState(() => readStoredProgramId(storageKey));
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  // Loads the list of programs the user may choose.
  const refreshPrograms = useCallback(async () => {
    const data = await loadPrograms();
    const list = (Array.isArray(data) ? data : [])
      .map(normalizeProgram)
      .filter((p) => p && Number.isFinite(p.programId) && p.programId > 0)
      .sort((a, b) => String(a.programName).localeCompare(String(b.programName)));
    setPrograms(list);
    setLoadFailed(false);
    return list;
  }, [loadPrograms]);

  // On load: fetches programs and keeps the remembered choice if still valid, otherwise picks the first
  // program.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await refreshPrograms();
        if (cancelled) return;
        setSelectedProgramIdState((prev) => {
          if (prev && list.some((p) => p.programId === prev)) return prev;
          const first = list[0]?.programId ?? null;
          writeStoredProgramId(first, storageKey);
          return first;
        });
      } catch {
        if (!cancelled) {
          setPrograms([]);
          setLoadFailed(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshPrograms, storageKey]);

  // Changes the selected program and remembers it.
  const setSelectedProgramId = useCallback((nextId) => {
    const id = Number(nextId);
    const valid = Number.isFinite(id) && id > 0 ? id : null;
    setSelectedProgramIdState((prev) => {
      if (prev === valid) return prev;
      clearWelcomeCoursesCache();
      writeStoredProgramId(valid, storageKey);
      return valid;
    });
  }, [storageKey]);

  // The full object of the selected program.
  const selectedProgram = useMemo(
    () => programs.find((p) => p.programId === selectedProgramId) ?? null,
    [programs, selectedProgramId]
  );

  // Values shared with all screens inside this provider.
  const value = useMemo(
    () => ({
      programs,
      selectedProgramId,
      selectedProgram,
      loading,
      loadFailed,
      setSelectedProgramId,
      refreshPrograms,
    }),
    [programs, selectedProgramId, selectedProgram, loading, loadFailed, setSelectedProgramId, refreshPrograms]
  );

  return <HodProgramContext.Provider value={value}>{children}</HodProgramContext.Provider>;
}

/** Hook to read the selected program and the program list. */
export function useHodProgram() {
  return useContext(HodProgramContext);
}

export default HodProgramContext;
