/**
 * Blank page for: /admin/grader-allocations
 * Not used yet. Press + on that screen to use this file. Its address is then saved in extraPages/addedPages.json.
 * Header and sidebar come from the layout. Write your own code inside <Card>.
 */
import React from "react";
import { SimplePage, Card } from "../../../components/SimplePage.jsx";

export default function AdminGraderAllocationsExtraScreen() {
  // To load data from an API function (add useApiData to the SimplePage import):
  // const { data, loading, error } = useApiData(() => yourApiFunction(), "page");

  return (
    <SimplePage title="Grader Allocations – New Page">
      <Card>
        <p className="text-sm text-gray-500 dark:text-gray-400">This page is empty. Write your code here.</p>
      </Card>
    </SimplePage>
  );
}
