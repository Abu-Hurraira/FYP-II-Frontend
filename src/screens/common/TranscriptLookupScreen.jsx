/** Admin / HOD / Director: find a student by ARID number and see or download the transcript. */
import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import HodMintHeader from "../../components/HodMintHeader.jsx";
import TranscriptView from "../../components/TranscriptView.jsx";
import { downloadTranscriptPdfByArid, getTranscriptByArid } from "../../api/transcriptApi";
import { showAlert } from "../../utils/dialogs";

export default function TranscriptLookupScreen() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [arid, setArid] = useState(searchParams.get("arid") || "");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);

  // Looks up the transcript for the typed ARID number.
  const handleSearch = async (event) => {
    event?.preventDefault();
    const value = arid.trim();
    if (!value) {
      setError("Enter the student's ARID number.");
      return;
    }
    setLoading(true);
    setError("");
    setData(null);
    try {
      setData(await getTranscriptByArid(value));
      setSearchParams({ arid: value }, { replace: true });
    } catch (err) {
      setError(err.message || "Could not load the transcript.");
    } finally {
      setLoading(false);
    }
  };

  // Downloads the PDF of the transcript shown.
  const handlePdf = async () => {
    setDownloading(true);
    try {
      await downloadTranscriptPdfByArid(data.aridNo);
    } catch (err) {
      showAlert("Transcript", err.message || "Could not download the PDF.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="min-h-full bg-page pb-16">
      <HodMintHeader title="Student Transcripts" subtitle="Search a student by ARID number to see grades, semester GPA and CGPA." />
      <div className="w-full space-y-5 px-2 pt-4 sm:px-6 lg:px-8">
        <form onSubmit={handleSearch} className="flex flex-wrap items-end gap-3 rounded-2xl border border-gray-200 bg-white p-4">
          <label className="flex min-w-[240px] flex-1 flex-col text-sm font-medium text-gray-700">
            ARID number
            <input
              value={arid}
              onChange={(e) => setArid(e.target.value)}
              placeholder="e.g. 2022-Arid-1234"
              className="mt-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {loading ? "Searching..." : "Show transcript"}
          </button>
          {data ? (
            <button
              type="button"
              onClick={handlePdf}
              disabled={downloading}
              className="rounded-lg border border-indigo-300 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-50"
            >
              {downloading ? "Preparing..." : "Download PDF"}
            </button>
          ) : null}
        </form>
        {error ? <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p> : null}
        <TranscriptView data={data} />
      </div>
    </div>
  );
}
