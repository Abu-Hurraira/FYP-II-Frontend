/** Small shared pieces for simple screens: page frame, card, button, input style and a loading hook. */
import React, { useCallback, useEffect, useState } from "react";
import PageBackButton from "./PageBackButton.jsx";
import { showAlert } from "../utils/dialogs";

export const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-[#1b2c2e] dark:bg-[#0c181a] dark:text-white";

/** Page frame: title, loading text, error text, then the content. */
export function SimplePage({ title, loading, error, children }) {
  return (
    <div className="mx-auto max-w-5xl p-4 text-gray-900 dark:text-white sm:p-6">
      <div className="mb-4 flex items-center gap-3">
        <PageBackButton />
        <h1 className="text-xl font-extrabold">{title}</h1>
      </div>
      {error ? <p className="text-red-600">{error}</p> : null}
      {loading && !error ? <p>Loading...</p> : null}
      {!loading && !error ? <div className="space-y-4">{children}</div> : null}
    </div>
  );
}

/** White box. */
export function Card({ children }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white p-4 dark:border-[#1b2c2e] dark:bg-[#0c181a]">
      {children}
    </div>
  );
}

/** Green button, or grey with "light". */
export function Button({ light, ...props }) {
  const color = light
    ? "bg-gray-200 text-gray-800 hover:bg-gray-300"
    : "bg-emerald-600 text-white hover:bg-emerald-700";
  return (
    <button
      type="button"
      {...props}
      className={`rounded-lg px-4 py-2 text-sm font-bold disabled:opacity-50 ${color}`}
    />
  );
}

/** Simple table: heads = column names, rows = array of arrays. */
export function Table({ heads, rows, empty = "Nothing to show." }) {
  if (rows.length === 0) return <p className="text-sm text-gray-500">{empty}</p>;
  return (
    <table className="w-full text-left text-sm">
      <thead>
        <tr>{heads.map((h) => <th key={h} className="p-2 font-bold">{h}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((cells, i) => (
          <tr key={i} className="border-t border-gray-100 dark:border-[#1b2c2e]">
            {cells.map((cell, j) => <td key={j} className="p-2 align-top">{cell}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/**
 * Loads data when the page opens and again after every save.
 *   load: function that calls the API     key: when it changes, the data loads again
 *   run:  does a save, shows the server's message, then reloads. Returns true when it worked.
 */
export function useApiData(load, key) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const reload = useCallback(async () => {
    try {
      setError("");
      setData(await load());
    } catch (err) {
      setError(err.message);
    }
  }, [key]);

  useEffect(() => {
    setData(null);
    reload();
  }, [reload]);

  const run = async (save) => {
    setBusy(true); // stops a double click from saving twice
    try {
      const result = await save();
      if (result?.message) showAlert("Success", result.message); // the word "Success" makes the box green
      await reload();
      return true;
    } catch (err) {
      showAlert("Error", err.message);
      return false;
    } finally {
      setBusy(false);
    }
  };

  return { data, error, busy, run, loading: data === null };
}
