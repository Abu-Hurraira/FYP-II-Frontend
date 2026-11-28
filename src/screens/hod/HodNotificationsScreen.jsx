import React from "react";
import NotificationsScreen from "../common/NotificationsScreen.jsx";

export default function HodNotificationsScreen() {
  return (
    <NotificationsScreen
      title="Notifications"
      emptyText="No notifications yet. CLO, weekly content, mapping, exam paper and course folder submissions will appear here."
      cloApprovalPath="/hod/clo-approvals"
      folderReviewPath="/hod/submitted-folders"
    />
  );
}
