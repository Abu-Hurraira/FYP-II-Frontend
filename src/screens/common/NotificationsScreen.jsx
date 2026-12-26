/**
 * Notifications page shared by all roles: list, open (go to the related page), mark read, delete and clear
 * read.
 */
import React, { useCallback, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  deleteNotification,
  clearReadNotifications,
} from "../../api/notificationsApi";
import { AuthContext } from "../../context/AuthContext.jsx";
import PageBackButton from "../../components/PageBackButton.jsx";
import theme from "../../styles/theme";
import { showAlert } from "../../utils/dialogs";
import { getAuthUserId } from "../../utils/helpers";
import { getAllocationOpenTarget } from "../../api/examQuestionAllocationApi";

/** Formats a notification date/time for display. */
function formatDate(value) {
  if (!value) return "";
  const raw = String(value).trim();
  const normalized = /T/.test(raw) || /Z$/i.test(raw) || /[+-]\d\d:\d\d$/.test(raw)
    ? raw
    : raw.replace(" ", "T");
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString();
}

/** Works out if a notification is about an approval, a rejection, a submission, etc. (for its colour/icon). */
function getNotificationIntent(item) {
  const title = String(item.title || item.notificationTitle || "").toLowerCase();
  const message = String(item.message || item.notificationMessage || "").toLowerCase();
  const type = String(item.type || item.notificationType || "").toLowerCase();
  const text = `${title} ${message} ${type}`;

  // Director announcements / reviews are one-way notices.
  if (type.startsWith("director")) return "info";

  if (/reject|returned|revision|declined|failed|error|denied/.test(text)) {
    return "rejected";
  }

  // A "submitted for review" notice follows the submission's current status once reviewed.
  const currentStatus = String(item.currentStatus || "").toLowerCase();
  if (currentStatus === "approved") return "approved";
  if (/reject|returned|revision/.test(currentStatus)) return "rejected";

  const isPendingReview = /submitted for review|awaits\s+(?:hod\s+)?approval|awaiting\s+approval|pending\s+(?:hod\s+)?approval|pending\s+review/.test(
    text
  );

  if (
    !isPendingReview &&
    /approved|approval\s+granted|successfully\s+approved|review\s+approved/.test(text)
  ) {
    return "approved";
  }

  if (isPendingReview || /pending|review|submitted/.test(text)) {
    return "pending";
  }

  return "info";
}

const INTENT_CONFIG = {
  approved: {
    cardBorderUnread: "border-emerald-300 dark:border-emerald-700/70",
    cardBgUnread: "bg-emerald-50/70 dark:bg-emerald-950/25",
    cardBorderRead: "border-emerald-200/80 hover:border-emerald-300 dark:border-emerald-900/50 dark:hover:border-emerald-700/60",
    cardBgRead: "bg-white hover:bg-emerald-50/20 dark:bg-[#0c181a] dark:hover:bg-emerald-950/15",
    categoryBadge: "bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800",
    statusBadge: "bg-emerald-600 text-white shadow-xs",
    statusLabel: "Approved",
    statusIcon: (
      <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
      </svg>
    ),
    dotUnread: "bg-emerald-500 ring-4 ring-emerald-100 dark:ring-emerald-900/50",
    dotRead: "bg-emerald-400 dark:bg-emerald-600",
    titleColor: "text-emerald-950 dark:text-emerald-100",
  },
  pending: {
    cardBorderUnread: "border-amber-300 dark:border-amber-700/70",
    cardBgUnread: "bg-amber-50/60 dark:bg-amber-950/25",
    cardBorderRead: "border-gray-200 hover:border-amber-300 dark:border-[#1b2c2e] dark:hover:border-amber-700/60",
    cardBgRead: "bg-white hover:bg-amber-50/20 dark:bg-[#0c181a] dark:hover:bg-amber-950/15",
    categoryBadge: "bg-amber-100 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800",
    statusBadge: "bg-amber-500 text-white shadow-xs",
    statusLabel: "Awaiting Review",
    statusIcon: (
      <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    dotUnread: "bg-amber-500 ring-4 ring-amber-100 dark:ring-amber-900/50",
    dotRead: "bg-gray-300 dark:bg-gray-600",
    titleColor: "text-gray-900 dark:text-white",
  },
  rejected: {
    cardBorderUnread: "border-rose-300 dark:border-rose-700/70",
    cardBgUnread: "bg-rose-50/60 dark:bg-rose-950/25",
    cardBorderRead: "border-gray-200 hover:border-rose-300 dark:border-[#1b2c2e] dark:hover:border-rose-700/60",
    cardBgRead: "bg-white hover:bg-rose-50/20 dark:bg-[#0c181a] dark:hover:bg-rose-950/15",
    categoryBadge: "bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800",
    statusBadge: "bg-rose-600 text-white shadow-xs",
    statusLabel: "Needs Revision",
    statusIcon: (
      <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
      </svg>
    ),
    dotUnread: "bg-rose-500 ring-4 ring-rose-100 dark:ring-rose-900/50",
    dotRead: "bg-gray-300 dark:bg-gray-600",
    titleColor: "text-gray-900 dark:text-white",
  },
  info: {
    cardBorderUnread: "border-blue-300 dark:border-blue-700/70",
    cardBgUnread: "bg-blue-50/60 dark:bg-blue-950/25",
    cardBorderRead: "border-gray-200 hover:border-blue-300 dark:border-[#1b2c2e] dark:hover:border-blue-700/60",
    cardBgRead: "bg-white hover:bg-blue-50/20 dark:bg-[#0c181a] dark:hover:bg-blue-950/15",
    categoryBadge: "bg-blue-100 text-blue-800 border-blue-300 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800",
    statusBadge: "bg-blue-600 text-white shadow-xs",
    statusLabel: "Notice",
    statusIcon: null,
    dotUnread: "bg-blue-500 ring-4 ring-blue-100 dark:ring-blue-900/50",
    dotRead: "bg-gray-300 dark:bg-gray-600",
    titleColor: "text-gray-900 dark:text-white",
  },
};

/** Shared notifications inbox for Teacher / HOD (and other roles). */
export default function NotificationsScreen({
  title = "Notifications",
  emptyText = "No notifications yet.",
  cloApprovalPath = null,
  folderReviewPath = null,
  // Teacher: base path ("/teacher") to open "Question Allocation" notifications on the Mid / Final page.
  questionAllocationBase = null,
}) {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const userId = getAuthUserId(user);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  // Loads the user's notifications (optionally without the loading spinner).
  const loadNotifications = useCallback(
    async (options = {}) => {
      const silent = options.silent === true;
      if (!userId) {
        setLoading(false);
        return;
      }

      try {
        if (!silent) setLoading(true);
        const data = await getUserNotifications(userId);
        setNotifications(data || []);
      } catch (error) {
        if (!silent) showAlert("Error", error.message);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [userId]
  );

  // Loads notifications now and refreshes them every 20 seconds.
  useEffect(() => {
    loadNotifications();
    const timer = window.setInterval(() => {
      loadNotifications({ silent: true });
    }, 20000);
    return () => window.clearInterval(timer);
  }, [loadNotifications]);

  // Marks the notification read and opens the page it is about (folder review, CLO approval, ...).
  const handleOpen = async (notification) => {
    const notificationId = notification.notificationId ?? notification.NotificationId;
    if (!notification.isRead && notificationId > 0) {
      try {
        await markNotificationRead(notificationId);
        const relatedId = notification.relatedId ?? notification.RelatedId;
        const type = String(notification.type || notification.notificationType || "");
        setNotifications((prev) =>
          prev.map((n) => {
            const sameId = n.notificationId === notificationId;
            const sameRelated =
              relatedId != null &&
              n.relatedId === relatedId &&
              String(n.type || "") === type;
            return sameId || sameRelated ? { ...n, isRead: true } : n;
          })
        );
      } catch (error) {
        showAlert("Error", error.message);
      }
    }

    const type = String(notification.notificationType || notification.type || "").toLowerCase();
    const notificationTitle = String(
      notification.notificationTitle || notification.title || ""
    ).toLowerCase();

    // A Mid / Final question given to me (or submitted to me): open the paper page of my section.
    if (questionAllocationBase && type === "examquestionallocation") {
      const allocationId = notification.relatedId ?? notification.RelatedId;
      if (allocationId) {
        try {
          const t = await getAllocationOpenTarget(allocationId, userId);
          if (t?.offeredCourseId) {
            navigate(
              `${questionAllocationBase}/course/${t.offeredCourseId}/${t.examPath}${t.isMainTeacher ? `?assessment=${t.assessmentId}` : ""}`
            );
          }
        } catch (error) {
          showAlert("Question Allocation", error.message);
        }
      }
      return;
    }

    if (folderReviewPath && type === "coursefoldersubmitted") {
      navigate(folderReviewPath);
      return;
    }

    if (
      cloApprovalPath &&
      (type.includes("clo") ||
        type.includes("weekly") ||
        type.includes("content") ||
        type.includes("mapping") ||
        type.includes("folder") ||
        type.includes("approval") ||
        type.includes("pending") ||
        notificationTitle.includes("approval") ||
        notificationTitle.includes("pending") ||
        notificationTitle.includes("weekly") ||
        notificationTitle.includes("clo") ||
        notificationTitle.includes("mapping"))
    ) {
      navigate(cloApprovalPath);
    }
  };

  // Marks all notifications as read.
  const handleMarkAllRead = async () => {
    if (!userId) return;
    try {
      await markAllNotificationsRead(userId);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    } catch (error) {
      showAlert("Error", error.message);
    }
  };

  // Deletes one notification.
  const handleDelete = async (e, item) => {
    e.stopPropagation();
    const notificationId = item.notificationId ?? item.NotificationId;
    if (!notificationId) return;
    try {
      await deleteNotification(notificationId);
      setNotifications((prev) =>
        prev.filter((n) => (n.notificationId ?? n.NotificationId) !== notificationId)
      );
    } catch (error) {
      showAlert("Error", error.message);
    }
  };

  // Deletes all read notifications.
  const handleClearRead = async () => {
    if (!userId) return;
    try {
      await clearReadNotifications(userId);
      setNotifications((prev) => prev.filter((n) => !n.isRead));
    } catch (error) {
      showAlert("Error", error.message);
    }
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const readCount = notifications.length - unreadCount;

  return (
    <div className="min-h-full bg-page">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 bg-white px-4 py-4 sm:px-6 lg:px-8 dark:border-[#1b2c2e] dark:bg-[#071113]">
        <div className="flex min-w-0 items-center gap-3">
          <PageBackButton className="mt-0.5 shrink-0" />
          <div>
            <h1 className="text-xl font-bold text-gray-900 dark:text-white">{title}</h1>
            <p className="mt-0.5 text-xs font-medium text-gray-500 dark:text-gray-400">
              {user?.fullName || user?.name || "User"}
              {unreadCount > 0 ? (
                <span className="ml-2 inline-flex items-center rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-700 dark:bg-red-950/50 dark:text-red-300">
                  {unreadCount} unread
                </span>
              ) : (
                <span className="ml-2 text-gray-400">· All caught up</span>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {unreadCount > 0 ? (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-[#1b2c2e] dark:bg-[#0c181a] dark:text-gray-300 dark:hover:bg-[#122225]"
            >
              Mark all read
            </button>
          ) : null}

          {readCount > 0 ? (
            <button
              type="button"
              onClick={handleClearRead}
              className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-semibold text-gray-600 transition hover:bg-gray-100 dark:border-[#1b2c2e] dark:bg-[#0c181a] dark:text-gray-400 dark:hover:bg-[#122225]"
              title="Delete all read notifications"
            >
              Clear read ({readCount})
            </button>
          ) : null}
        </div>
      </div>

      <div className="w-full px-4 pb-10 pt-4 sm:px-6 lg:px-8">
        {loading ? (
          <div className="flex justify-center py-20">
            <div
              className="h-12 w-12 animate-spin rounded-full border-4 border-gray-200 border-t-transparent"
              style={{ borderTopColor: theme.colors.primary }}
            />
          </div>
        ) : notifications.length === 0 ? (
          <div className="py-20 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-400 dark:bg-[#0c181a] dark:text-gray-500">
              <svg className="h-7 w-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
                />
              </svg>
            </div>
            <p className="mt-3 text-sm font-semibold text-gray-700 dark:text-gray-300">No notifications</p>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{emptyText}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((item) => {
              const intent = getNotificationIntent(item);
              const config = INTENT_CONFIG[intent] || INTENT_CONFIG.info;
              const isApproved = intent === "approved";

              return (
                <div
                  key={`${item.type || "n"}-${item.relatedId ?? item.notificationId}`}
                  onClick={() => handleOpen(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      handleOpen(item);
                    }
                  }}
                  className={`group relative w-full cursor-pointer rounded-xl border px-4 py-3.5 pl-9 text-left shadow-xs transition-all hover:shadow-sm ${
                    item.isRead
                      ? config.cardBorderRead + " " + config.cardBgRead
                      : config.cardBorderUnread + " " + config.cardBgUnread
                  }`}
                >
                  {/* Left status indicator dot */}
                  <span
                    className={`absolute left-3.5 top-5 h-2.5 w-2.5 rounded-full transition ${
                      !item.isRead ? config.dotUnread : config.dotRead
                    }`}
                    aria-hidden
                  />

                  {/* Header Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-wrap items-center gap-2">
                      {/* Category Badge */}
                      {item.typeLabel || item.type ? (
                        <span
                          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider ${config.categoryBadge}`}
                        >
                          {item.typeLabel || item.type}
                        </span>
                      ) : null}

                      {/* Status Chip (Approved is GREEN) */}
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${config.statusBadge}`}
                      >
                        {config.statusIcon}
                        <span>{config.statusLabel}</span>
                      </span>

                      {!item.isRead && (
                        <span className="rounded-full bg-red-500 px-1.5 py-0.2 text-[10px] font-bold text-white">
                          New
                        </span>
                      )}
                    </div>

                    {/* Actions: Delete Button */}
                    <button
                      type="button"
                      onClick={(e) => handleDelete(e, item)}
                      className="shrink-0 rounded-lg p-1 text-gray-400 opacity-60 transition hover:bg-red-50 hover:text-red-600 group-hover:opacity-100 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                      title="Delete notification"
                      aria-label="Delete notification"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  </div>

                  {/* Notification Title */}
                  <p className={`mt-1.5 text-sm font-bold ${isApproved ? config.titleColor : "text-gray-900 dark:text-white"}`}>
                    {item.title || "Notification"}
                  </p>

                  {/* Notification Message */}
                  <p className="mt-1 whitespace-pre-wrap text-xs text-gray-600 sm:text-sm dark:text-gray-300">
                    {item.message}
                  </p>

                  {/* Timestamp & Hint */}
                  <div className="mt-2.5 flex items-center justify-between text-xs text-gray-400 dark:text-gray-500">
                    {item.createdAt ? <span>{formatDate(item.createdAt)}</span> : <span />}
                    {cloApprovalPath && (
                      <span className="text-[11px] font-medium text-emerald-600 opacity-0 transition group-hover:opacity-100 dark:text-emerald-400">
                        Click to review →
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

