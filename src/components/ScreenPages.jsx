/**
 * Row at the top of every screen: a tab for each page added to this screen, and the + button that adds a new one.
 * Each layout shows it above the screen. The + button is visible only with "npm run dev", because it makes a code file.
 */
import React, { useEffect, useState } from "react";
import { NavLink, matchRoutes, useLocation, useNavigate } from "react-router-dom";
import { addedPages } from "../extraRoutes.jsx";
import readyPages from "../extraPages/readyPages.json";
import { inputClass } from "./SimplePage.jsx";

/** Set to false to hide the + button everywhere. The tabs of added pages stay. */
const SHOW_ADD_BUTTON = true;
const OPEN_AFTER_RELOAD = "fms-open-added-page";

const screens = readyPages.map((screen) => ({ path: `/${screen.role}/${screen.page}`, screen }));

const tabClass = ({ isActive }) =>
  `rounded-lg px-3 py-1.5 text-sm font-bold transition ${
    isActive ? "bg-emerald-600 text-white" : "text-gray-600 hover:bg-brand-muted dark:text-gray-300"
  }`;

export default function ScreenPages() {
  const { pathname, search, state } = useLocation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // An added page is "<screen address>/pages/<slug>". Without that end we get the screen it belongs to.
  const base = pathname.replace(/\/pages\/[^/]+\/?$/, "").replace(/\/+$/, "");
  const screen = matchRoutes(screens, base)?.[0]?.route.screen;

  // Closes the box when another screen opens.
  useEffect(() => {
    setOpen(false);
    setTitle("");
    setError("");
  }, [pathname]);

  // After a page is added the app reloads once. This opens the new page.
  useEffect(() => {
    const saved = sessionStorage.getItem(OPEN_AFTER_RELOAD);
    if (!saved) return;
    sessionStorage.removeItem(OPEN_AFTER_RELOAD);
    const next = JSON.parse(saved);
    navigate(next.to, { state: next.state });
  }, [navigate]);

  if (!screen) return null;
  const pages = addedPages.filter((p) => p.role === screen.role && p.page === screen.page);
  const canAdd = SHOW_ADD_BUTTON && import.meta.env.DEV;
  if (!pages.length && !canAdd) return null;

  const add = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/__add-page", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: screen.role, page: screen.page, title }),
      });
      const result = await res.json().catch(() => ({ message: "Restart \"npm run dev\" and try again." }));
      if (!res.ok) throw new Error(result.message);
      sessionStorage.setItem(OPEN_AFTER_RELOAD, JSON.stringify({ to: `${base}/pages/${result.slug}${search}`, state }));
      window.location.reload();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2 px-4 py-3 print:hidden sm:px-6" data-testid="screen-pages">
      {pages.length ? (
        <nav className="flex flex-wrap gap-1" aria-label="Pages of this screen">
          <NavLink end to={{ pathname: base, search }} state={state} className={tabClass}>{screen.title}</NavLink>
          {pages.map((p) => (
            <NavLink key={p.slug} to={{ pathname: `${base}/pages/${p.slug}`, search }} state={state} className={tabClass}>
              {p.title}
            </NavLink>
          ))}
        </nav>
      ) : null}

      {canAdd && !open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="ml-auto flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-600 text-xl font-bold leading-none text-emerald-700 transition hover:bg-brand-muted dark:text-emerald-400"
          aria-label="Add a page to this screen"
          title="Add a page to this screen"
        >
          +
        </button>
      ) : null}

      {canAdd && open ? (
        <form onSubmit={add} className="ml-auto flex flex-wrap items-center gap-2">
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Name of the new page"
            aria-label="Name of the new page"
            maxLength={40}
            className={`${inputClass} !w-56`}
          />
          <button type="submit" disabled={busy || !title.trim()} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50">
            {busy ? "Adding..." : "Add"}
          </button>
          <button type="button" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm font-bold text-gray-600 hover:bg-brand-muted dark:text-gray-300">
            Cancel
          </button>
          {error ? <p className="w-full text-right text-sm text-red-600">{error}</p> : null}
        </form>
      ) : null}
    </div>
  );
}
