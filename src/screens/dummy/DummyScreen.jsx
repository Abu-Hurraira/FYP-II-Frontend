/** DUMMY (learning example): a page that shows the data sent by DummyController. Open it at /dummy. */
import React, { useEffect, useState } from "react";
import { getDummyData } from "../../api/dummyApi";

/** The dummy page. */
export default function DummyScreen() {
  const [data, setData] = useState(null); // what the controller sent
  const [error, setError] = useState("");

  // Calls the controller and keeps its answer in "data"; React then redraws the page.
  const loadData = async () => {
    try {
      setError("");
      setData(await getDummyData());
    } catch (err) {
      setError(err.message);
    }
  };

  // Runs once when the page opens.
  useEffect(() => {
    loadData();
  }, []);

  return (
    <div className="mx-auto max-w-md p-6 text-center text-gray-900 dark:text-gray-100">
      <h1 className="text-2xl font-bold">Dummy Screen</h1>

      {error ? <p className="mt-4 text-red-600">{error}</p> : null}
      {!data && !error ? <p className="mt-4">Loading...</p> : null}

      {data ? (
        <>
          <p className="mt-2">{data.message}</p>
          <p className="mt-6 text-8xl font-black text-emerald-600">{data.letter}</p>
          <p className="mt-2">Random number: {data.number}</p>
          <ul className="mt-4">
            {data.students.map((student) => (
              <li key={student.id}>
                {student.id}. {student.name}
              </li>
            ))}
          </ul>
        </>
      ) : null}

      <button
        type="button"
        onClick={loadData}
        className="mt-6 rounded-lg bg-emerald-600 px-4 py-2 font-bold text-white hover:bg-emerald-700"
      >
        Get new letter
      </button>
    </div>
  );
}
