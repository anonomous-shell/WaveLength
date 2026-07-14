"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import TrackRow from "../../components/TrackRow";

export default function SearchPage() {
  const params = useSearchParams();
  const q = params.get("q") || "";
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!q) return;
    setResults(null);
    setError(null);
    fetch(`/api/search?q=${encodeURIComponent(q)}&maxResults=20`)
      .then((res) => res.json())
      .then((data) => {
        if (data.error) throw new Error(data.error);
        setResults(data.results);
      })
      .catch((err) => setError(err.message));
  }, [q]);

  return (
    <div className="wrap">
      <p className="eyebrow">Search</p>
      <h1 className="title" style={{ fontSize: 28 }}>
        “{q}”
      </h1>

      {error && <p className="state-msg">{error}</p>}
      {!results && !error && <p className="state-msg">Searching…</p>}

      {results && (
        <TrackRow
          title="Results"
          tracks={results}
          emptyText="No matches — try a different spelling or add the artist name."
        />
      )}
    </div>
  );
}
