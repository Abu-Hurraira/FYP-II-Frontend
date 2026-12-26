/** Director notifications page (uses the shared notifications screen). */
import React from "react";
import NotificationsScreen from "../common/NotificationsScreen.jsx";

export default function DirectorNotificationsScreen() {
  return (
    <NotificationsScreen
      title="Notifications"
      emptyText="No notifications yet. When a teacher submits a course folder (first time or again after changes), it appears here."
      folderReviewPath="/director/folders"
    />
  );
}
