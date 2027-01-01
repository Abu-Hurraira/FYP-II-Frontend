/**
 * Blank page for: /hod/submitted-folders/:offeredCourseId/folder/:directoryId
 * Not used yet. Press + on that screen to use this file. Its address is then saved in extraPages/addedPages.json.
 * Header and sidebar come from the layout. Write your own code inside <Card>.
 */
import React from "react";
import { useParams } from "react-router-dom";
import { SimplePage, Card } from "../../../components/SimplePage.jsx";

export default function HodSubmittedFoldersFolderDirectoryDetailExtraScreen() {
  const { offeredCourseId, directoryId } = useParams(); // from the address

  // To load data from an API function (add useApiData to the SimplePage import):
  // const { data, loading, error } = useApiData(() => yourApiFunction(offeredCourseId, directoryId), `${offeredCourseId}-${directoryId}`);

  return (
    <SimplePage title="Folder – New Page">
      <Card>
        <p className="text-sm text-gray-500 dark:text-gray-400">This page is empty. Write your code here.</p>
        <p className="text-xs text-gray-400">offeredCourseId: {offeredCourseId}</p>
        <p className="text-xs text-gray-400">directoryId: {directoryId}</p>
      </Card>
    </SimplePage>
  );
}
