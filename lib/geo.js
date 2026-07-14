// ipapi.co's free tier needs no API key for reasonable traffic (1,000
// req/day). It's approximate — IP geolocation always is, and on localhost
// or behind certain proxies it can't resolve at all. Falls back to a
// default region so the trending section never just breaks.
const DEFAULT_REGION = "IN";

export async function getRegionFromIp(ip) {
  if (!ip || ip === "::1" || ip.startsWith("127.") || ip.startsWith("10.") || ip.startsWith("192.168.")) {
    return DEFAULT_REGION;
  }
  try {
    const res = await fetch(`https://ipapi.co/${ip}/country/`, {
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) return DEFAULT_REGION;
    const code = (await res.text()).trim();
    return /^[A-Z]{2}$/.test(code) ? code : DEFAULT_REGION;
  } catch {
    return DEFAULT_REGION;
  }
}

// Next.js doesn't give one reliable "client IP" field — it depends on the
// proxy in front of the app (Vercel, nginx, etc.), so check the standard
// headers in order of trustworthiness.
export function getIpFromRequest(req) {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") || null;
}
