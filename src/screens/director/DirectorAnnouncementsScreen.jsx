/**
 * Director: send a one-way announcement or review to HODs / teachers, and see what was sent and how many
 * people have read it. Receivers see it in their notification bell (they cannot reply).
 */
import React, { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  getDirectorAnnouncements,
  getDirectorFolders,
  getDirectorPeople,
  sendDirectorAnnouncement,
} from "../../api/directorApi";
import { showAlert, showConfirm } from "../../utils/dialogs";
import useDirectorPrograms from "./useDirectorPrograms";
import { Card, DirectorHeader, ProgramSelect, Spinner } from "./DirectorUi.jsx";

const AUDIENCES = [
  { value: "Everyone", label: "All HODs and teachers" },
  { value: "AllHods", label: "All HODs" },
  { value: "AllTeachers", label: "All teachers" },
  { value: "Program", label: "One program (its HOD and teachers)" },
  { value: "Person", label: "One person" },
  { value: "Folder", label: "One course folder (its teacher and HOD)" },
];

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm dark:border-[#1b2c2e] dark:bg-[#071113] dark:text-white";

export default function DirectorAnnouncementsScreen() {
  const location = useLocation();
  const start = location.state || {};
  const { programs } = useDirectorPrograms();

  const [kind, setKind] = useState(start.kind || "Announcement");
  const [audience, setAudience] = useState(start.audience || "Everyone");
  const [programId, setProgramId] = useState(null);
  const [targetUserId, setTargetUserId] = useState("");
  const [offeredCourseId, setOfferedCourseId] = useState(start.offeredCourseId ? String(start.offeredCourseId) : "");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  const [people, setPeople] = useState([]);
  const [folders, setFolders] = useState([]);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  // Sent messages.
  const loadHistory = useCallback(() => {
    setLoadingHistory(true);
    getDirectorAnnouncements()
      .then((rows) => setHistory(rows || []))
      .catch((e) => showAlert("Announcements", e.message))
      .finally(() => setLoadingHistory(false));
  }, []);

  useEffect(() => {
    loadHistory();
    getDirectorPeople().then((rows) => setPeople(rows || [])).catch(() => {});
    getDirectorFolders().then((rows) => setFolders(rows || [])).catch(() => {});
  }, [loadHistory]);

  // Sends the message after the Director confirms.
  const send = async () => {
    if (!title.trim() || !message.trim()) {
      showAlert("Announcement", "Write a title and a message.");
      return;
    }
    if (audience === "Program" && !programId) return showAlert("Announcement", "Choose a program.");
    if (audience === "Person" && !targetUserId) return showAlert("Announcement", "Choose a person.");
    if (audience === "Folder" && !offeredCourseId) return showAlert("Announcement", "Choose a course folder.");

    const who = AUDIENCES.find((a) => a.value === audience)?.label || audience;
    const ok = await showConfirm(`Send ${kind.toLowerCase()}?`, `It goes to: ${who}. They can read it but cannot reply.`);
    if (!ok) return;

    try {
      setSending(true);
      const res = await sendDirectorAnnouncement({
        kind,
        audience,
        programId: audience === "Program" ? programId : null,
        targetUserId: audience === "Person" ? Number(targetUserId) : null,
        offeredCourseId: audience === "Folder" ? Number(offeredCourseId) : null,
        title: title.trim(),
        message: message.trim(),
      });
      showAlert("Sent", `Sent to ${res.recipientCount} people.`);
      setTitle("");
      setMessage("");
      loadHistory();
    } catch (e) {
      showAlert("Not sent", e.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-full bg-page pb-16">
      <DirectorHeader title="Announcements & Reviews" subtitle="One-way messages. They go to the notification bell of HODs and teachers." />
      <div className="grid w-full gap-4 px-4 pt-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        {/* SEND FORM */}
        <Card className="space-y-3">
          <h2 className="text-base font-extrabold">New message</h2>
          <div className="flex gap-2">
            {["Announcement", "Review"].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`rounded-lg px-3 py-1.5 text-sm font-bold ${kind === k ? "border border-emerald-600 bg-emerald-50 text-emerald-800" : "border border-transparent text-gray-500 hover:text-gray-800"}`}
              >
                {k}
              </button>
            ))}
          </div>

          <label className="block text-xs font-bold text-gray-600">Send to</label>
          <select value={audience} onChange={(e) => setAudience(e.target.value)} className={inputClass}>
            {AUDIENCES.map((a) => (
              <option key={a.value} value={a.value}>{a.label}</option>
            ))}
          </select>

          {audience === "Program" && <ProgramSelect programs={programs} value={programId} onChange={setProgramId} />}

          {audience === "Person" && (
            <select value={targetUserId} onChange={(e) => setTargetUserId(e.target.value)} className={inputClass}>
              <option value="">Choose a person...</option>
              {people.map((p) => (
                <option key={p.userId} value={p.userId}>
                  {p.fullName} ({p.roleName})
                </option>
              ))}
            </select>
          )}

          {audience === "Folder" && (
            <select value={offeredCourseId} onChange={(e) => setOfferedCourseId(e.target.value)} className={inputClass}>
              <option value="">Choose a course folder...</option>
              {folders.map((f) => (
                <option key={f.offeredCourseId} value={f.offeredCourseId}>
                  {f.courseCode} {f.courseTitle} · {f.programCode} {f.sectionName} · {f.teacherName} ({f.folderStatus})
                </option>
              ))}
            </select>
          )}

          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} placeholder="Title" className={inputClass} />
          <textarea value={message} onChange={(e) => setMessage(e.target.value)} maxLength={1000} rows={5} placeholder="Message" className={inputClass} />
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400">{message.length} / 1000</span>
            <button type="button" onClick={send} disabled={sending} className="rounded-xl bg-emerald-600 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-700 disabled:opacity-50">
              {sending ? "Sending..." : `Send ${kind.toLowerCase()}`}
            </button>
          </div>
        </Card>

        {/* HISTORY */}
        <Card className="space-y-2">
          <h2 className="text-base font-extrabold">Sent</h2>
          {loadingHistory ? (
            <Spinner />
          ) : history.length === 0 ? (
            <p className="text-sm text-gray-500">Nothing sent yet.</p>
          ) : (
            history.map((a) => (
              <div key={a.announcementId} className="min-w-0 break-words rounded-xl border border-gray-100 p-3 dark:border-[#1b2c2e]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="min-w-0 break-all font-bold">
                    <span className={`mr-2 rounded px-1.5 py-0.5 text-xs ${a.kind === "Review" ? "bg-indigo-100 text-indigo-800" : "bg-emerald-100 text-emerald-800"}`}>{a.kind}</span>
                    {a.title}
                  </p>
                  <span className="text-xs text-gray-500">{new Date(a.createdAt).toLocaleString()}</span>
                </div>
                <p className="mt-1 whitespace-pre-line break-all text-sm text-gray-700 dark:text-gray-300">{a.message}</p>
                <p className="mt-1 text-xs text-gray-500">
                  To: {a.audienceLabel} · read by {a.readCount} of {a.recipientCount}
                  {a.senderName ? ` · by ${a.senderName}` : ""}
                </p>
              </div>
            ))
          )}
        </Card>
      </div>
    </div>
  );
}
