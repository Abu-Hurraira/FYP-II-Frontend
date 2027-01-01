/** The "Sync Insights" on/off button. Off = the normal page, On = the new Sync Insights view. */
import React from "react";

export default function SyncInsightsToggle({ on, onChange, className = "" }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!on)}
      aria-pressed={on}
      // Inline colours: the app's global button styles would otherwise override the ON colour.
      style={on ? { backgroundColor: "#059669", borderColor: "#059669", color: "#ffffff" } : undefined}
      className={`inline-flex shrink-0 items-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold transition ${
        on
          ? "shadow-sm"
          : "border-emerald-300 bg-white text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-[#0c181a] dark:text-emerald-300"
      } ${className}`}
      title={on ? "Back to the normal view" : "Show leader, missing topics, plan and colours"}
    >
      <span
        className="relative inline-block h-4 w-7 rounded-full transition"
        style={{ backgroundColor: on ? "rgba(255,255,255,0.45)" : "#a7f3d0" }}
      >
        <span
          className={`absolute top-0.5 h-3 w-3 rounded-full shadow transition-all ${on ? "left-3.5" : "left-0.5"}`}
          style={{ backgroundColor: on ? "#ffffff" : "#059669" }}
        />
      </span>
      {on ? "Sync Insights: ON" : "Sync Insights"}
    </button>
  );
}
