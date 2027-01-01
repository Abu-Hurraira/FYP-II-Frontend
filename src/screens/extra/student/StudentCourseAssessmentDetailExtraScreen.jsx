/**
 * Blank page for: /student/course/:offeredCourseId/:section/:assessmentId
 * Not used yet. Press + on that screen to use this file. Its address is then saved in extraPages/addedPages.json.
 * Header and sidebar come from the layout. Write your own code inside <Card>.
 */
import React from "react";
import { useParams } from "react-router-dom";
import { SimplePage, Card } from "../../../components/SimplePage.jsx";

export default function StudentCourseAssessmentDetailExtraScreen() {
  const { offeredCourseId, section, assessmentId } = useParams(); // from the address

  // To load data from an API function (add useApiData to the SimplePage import):
  // const { data, loading, error } = useApiData(() => yourApiFunction(offeredCourseId, section, assessmentId), `${offeredCourseId}-${section}-${assessmentId}`);

  return (
    <SimplePage title="Course – New Page">
      <Card>
        <p className="text-sm text-gray-500 dark:text-gray-400">This page is empty. Write your code here.</p>
        <p className="text-xs text-gray-400">offeredCourseId: {offeredCourseId}</p>
        <p className="text-xs text-gray-400">section: {section}</p>
        <p className="text-xs text-gray-400">assessmentId: {assessmentId}</p>
      </Card>
    </SimplePage>
  );
}
