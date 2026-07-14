import { searchMusic } from "../../../lib/youtube";

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const q = searchParams.get("q");
    const maxResults = Number(searchParams.get("maxResults")) || 12;
    if (!q) return Response.json({ error: "q is required" }, { status: 400 });

    const results = await searchMusic(q, maxResults);
    return Response.json({ results });
  } catch (err) {
    console.error(err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
