"use client";

import { useState } from "react";
import { usePlayer } from "./PlayerProvider";

export default function TrackRow({ title, subtitle, tracks, emptyText }) {
  const { play } = usePlayer();
  const [resolvingKey, setResolvingKey] = useState(null);

  async function handlePlay(item) {
    const key = item.videoId || `${item.title}__${item.artist}`;
    if (item.videoId) {
      play({ videoId: item.videoId, title: item.title, artist: item.artist });
      return;
    }
    // Groq-suggested tracks don't have a videoId yet — resolve it lazily,
    // only when the listener actually wants to play it.
    setResolvingKey(key);
    try {
      const res = await fetch(
        `/api/search?q=${encodeURIComponent(`${item.title} ${item.artist}`)}&maxResults=1`
      );
      const data = await res.json();
      const hit = data.results?.[0];
      if (hit) play({ videoId: hit.videoId, title: item.title, artist: item.artist });
    } finally {
      setResolvingKey(null);
    }
  }

  return (
    <section className="track-row-section">
      <div className="track-row-header">
        <h2>{title}</h2>
        {subtitle && <span className="track-row-subtitle">{subtitle}</span>}
      </div>

      {(!tracks || tracks.length === 0) && (
        <p className="state-msg">{emptyText || "Nothing here yet."}</p>
      )}

      <div className="track-row-scroll">
        {tracks?.map((item, i) => {
          const key = item.videoId || `${item.title}__${item.artist}`;
          return (
            <button key={key + i} className="track-card" onClick={() => handlePlay(item)}>
              {item.thumbnail ? (
                <img src={item.thumbnail} alt="" className="track-card-thumb" />
              ) : (
                <div className="track-card-thumb track-card-thumb-fallback">♪</div>
              )}
              <div className="track-card-title">{item.title}</div>
              <div className="track-card-artist">{item.artist || item.channelTitle}</div>
              {resolvingKey === key && <div className="track-card-loading">Finding…</div>}
            </button>
          );
        })}
      </div>
    </section>
  );
}
