// AudD.io instead of Shazam: Shazam has no public, licensed REST API for
// third parties. AudD is a legitimate, documented, licensed service with a
// free tier.
const AUDD_URL = "https://api.audd.io/";

export async function recognizeAudioClip(audioBlob) {
  const token = process.env.AUDD_API_TOKEN;
  if (!token) throw new Error("AUDD_API_TOKEN is not set on the server");

  const form = new FormData();
  form.append("api_token", token);
  form.append("file", audioBlob, "clip.webm");
  form.append("return", "spotify,apple_music");

  const res = await fetch(AUDD_URL, { method: "POST", body: form });
  if (!res.ok) throw new Error(`AudD API error (${res.status}): ${await res.text()}`);
  const data = await res.json();
  if (data.status !== "success" || !data.result) return null;

  return {
    title: data.result.title,
    artist: data.result.artist,
    album: data.result.album,
    spotify: data.result.spotify?.external_urls?.spotify || null,
  };
}
