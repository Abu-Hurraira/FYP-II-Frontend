/** Loads the program list once for Director pages (uses the overview endpoint). */
import { useEffect, useState } from "react";
import { getDirectorOverview } from "../../api/directorApi";

export default function useDirectorPrograms() {
  const [programs, setPrograms] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    getDirectorOverview()
      .then((rows) => {
        if (!cancelled) setPrograms(rows || []);
      })
      .catch(() => {
        if (!cancelled) setPrograms([]);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return { programs, loading };
}
