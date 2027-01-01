/** Admin: audit log — who did what and when (logins, creates, updates, deletes, approvals...). */
import React, { useCallback, useEffect, useState } from "react";
import HodMintHeader from "../../components/HodMintHeader.jsx";
import { getAuditLogs } from "../../api/auditLogsApi";
import { showAlert } from "../../utils/dialogs";

const PAGE_SIZE = 50;
const EMPTY_FILTERS = { search: "", action: "", role: "", from: "", to: "", failedOnly: false };

const ACTION_COLORS = {
  Login: "bg-emerald-50 text-emerald-700",
  "Login failed": "bg-red-50 text-red-700",
  Delete: "bg-red-50 text-red-700",
  Approve: "bg-sky-50 text-sky-700",
  Reject: "bg-orange-50 text-orange-700",
  Create: "bg-indigo-50 text-indigo-700",
  Update: "bg-gray-100 text-gray-700",
};

/** Shows a date/time as "27 Dec 2026, 10:15 AM". */
function formatTime(value) {
  if (!value) return "-";
  return new Date(value).toLocaleString(undefined, {
    day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

/** One summary card. */
function Card({ label, value, tone = "text-gray-900" }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white px-4 py-3">
      <p className="text-xs font-medium text-gray-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${tone}`}>{value ?? 0}</p>
    </div>
  );
}

export default function AdminAuditLogScreen() {
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [applied, setApplied] = useState(EMPTY_FILTERS);
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);

  // Loads one page with the applied filters.
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await getAuditLogs({ ...applied, page, pageSize: PAGE_SIZE }));
    } catch (err) {
      setError(err.message || "Could not load the audit log.");
    } finally {
      setLoading(false);
    }
  }, [applied, page]);

  useEffect(() => {
    load();
  }, [load]);

  const setField = (name, value) => setFilters((f) => ({ ...f, [name]: value }));

  const handleApply = (event) => {
    event.preventDefault();
    setPage(1);
    setApplied(filters);
  };

  const handleClear = () => {
    setFilters(EMPTY_FILTERS);
    setApplied(EMPTY_FILTERS);
    setPage(1);
  };

  // Downloads the filtered lines (up to 2000) as an Excel file.
  const handleExcel = async () => {
    setExporting(true);
    try {
      const all = await getAuditLogs({ ...applied, page: 1, pageSize: 2000 });
      const XLSX = await import("xlsx");
      const rows = (all.items ?? []).map((x) => ({
        Time: formatTime(x.createdAt),
        User: x.userName ?? "",
        Role: x.roleName ?? "",
        Action: x.action,
        Area: x.area ?? "",
        Method: x.httpMethod ?? "",
        Path: x.path ?? "",
        Status: x.statusCode ?? "",
        Result: x.succeeded ? "OK" : "Failed",
        Details: x.details ?? "",
        IP: x.ipAddress ?? "",
      }));
      const sheet = XLSX.utils.json_to_sheet(rows);
      const book = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(book, sheet, "Audit Log");
      XLSX.writeFile(book, `AuditLog_${new Date().toISOString().slice(0, 10)}.xlsx`);
    } catch (err) {
      showAlert("Audit Log", err.message || "Could not make the Excel file.");
    } finally {
      setExporting(false);
    }
  };

  const items = data?.items ?? [];
  const total = data?.totalCount ?? 0;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const inputClass = "mt-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none";

  return (
    <div className="min-h-full bg-page pb-16">
      <HodMintHeader
        title="Audit Log"
        subtitle="Every login and every change (create, update, delete, approve...) with who did it and when."
        action={
          <button
            type="button"
            onClick={handleExcel}
            disabled={exporting || total === 0}
            className="rounded-lg border border-emerald-300 px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
          >
            {exporting ? "Preparing..." : "Download Excel"}
          </button>
        }
      />

      <div className="mx-auto w-full max-w-7xl space-y-5 px-4 pt-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Card label="Actions today" value={data?.summary?.today} />
          <Card label="Logins today" value={data?.summary?.loginsToday} tone="text-emerald-700" />
          <Card label="Failed logins today" value={data?.summary?.failedLoginsToday} tone="text-red-600" />
          <Card label="Deletes today" value={data?.summary?.deletesToday} tone="text-orange-600" />
        </div>

        <form onSubmit={handleApply} className="flex flex-wrap items-end gap-3 rounded-2xl border border-gray-200 bg-white p-4">
          <label className="flex min-w-[200px] flex-1 flex-col text-xs font-medium text-gray-600">
            Search (user, page, details)
            <input value={filters.search} onChange={(e) => setField("search", e.target.value)} className={inputClass} placeholder="e.g. zahid" />
          </label>
          <label className="flex flex-col text-xs font-medium text-gray-600">
            Action
            <select value={filters.action} onChange={(e) => setField("action", e.target.value)} className={inputClass}>
              <option value="">All</option>
              {(data?.actions ?? []).map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
          <label className="flex flex-col text-xs font-medium text-gray-600">
            Role
            <select value={filters.role} onChange={(e) => setField("role", e.target.value)} className={inputClass}>
              <option value="">All</option>
              {(data?.roles ?? []).map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </label>
          <label className="flex flex-col text-xs font-medium text-gray-600">
            From
            <input type="date" value={filters.from} onChange={(e) => setField("from", e.target.value)} className={inputClass} />
          </label>
          <label className="flex flex-col text-xs font-medium text-gray-600">
            To
            <input type="date" value={filters.to} onChange={(e) => setField("to", e.target.value)} className={inputClass} />
          </label>
          <label className="flex items-center gap-2 pb-2 text-sm text-gray-700">
            <input type="checkbox" checked={filters.failedOnly} onChange={(e) => setField("failedOnly", e.target.checked)} />
            Failed only
          </label>
          <button type="submit" className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700">
            Apply
          </button>
          <button type="button" onClick={handleClear} className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50">
            Clear
          </button>
        </form>

        {error ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}

        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-3 py-2">Time</th>
                  <th className="px-3 py-2">User</th>
                  <th className="px-3 py-2">Action</th>
                  <th className="px-3 py-2">Area</th>
                  <th className="px-3 py-2">Details</th>
                  <th className="px-3 py-2 text-center">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {loading ? (
                  <tr><td colSpan={6} className="px-3 py-8 text-center text-gray-500">Loading...</td></tr>
                ) : items.length === 0 ? (
                  <tr><td colSpan={6} className="px-3 py-8 text-center text-gray-500">No audit lines match these filters.</td></tr>
                ) : (
                  items.map((x) => (
                    <tr key={x.auditLogId} className="align-top">
                      <td className="whitespace-nowrap px-3 py-2 text-gray-600">{formatTime(x.createdAt)}</td>
                      <td className="px-3 py-2">
                        <span className="font-medium text-gray-900">{x.userName || "Unknown"}</span>
                        {x.roleName ? <span className="block text-xs text-gray-500">{x.roleName}</span> : null}
                      </td>
                      <td className="px-3 py-2">
                        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${ACTION_COLORS[x.action] ?? "bg-violet-50 text-violet-700"}`}>
                          {x.action}
                        </span>
                      </td>
                      <td className="px-3 py-2 text-gray-700">{x.area || "-"}</td>
                      <td className="max-w-md px-3 py-2 text-xs text-gray-600">
                        <span className="font-mono text-gray-500">{x.httpMethod} {x.path}</span>
                        {x.details ? <span className="block text-gray-700">{x.details}</span> : null}
                      </td>
                      <td className="px-3 py-2 text-center">
                        <span className={`rounded-full px-2 py-0.5 text-xs ${x.succeeded ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
                          {x.succeeded ? "OK" : `Failed${x.statusCode ? ` (${x.statusCode})` : ""}`}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-gray-100 px-4 py-2 text-sm text-gray-600">
            <span>{total} line{total === 1 ? "" : "s"}</span>
            <div className="flex items-center gap-2">
              <button type="button" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)} className="rounded-lg border px-3 py-1 disabled:opacity-40">
                Previous
              </button>
              <span>Page {page} of {pages}</span>
              <button type="button" disabled={page >= pages || loading} onClick={() => setPage((p) => p + 1)} className="rounded-lg border px-3 py-1 disabled:opacity-40">
                Next
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
