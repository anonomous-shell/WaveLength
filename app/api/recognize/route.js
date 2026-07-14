import { recognizeAudioClip } from "../../../lib/audd";

export async function POST(req) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!file) return Response.json({ error: "No audio file provided" }, { status: 400 });

    const result = await recognizeAudioClip(file);
    return Response.json({ result });
  } catch (err) {
    console.error(err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
