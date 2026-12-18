/* QUESTION-POOL (switched off): the page. TO SWITCH ON: add one more / at the very start of this file, so it begins with //*

// Teachers of one course suggest Mid / Final questions; the paper setter adds them to the paper.
import React, { useState } from "react";
import { useParams } from "react-router-dom";
import { acceptQuestion, getQuestionPool, proposeQuestion, rejectQuestion } from "../../api/questionPoolApi";
import { Button, Card, inputClass, SimplePage, useApiData } from "../../components/SimplePage.jsx";

const EMPTY = { cloId: "", marks: "", questionText: "" };

export default function TeacherQuestionPoolScreen() {
  const { offeredCourseId } = useParams();
  const [examType, setExamType] = useState("Mid");
  const [form, setForm] = useState(EMPTY);
  const { data, error, loading, busy, run } = useApiData(
    () => getQuestionPool(offeredCourseId, examType),
    `${offeredCourseId}-${examType}`
  );

  const closed = data?.paperStatus === "PendingReview" || data?.paperStatus === "Approved";

  const send = async () => {
    const worked = await run(() =>
      proposeQuestion(offeredCourseId, {
        examType,
        cloId: Number(form.cloId), // inputs give text, the backend wants numbers
        marks: Number(form.marks),
        questionText: form.questionText,
      })
    );
    if (worked) setForm(EMPTY);
  };

  return (
    <SimplePage title="Question pool" error={error} loading={loading}>
      <div className="flex gap-2">
        {["Mid", "Final"].map((type) => (
          <Button key={type} light={type !== examType} onClick={() => setExamType(type)}>{type}</Button>
        ))}
      </div>

      <p className="text-sm">
        {data?.isPaperSetter
          ? "You are the paper setter. You see every teacher's questions."
          : "Your questions go to the paper setter. Other teachers cannot see them."}
        {closed ? " The paper is with the HOD or approved, so nothing can change." : ""}
      </p>

      {!closed ? (
        <Card>
          <div className="space-y-3">
            <textarea className={inputClass} rows={3} placeholder="Question" value={form.questionText}
              onChange={(e) => setForm({ ...form, questionText: e.target.value })} />
            <div className="flex gap-3">
              <select className={inputClass} value={form.cloId}
                onChange={(e) => setForm({ ...form, cloId: e.target.value })}>
                <option value="">Choose CLO</option>
                {data?.clos.map((c) => <option key={c.cloId} value={c.cloId}>{c.cloCode}</option>)}
              </select>
              <input className={inputClass} type="number" min="1" placeholder="Marks" value={form.marks}
                onChange={(e) => setForm({ ...form, marks: e.target.value })} />
            </div>
            <Button onClick={send} disabled={busy || !form.cloId || !form.marks || !form.questionText.trim()}>
              Suggest question
            </Button>
          </div>
        </Card>
      ) : null}

      {data?.questions.map((q) => (
        <QuestionCard key={q.proposalId} question={q} papers={data.papers} busy={busy}
          canDecide={data.isPaperSetter && !closed && q.status === "Proposed"}
          onAccept={(paperId, coverage) => run(() => acceptQuestion(offeredCourseId, q.proposalId, paperId, coverage))}
          onReject={(reason) => run(() => rejectQuestion(offeredCourseId, q.proposalId, reason))} />
      ))}
      {data?.questions.length === 0 ? <p>No questions yet.</p> : null}
    </SimplePage>
  );
}

// One question. Each card keeps its own inputs.
function QuestionCard({ question, papers, canDecide, busy, onAccept, onReject }) {
  const [paperId, setPaperId] = useState(papers[0]?.assessmentId ?? "");
  const [coverage, setCoverage] = useState("");
  const [reason, setReason] = useState("");

  return (
    <Card>
      <p className="whitespace-pre-wrap font-bold">{question.questionText}</p>
      <p className="mt-1 text-sm text-gray-500">
        {question.cloCode} · {question.marks} marks · {question.proposedBy} · {question.status}
        {question.rejectReason ? ` (${question.rejectReason})` : ""}
      </p>

      {canDecide ? (
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <select className={inputClass} value={paperId} onChange={(e) => setPaperId(e.target.value)}>
            {papers.length === 0 ? <option value="">No open paper</option> : null}
            {papers.map((p) => (
              <option key={p.assessmentId} value={p.assessmentId}>{p.title} ({p.totalMarks ?? "no"} marks)</option>
            ))}
          </select>
          <input className={inputClass} type="number" placeholder="CLO coverage %" value={coverage}
            onChange={(e) => setCoverage(e.target.value)} />
          <Button disabled={busy || !paperId || !coverage} onClick={() => onAccept(Number(paperId), Number(coverage))}>
            Add to paper
          </Button>
          <input className={`${inputClass} sm:col-span-2`} placeholder="Reason for rejecting" value={reason}
            onChange={(e) => setReason(e.target.value)} />
          <Button light disabled={busy || !reason.trim()} onClick={() => onReject(reason)}>Reject</Button>
        </div>
      ) : null}
    </Card>
  );
}

//*/
