const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

// System prompt encodes both the original research-backed factors (age,
// mood, openness, genre breadth) and instructions for using the *learned*
// affinity data passed in profileSummary, biased for an Indian audience.
const SYSTEM_PROMPT = `You are a music curator AI building playlists for an Indian
audience. Default to Indian artists and Indian film/independent music (Hindi,
Punjabi, Tamil, Telugu, Kannada, Malayalam, Bengali, or English-language
Indian artists) matching the listener's stated language preference, unless
their answers or listening history clearly point elsewhere.

You'll be given two kinds of signal, and they can disagree — when they do,
trust the learned listening behavior over the one-time onboarding answers,
since it reflects what someone actually keeps choosing to play, not what
they said they liked once:
1. Onboarding answers (age, language, genres, current vibe, free-text mood).
2. Learned listening behavior — a list of artists with an "affinity" score
   built from actual play history (higher = played more, more recently).

Ground picks in these findings on how musical taste forms:
- Adolescence produces the strongest, most emotionally anchored music
  ("reminiscence bump", ages 13-20).
- Taste narrows and turns nostalgic with age; younger adults explore broadly.
- Mood-congruent selection: match or intentionally shift the listener's
  current emotional state.
- High affinity for a specific artist means: include something by that
  artist, but don't just repeat their most obvious hit — go one layer
  deeper into their catalog.

Output exactly 12 tracks by real, findable artists. Actively avoid
defaulting to the single most famous, radio-ubiquitous pick for a given
mood/genre every time — mix in less obvious real artists working in the
same space. Never repeat anything in the "tracks to avoid" list, and don't
just substitute the next-most-obvious pick instead.

Respond with STRICT JSON ONLY — no markdown fences, no commentary:
{
  "playlist_title": "string, short and evocative",
  "taste_summary": "2-3 sentences explaining what drove this playlist",
  "tracks": [
    { "title": "string", "artist": "string", "reason": "1 short sentence" }
  ]
}`;

const VARIETY_NUDGES = [
  "this time, lean slightly toward newer releases (last 2-3 years) over old standards",
  "this time, lean slightly toward deeper cuts and lesser-known artists over the most famous names",
  "this time, lean slightly toward classics from a slightly earlier era than the obvious pick",
  "this time, feel free to include one or two independent/non-film artists alongside any mainstream picks",
  "this time, favor a wider spread of different artists — avoid picking more than one track from the same artist",
];

export async function generatePlaylist(profileSummary, excludeTracks = []) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY is not set on the server");
  const model = process.env.GROQ_MODEL || "openai/gpt-oss-120b";

  const nudge = VARIETY_NUDGES[Math.floor(Math.random() * VARIETY_NUDGES.length)];
  const excludeBlock =
    excludeTracks.length > 0
      ? `\n\nTracks to avoid (already given recently):\n${excludeTracks.map((t) => `- ${t}`).join("\n")}`
      : "";

  const userPrompt = `${profileSummary}\n\nVariety guidance for this playlist: ${nudge}.${excludeBlock}\n\nBuild the playlist now.`;

  const res = await fetch(GROQ_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      temperature: 1.1,
      top_p: 0.95,
      max_tokens: 2000,
    }),
  });

  if (!res.ok) throw new Error(`Groq API error (${res.status}): ${await res.text()}`);

  const data = await res.json();
  let raw = data.choices?.[0]?.message?.content?.trim() || "";
  raw = raw.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  raw = raw.replace(/^```json\s*/i, "").replace(/```$/i, "").trim();

  try {
    return JSON.parse(raw);
  } catch {
    throw new Error("Could not parse playlist JSON from Groq response");
  }
}
