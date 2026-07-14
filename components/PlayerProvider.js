"use client";

import { createContext, useContext, useEffect, useRef, useState, useCallback } from "react";

const PlayerContext = createContext(null);

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside PlayerProvider");
  return ctx;
}

// How long a track has to actually play before it counts as a "play" for
// history/personalization — long enough that a misclick or someone
// skipping through previews doesn't pollute the taste profile.
const PLAY_THRESHOLD_MS = 20000;

export function PlayerProvider({ children }) {
  const [track, setTrack] = useState(null); // { videoId, title, artist }
  const [isPlaying, setIsPlaying] = useState(false);
  const playerRef = useRef(null);
  const containerRef = useRef(null); // React-owned wrapper — never rendered into by JSX, only appendChild'd into imperatively
  const apiReadyRef = useRef(false);
  const loggedRef = useRef(new Set()); // videoIds already logged this page load
  const timerRef = useRef(null);

  useEffect(() => {
    if (window.YT && window.YT.Player) {
      apiReadyRef.current = true;
      return;
    }
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    document.body.appendChild(tag);
    window.onYouTubeIframeAPIReady = () => {
      apiReadyRef.current = true;
    };
  }, []);

  const logPlay = useCallback((t) => {
    if (!t || loggedRef.current.has(t.videoId)) return;
    loggedRef.current.add(t.videoId);
    fetch("/api/plays", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ videoId: t.videoId, title: t.title, artist: t.artist }),
    }).catch(() => {
      /* best-effort — a missed history log isn't worth surfacing an error for */
    });
  }, []);

  const ensurePlayer = useCallback((videoId) => {
    if (playerRef.current) {
      playerRef.current.loadVideoById(videoId);
      return;
    }
    // Create the target element ourselves, outside JSX. YT.Player replaces
    // whatever element it's given with its own iframe — if that element
    // was rendered by React, React still thinks it owns it, and later
    // tries to remove a node that's already gone (the "removeChild"
    // NotFoundError). Handing it a plain DOM node React never rendered
    // sidesteps that entirely.
    const target = document.createElement("div");
    containerRef.current.appendChild(target);

    playerRef.current = new window.YT.Player(target, {
      videoId,
      height: "0",
      width: "0",
      playerVars: { autoplay: 1 },
      events: {
        onStateChange: (e) => {
          if (e.data === window.YT.PlayerState.PLAYING) {
            setIsPlaying(true);
            clearTimeout(timerRef.current);
            timerRef.current = setTimeout(() => logPlay(currentTrackRef.current), PLAY_THRESHOLD_MS);
          } else {
            setIsPlaying(false);
            clearTimeout(timerRef.current);
          }
        },
      },
    });
  }, [logPlay]);

  const currentTrackRef = useRef(null);
  useEffect(() => {
    currentTrackRef.current = track;
  }, [track]);

  const play = useCallback(
    (t) => {
      setTrack(t);
      const start = () => ensurePlayer(t.videoId);
      if (apiReadyRef.current) start();
      else {
        const wait = setInterval(() => {
          if (apiReadyRef.current) {
            clearInterval(wait);
            start();
          }
        }, 150);
      }
    },
    [ensurePlayer]
  );

  const toggle = useCallback(() => {
    if (!playerRef.current) return;
    if (isPlaying) playerRef.current.pauseVideo();
    else playerRef.current.playVideo();
  }, [isPlaying]);

  return (
    <PlayerContext.Provider value={{ track, isPlaying, play, toggle }}>
      {children}
      <div ref={containerRef} style={{ position: "fixed", bottom: -100 }} />
    </PlayerContext.Provider>
  );
}