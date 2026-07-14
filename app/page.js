import { createClient } from "../lib/supabase/server";
import { redirect } from "next/navigation";
import { getTrendingMusic } from "../lib/youtube";
import { generatePlaylist } from "../lib/groq";
import { buildProfileSummary } from "../lib/taste";
import TrackRow from "../components/TrackRow";
import RecognizeButton from "../components/RecognizeButton";

export default async function Home() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!profile?.onboarding_complete) redirect("/onboarding");

  const { data: topArtists } = await supabase
    .from("artist_affinity")
    .select("artist, weight")
    .eq("user_id", user.id)
    .order("weight", { ascending: false })
    .limit(10);

  const { data: recentPlaysRaw } = await supabase
    .from("plays")
    .select("video_id, title, artist, played_at")
    .eq("user_id", user.id)
    .order("played_at", { ascending: false })
    .limit(50);

  // Dedupe by track, keep the most recent occurrence of each.
  const seen = new Set();
  const recentlyPlayed = [];
  for (const p of recentPlaysRaw || []) {
    if (seen.has(p.video_id)) continue;
    seen.add(p.video_id);
    recentlyPlayed.push({ videoId: p.video_id, title: p.title, artist: p.artist });
    if (recentlyPlayed.length >= 12) break;
  }

  const { data: onRepeat } = await supabase
    .from("track_play_counts")
    .select("video_id, title, artist, play_count")
    .eq("user_id", user.id)
    .gte("play_count", 3)
    .order("play_count", { ascending: false })
    .limit(12);

  // Trending and the personalized playlist both hit external APIs — run
  // them in parallel rather than one after the other.
  const [trending, forYou] = await Promise.all([
    getTrendingMusic(profile.country_code || "IN").catch(() => []),
    generatePlaylist(buildProfileSummary({ quizAnswers: profile.quiz_answers, topArtists: topArtists || [] })).catch(
      () => null
    ),
  ]);

  return (
    <div className="wrap">
      <p className="eyebrow">For {profile.display_name}</p>
      <h1 className="title" style={{ fontSize: 32 }}>
        {forYou?.playlist_title || "Your home feed"}
      </h1>
      {forYou?.taste_summary && <p className="lede">{forYou.taste_summary}</p>}

      <TrackRow
        title="For you"
        subtitle="Adapts as you listen"
        tracks={forYou?.tracks}
        emptyText="Generating your first picks failed — refresh to try again."
      />

      <TrackRow
        title="On repeat"
        subtitle="What you keep coming back to"
        tracks={onRepeat?.map((t) => ({ videoId: t.video_id, title: t.title, artist: t.artist }))}
        emptyText="Nothing on repeat yet — play a track a few times and it'll show up here."
      />

      <TrackRow
        title="Recently played"
        tracks={recentlyPlayed}
        emptyText="Nothing played yet this session."
      />

      <TrackRow
        title={`Trending in ${profile.country_code || "your region"}`}
        subtitle="Official YouTube trending chart"
        tracks={trending}
        emptyText="Couldn't load trending right now."
      />

      <RecognizeButton />
    </div>
  );
}
