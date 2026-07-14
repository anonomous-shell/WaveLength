import { createClient } from "../../../lib/supabase/server";
import { generatePlaylist } from "../../../lib/groq";
import { buildProfileSummary } from "../../../lib/taste";

export async function POST(req) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return Response.json({ error: "Not authenticated" }, { status: 401 });

    const { excludeTracks = [], moodText = "" } = await req.json().catch(() => ({}));

    const { data: profile } = await supabase
      .from("profiles")
      .select("quiz_answers")
      .eq("id", user.id)
      .single();

    const { data: topArtists } = await supabase
      .from("artist_affinity")
      .select("artist, weight")
      .eq("user_id", user.id)
      .order("weight", { ascending: false })
      .limit(10);

    const quizAnswers = moodText
      ? { ...(profile?.quiz_answers || {}), mood_text_right_now: moodText }
      : profile?.quiz_answers;

    const summary = buildProfileSummary({ quizAnswers, topArtists: topArtists || [] });
    const playlist = await generatePlaylist(summary, excludeTracks);

    return Response.json(playlist);
  } catch (err) {
    console.error(err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
