// This is the "simple ML" piece, in plain terms: not a trained model, but
// a per-user weighted preference vector (artist -> weight) that updates
// incrementally with every play (see supabase/schema.sql's
// bump_artist_affinity function) and decays over time. It's a legitimate,
// standard technique — closer to a lightweight recommender-system feature
// than a "neural net," and it's honest to call it that rather than
// overselling it.
export function buildProfileSummary({ quizAnswers, topArtists }) {
  const lines = [];

  if (quizAnswers) {
    lines.push(`Onboarding answers: ${JSON.stringify(quizAnswers)}`);
  }

  if (topArtists && topArtists.length > 0) {
    const list = topArtists
      .slice(0, 10)
      .map((a) => `${a.artist} (affinity ${a.weight.toFixed(1)})`)
      .join(", ");
    lines.push(
      `Listening behavior (learned from actual plays, higher affinity = played more recently/often): ${list}`
    );
  } else {
    lines.push("No listening history yet — this is a new listener, lean on the onboarding answers.");
  }

  return lines.join("\n");
}
