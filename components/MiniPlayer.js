"use client";

import { usePlayer } from "./PlayerProvider";

export default function MiniPlayer() {
  const { track, isPlaying, toggle } = usePlayer();
  if (!track) return null;

  return (
    <div className="mini-player">
      <div className="mini-player-track">
        <div className="mini-player-title">{track.title}</div>
        <div className="mini-player-artist">{track.artist}</div>
      </div>
      <button className="mini-player-toggle" onClick={toggle} aria-label={isPlaying ? "Pause" : "Play"}>
        {isPlaying ? "❚❚" : "▶"}
      </button>
    </div>
  );
}
