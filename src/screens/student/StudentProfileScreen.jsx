/** Student profile page: shows the student's details and lets them change their password. */
import React, { useEffect, useState } from "react";
import HodMintHeader from "../../components/HodMintHeader.jsx";
import { changeStudentPassword, getStudentMe } from "../../api/studentPortalApi";
import { showAlert } from "../../utils/dialogs";

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-600/20 dark:border-[#1b2c2e] dark:bg-[#071113] dark:text-white";

/** The student profile page. */
export default function StudentProfileScreen() {
  const [me, setMe] = useState(null);
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [saving, setSaving] = useState(false);

  // Loads the student's profile.
  useEffect(() => {
    getStudentMe()
      .then(setMe)
      .catch((error) => showAlert("Profile", error.message || "Could not load your profile."));
  }, []);

  // Changes the password (new one at least 6 characters and must match the confirmation).
  const submit = async (event) => {
    event.preventDefault();
    if (form.next.length < 6) {
      showAlert("Change password", "The new password must be at least 6 characters.");
      return;
    }
    if (form.next !== form.confirm) {
      showAlert("Change password", "The new passwords do not match.");
      return;
    }
    setSaving(true);
    try {
      await changeStudentPassword(form.current, form.next);
      setForm({ current: "", next: "", confirm: "" });
      showAlert("Change password", "Your password has been changed.");
    } catch (error) {
      showAlert("Change password", error.message || "Could not change your password.");
    } finally {
      setSaving(false);
    }
  };

  // A labelled password input bound to the form.
  const field = (label, key, autoComplete) => (
    <label className="block">
      <span className="mb-1 block text-xs font-bold text-gray-600 dark:text-gray-300">{label}</span>
      <input
        type="password"
        value={form[key]}
        autoComplete={autoComplete}
        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
        className={inputClass}
        required
      />
    </label>
  );

  return (
    <div className="min-h-full bg-page pb-16">
      <HodMintHeader title="Profile" subtitle="Your details and login password." />
      <div className="mx-auto grid w-full max-w-4xl gap-5 px-4 pt-4 sm:px-6 md:grid-cols-2 lg:px-8">
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-[#1b2c2e] dark:bg-[#0c181a]">
          <h2 className="text-sm font-black uppercase tracking-wide text-gray-500 dark:text-gray-400">My details</h2>
          {me ? (
            <dl className="mt-3 space-y-3 text-sm">
              {[
                ["Name", me.fullName],
                ["ARID number", me.aridNo],
                ["Email", me.email || "—"],
                ["Section", (me.sections ?? []).join(", ") || "—"],
                ["Program", (me.programs ?? []).map((p) => p.programName || p.programCode).join(", ") || "—"],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-xs font-semibold text-gray-500 dark:text-gray-400">{k}</dt>
                  <dd className="font-bold text-gray-900 dark:text-white">{v}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <div className="mt-4 h-7 w-7 animate-spin rounded-full border-4 border-gray-200 border-t-emerald-600" />
          )}
          <p className="mt-4 text-xs text-gray-500 dark:text-gray-400">Sign in with your ARID number. Ask the admin if any detail is wrong.</p>
        </section>

        <form onSubmit={submit} className="space-y-3 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-[#1b2c2e] dark:bg-[#0c181a]">
          <h2 className="text-sm font-black uppercase tracking-wide text-gray-500 dark:text-gray-400">Change password</h2>
          {field("Current password", "current", "current-password")}
          {field("New password", "next", "new-password")}
          {field("Confirm new password", "confirm", "new-password")}
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-60 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
          >
            {saving ? "Saving…" : "Change password"}
          </button>
        </form>
      </div>
    </div>
  );
}
