import { createClient } from "../../../lib/supabase/server";

export async function POST(req) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return Response.json({ error: "Not authenticated" }, { status: 401 });

    const { videoId, title, artist } = await req.json();
    if (!videoId || !title || !artist) {
      return Response.json({ error: "videoId, title, and artist are required" }, { status: 400 });
    }

    const { error: insertError } = await supabase
      .from("plays")
      .insert({ user_id: user.id, video_id: videoId, title, artist });
    if (insertError) throw insertError;

    // Runs server-side in Postgres (see supabase/schema.sql) so concurrent
    // plays from the same user can't race each other's read-modify-write.
    const { error: rpcError } = await supabase.rpc("bump_artist_affinity", {
      p_user_id: user.id,
      p_artist: artist,
    });
    if (rpcError) throw rpcError;

    return Response.json({ ok: true });
  } catch (err) {
    console.error(err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
