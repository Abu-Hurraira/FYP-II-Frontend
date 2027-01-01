import React from "react";
import { useParams } from "react-router-dom";
import { SimplePage, Card } from "../../components/SimplePage.jsx";

export default function TeacherCloDetailsScreen() {
  const { offeredCourseId } = useParams(); // course id from the address

  return (
    <SimplePage title="CLO Details">
      <Card>
        <p>My new page. Course id: {offeredCourseId}</p>
      </Card>
    </SimplePage>
  );
}