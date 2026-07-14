"use client";

import { useRef, useState } from "react";

const CLIP_MS = 6000;

export default function RecognizeButton() {
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const mediaRecorderRef = useRef(null);

  async function startRecording() {
    setError(null);
    setResult(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      const chunks = [];
      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        setBusy(true);
        try {
          const blob = new Blob(chunks, { type: "audio/webm" });
          const form = new FormData();
          form.append("file", blob, "clip.webm");
          const res = await fetch("/api/recognize", { method: "POST", body: form });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || "Recognition failed");
          setResult(data.result);
          if (!data.result) setError("Couldn't identify that clip — try again, closer to the source.");
        } catch (err) {
          setError(err.message);
        } finally {
          setBusy(false);
        }
      };
      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setTimeout(() => recorder.stop(), CLIP_MS);
    } catch {
      setError("Microphone access is needed to identify a song.");
    }
  }

  return (
    <div className="recognize-card">
      <p className="eyebrow">Hear something you don't know?</p>
      <h2 className="section-title" style={{ fontSize: 22 }}>
        Play it near your mic — we'll name it
      </h2>
      <button
        className={`mic-btn ${recording ? "recording" : ""}`}
        onClick={startRecording}
        disabled={recording || busy}
      >
        <span className="mic-dot" />
        {recording ? "Listening… (6s)" : busy ? "Identifying…" : "Start listening"}
      </button>

      {result && (
        <p className="recognize-result">
          That's <strong>{result.title}</strong> by <strong>{result.artist}</strong>
          {result.album ? ` — from ${result.album}` : ""}.
        </p>
      )}
      {error && <p className="state-msg">{error}</p>}
    </div>
  );
}
