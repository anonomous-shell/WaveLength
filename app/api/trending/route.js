import { getTrendingMusic } from "../../../lib/youtube";
import { getIpFromRequest, getRegionFromIp } from "../../../lib/geo";
import { createClient } from "../../../lib/supabase/server";

export async function GET(req) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    let regionCode = "IN";
    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("country_code")
        .eq("id", user.id)
        .single();
      if (profile?.country_code) regionCode = profile.country_code;
    } else {
      // Fallback for the (unlikely, given middleware) case of no session —
      // guess from IP instead.
      const ip = getIpFromRequest(req);
      regionCode = await getRegionFromIp(ip);
    }

    const results = await getTrendingMusic(regionCode);
    return Response.json({ regionCode, results });
  } catch (err) {
    console.error(err);
    return Response.json({ error: err.message }, { status: 500 });
  }
}
