/**
 * The + button on a matrix. It adds a column or a row to the code of that matrix (see addMatrixPlugin.js), then shows
 * the file and line of the new code. Put <MatrixTools id="..." /> right after <table>.
 * It is visible only with "npm run dev", because it changes a code file.
 */
import React, { useEffect, useState } from "react";
import { showAlert, showConfirm } from "../utils/dialogs";
import { inputClass } from "./SimplePage.jsx";

/** Set to false to hide the + button on every matrix. The added columns and rows stay. */
const SHOW_MATRIX_BUTTON = true;
/** If the page reloads after a change, the box opens again so the file and line are not lost. */
const OPEN_AGAIN = "fms-matrix-open";

const PART_NAMES = { heading: "Heading", cell: "Cells", "total cell": "Cell in other row", row: "Row" };

async function askServer(body) {
  const res = await fetch("/__matrix", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await res.json().catch(() => ({ message: "Restart \"npm run dev\" and try again." }));
  if (!res.ok) throw new Error(result.message);
  return result;
}

/** Opens a file in the code editor at one line (Vite has this address ready). */
const openCode = (file, line) => fetch(`/__open-in-editor?file=${encodeURIComponent(`${file}:${line}`)}`);

export default function MatrixTools({ id }) {
  if (!SHOW_MATRIX_BUTTON || !import.meta.env.DEV) return null;
  return <MatrixBox id={id} />;
}

function MatrixBox({ id }) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState("column");
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(null); // { file, added: [{ kind, title, places: [{ part, line }] }] }

  const run = async (body) => {
    setBusy(true);
    setError("");
    try {
      const result = await askServer({ matrix: id, ...body });
      setSaved(result);
      return result;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setBusy(false);
    }
  };

  const openBox = () => {
    setOpen(true);
    run({ action: "list" });
  };

  useEffect(() => {
    if (sessionStorage.getItem(OPEN_AGAIN) !== id) return;
    sessionStorage.removeItem(OPEN_AGAIN);
    openBox();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const close = () => {
    sessionStorage.removeItem(OPEN_AGAIN);
    setOpen(false);
    setError("");
  };

  const add = async () => {
    const name = title.trim();
    if (!name || busy) return;
    sessionStorage.setItem(OPEN_AGAIN, id);
    const result = await run({ action: "add", kind, title: name });
    if (!result) {
      sessionStorage.removeItem(OPEN_AGAIN);
      return;
    }
    setTitle("");
    const item = result.added.find((a) => a.kind === kind && a.title === name);
    const lines = item.places.map((p) => `${PART_NAMES[p.part]}: line ${p.line}`).join("\n");
    showAlert("Success", `New ${kind} "${name}" added.\nFile: ${result.file}\n${lines}`);
  };

  const removeItem = async (item) => {
    const ok = await showConfirm(`Remove ${item.kind} "${item.title}"?`, `Its code in ${saved.file} will be deleted, with anything you wrote inside it.`);
    if (ok) run({ action: "remove", kind: item.kind, title: item.title });
  };

  const small = "rounded-lg px-3 py-1.5 text-sm font-bold";
  return (
    <caption className="caption-top p-2 text-left font-normal normal-case print:hidden" data-html2canvas-ignore data-testid={`matrix-tools-${id}`}>
      <div className="sticky left-2 inline-block max-w-[min(34rem,85vw)] text-sm text-gray-900 dark:text-white">
        {!open ? (
          <button
            type="button"
            onClick={openBox}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-600 bg-white text-lg font-bold leading-none text-emerald-700 hover:bg-brand-muted dark:bg-[#0c181a] dark:text-emerald-400"
            aria-label="Add a column or row to this matrix"
            title="Add a column or row to this matrix"
          >
            +
          </button>
        ) : (
          <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-3 dark:border-[#1b2c2e] dark:bg-[#0c181a]">
            <div className="flex flex-wrap items-center gap-2">
              {["column", "row"].map((k) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKind(k)}
                  aria-pressed={kind === k}
                  className={`${small} ${kind === k ? "bg-emerald-600 text-white" : "bg-gray-200 text-gray-800 dark:bg-[#1b2c2e] dark:text-white"}`}
                >
                  {k === "column" ? "Column" : "Row"}
                </button>
              ))}
              <input
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  add();
                }}
                placeholder={`Name of the new ${kind}`}
                aria-label={`Name of the new ${kind}`}
                maxLength={40}
                className={`${inputClass} !w-52`}
              />
              <button type="button" onClick={add} disabled={busy || !title.trim()} className={`${small} bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50`}>
                Add
              </button>
              <button type="button" onClick={close} className={`${small} text-gray-600 dark:text-gray-300`}>
                Close
              </button>
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">Save your work on this page first. The page can load again after Add.</p>
            {error ? <p className="text-red-600">{error}</p> : null}

            {saved?.added.length ? (
              <div className="space-y-2 border-t border-gray-200 pt-2 dark:border-[#1b2c2e]">
                <p className="break-all text-xs font-semibold">Code file: {saved.file}</p>
                {saved.added.map((item) => (
                  <div key={`${item.kind}-${item.title}`} className="flex flex-wrap items-center gap-2">
                    <span className="font-bold">
                      {item.kind === "column" ? "Column" : "Row"}: {item.title}
                    </span>
                    {item.places.map((p) => (
                      <button
                        key={p.line}
                        type="button"
                        onClick={() => openCode(saved.file, p.line)}
                        title="Open this line in the code editor"
                        className="text-xs font-semibold text-emerald-700 underline dark:text-emerald-400"
                      >
                        {PART_NAMES[p.part]}: line {p.line}
                      </button>
                    ))}
                    <button type="button" disabled={busy} onClick={() => removeItem(item)} className="text-xs font-semibold text-red-600 hover:underline">
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        )}
      </div>
    </caption>
  );
}
