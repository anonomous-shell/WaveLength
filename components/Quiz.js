"use client";

import { useState } from "react";

export const QUESTIONS = [
  {
    key: "age_bracket",
    text: "How old are you?",
    type: "single",
    options: ["Under 18", "18–25", "26–35", "36+"],
  },
  {
    key: "language",
    text: "Which language do you enjoy music in the most?",
    type: "single",
    options: [
      "Hindi",
      "Punjabi",
      "South Indian (Tamil / Telugu / Kannada / Malayalam)",
      "English",
      "No preference — any language",
    ],
  },
  {
    key: "genres",
    text: "Pick a few kinds of music you like",
    type: "multi",
    options: [
      "Bollywood",
      "Punjabi pop",
      "Indie / Hindi indie",
      "Devotional / bhajan",
      "Classical (Hindustani / Carnatic)",
      "Hip-hop / rap",
      "English pop / rock",
      "Lo-fi / chill",
      "EDM / party",
    ],
  },
  {
    key: "vibe",
    text: "Right now, what do you feel like listening to?",
    type: "single",
    options: ["Calm / relaxing", "Energetic / party", "Sad / emotional", "Focus / study"],
  },
];

export default function Quiz({ onComplete, submitting }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [moodText, setMoodText] = useState("");

  const totalSteps = QUESTIONS.length + 1;
  const onTextStep = step === QUESTIONS.length;
  const q = onTextStep ? null : QUESTIONS[step];
  const current = q ? answers[q.key] : null;

  function selectSingle(opt) {
    setAnswers((a) => ({ ...a, [q.key]: opt }));
  }
  function toggleMulti(opt) {
    setAnswers((a) => {
      const list = a[q.key] || [];
      const next = list.includes(opt) ? list.filter((o) => o !== opt) : [...list, opt];
      return { ...a, [q.key]: next };
    });
  }

  const answered = onTextStep
    ? true
    : q.type === "multi"
    ? (current || []).length > 0
    : Boolean(current);

  function next() {
    if (step < totalSteps - 1) setStep(step + 1);
    else onComplete({ ...answers, mood_text: moodText.trim() });
  }
  function back() {
    if (step > 0) setStep(step - 1);
  }

  return (
    <div>
      <div className="fingerprint" aria-hidden="true">
        {Array.from({ length: totalSteps }).map((_, i) => (
          <div
            key={i}
            className={`bar ${i <= step && (i < step || answered) ? "filled" : ""}`}
            style={{ height: `${16 + ((i * 37) % 40)}px` }}
          />
        ))}
      </div>

      <div className="card">
        <p className="q-index">
          {onTextStep ? "Last step (optional)" : `Question ${step + 1} of ${totalSteps}`}
        </p>

        {onTextStep ? (
          <>
            <p className="q-text">In your own words, how are you feeling today?</p>
            <textarea
              className="mood-input"
              rows={4}
              placeholder="e.g. Exams starting next week, a bit stressed but trying to stay motivated…"
              value={moodText}
              onChange={(e) => setMoodText(e.target.value)}
            />
          </>
        ) : (
          <>
            <p className="q-text">{q.text}</p>
            <div className="options">
              {q.options.map((opt) => {
                const selected =
                  q.type === "multi" ? (current || []).includes(opt) : current === opt;
                return (
                  <button
                    key={opt}
                    type="button"
                    className={`option ${q.type === "multi" ? "multi" : ""} ${selected ? "selected" : ""}`}
                    onClick={() => (q.type === "multi" ? toggleMulti(opt) : selectSingle(opt))}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </>
        )}

        <div className="nav-row">
          <button className="btn" onClick={back} disabled={step === 0}>
            Back
          </button>
          <button className="btn primary" onClick={next} disabled={!answered || submitting}>
            {submitting ? "Saving…" : step === totalSteps - 1 ? "Finish" : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}
