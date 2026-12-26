/** Teacher notifications page (uses the shared notifications screen). */
import React from "react";
import NotificationsScreen from "../common/NotificationsScreen.jsx";

/** Shows the shared notifications screen for the teacher. */
export default function TeacherNotificationsScreen() {
  return (
    <NotificationsScreen
      title="Notifications"
      questionAllocationBase="/teacher"
      emptyText="No notifications yet. HOD approvals and review results will appear here."
    />
  );
}
