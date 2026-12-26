/**
 * Teacher: Mid / Final papers of this course (all sections, same session) for the exam topic check
 * (modules 7 + 8). Opens /teacher/exam-coverage/:assessmentId.
 * Route: /teacher/course/:offeredCourseId/exam-coverage
 */
import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import HodMintHeader from "../../components/HodMintHeader.jsx";
import { getExamPapersForCourse } from "../../api/qualityApi";

export default function TeacherExamCoverageScreen() {
  const { offeredCourseId } = useParams();
  const navigate = useNavigate();
  const [papers, setPapers] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getExamPapersForCourse(offeredCourseId)
      .then((rows) => setPapers(rows || []))
      .catch((err) => {
        setError(err.message);
        setPapers([]);
      });
  }, [offeredCourseId]);

  return (
    <div className="min-h-full bg-page pb-12">
      <HodMintHeader
        back
        title="Exam Topic Coverage"
        subtitle="Check that your section has covered the topics of the common Mid / Final paper."
      />
      <div className="w-full space-y-2.5 px-4 pt-4 sm:px-6 lg:px-8">
        {papers == null ? (
          <p className="py-10 text-center text-sm text-gray-500">Loading…</p>
        ) : error ? (
          <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>
        ) : papers.length === 0 ? (
          <p className="py-10 text-center text-sm text-gray-500">No Mid / Final paper with questions for this course yet.</p>
        ) : (
          papers.map((p) => (
            <button
              key={p.assessmentId}
              type="button"
              onClick={() => navigate(`/teacher/exam-coverage/${p.assessmentId}`)}
              className="flex w-full items-center gap-3 rounded-2xl border border-gray-100 bg-white px-4 py-3 text-left shadow-sm hover:bg-brand-muted/40"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-900">
                  {p.type} · {p.title}
                </p>
                <p className="text-xs text-gray-500">
                  Section {p.sectionName} · {p.teacherName} · {p.questionCount} question(s)
                  {p.isOwnSection ? " · your section" : ""}
                </p>
              </div>
              <span className="text-xl text-gray-300">›</span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
