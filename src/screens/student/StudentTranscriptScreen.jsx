/** Student: my transcript (courses, grades, semester GPA, CGPA) with a PDF download. */
import React, { useEffect, useState } from "react";
import HodMintHeader from "../../components/HodMintHeader.jsx";
import TranscriptView from "../../components/TranscriptView.jsx";
import { downloadMyTranscriptPdf, getMyTranscript } from "../../api/transcriptApi";
import { showAlert } from "../../utils/dialogs";

export default function StudentTranscriptScreen() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);

  // Loads the transcript once when the page opens.
  useEffect(() => {
    getMyTranscript()
      .then(setData)
      .catch((error) => showAlert("Transcript", error.message || "Could not load your transcript."))
      .finally(() => setLoading(false));
  }, []);

  // Downloads the PDF.
  const handlePdf = async () => {
    setDownloading(true);
    try {
      await downloadMyTranscriptPdf();
    } catch (error) {
      showAlert("Transcript", error.message || "Could not download the PDF.");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="min-h-full bg-page pb-16">
      <HodMintHeader
        title="My Transcript"
        subtitle="Your courses, grades and GPA for every semester."
        action={
          <button
            type="button"
            onClick={handlePdf}
            disabled={!data || downloading}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {downloading ? "Preparing..." : "Download PDF"}
          </button>
        }
      />
      <div className="w-full px-2 pt-4 sm:px-6 lg:px-8">
        {loading ? <p className="py-10 text-center text-sm text-gray-500">Loading transcript...</p> : <TranscriptView data={data} />}
      </div>
    </div>
  );
}
