const BASE = "https://www.googleapis.com/youtube/v3";

function requireKey() {
  const key = process.env.YOUTUBE_API_KEY;
  if (!key) throw new Error("YOUTUBE_API_KEY is not set on the server");
  return key;
}

// General search, filtered to the Music category (id 10). Used for: the
// search page, resolving a Groq-suggested {title, artist} to a playable
// video, and resolving the hand-curated trending fallback list.
export async function searchMusic(query, maxResults = 12) {
  const key = requireKey();
  const url = `${BASE}/search?part=snippet&type=video&videoCategoryId=10&maxResults=${maxResults}&q=${encodeURIComponent(
    query
  )}&key=${key}`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`YouTube search error (${res.status}): ${await res.text()}`);
  const data = await res.json();

  return (data.items || []).map((item) => ({
    videoId: item.id.videoId,
    title: item.snippet.title,
    channelTitle: item.snippet.channelTitle,
    thumbnail: item.snippet.thumbnails?.medium?.url || null,
  }));
}

// Official regional trending chart, filtered to Music. This is the
// "trending in your country" section — no scraping, no unofficial data,
// just the Data API's chart=mostPopular with a regionCode. Not every
// region has a populated music-category trending chart, so this falls
// back to IN, then US, then an unfiltered regional chart before giving up.
export async function getTrendingMusic(regionCode = "IN", maxResults = 20) {
  const key = requireKey();

  async function fetchChart(region, withCategory) {
    const categoryParam = withCategory ? "&videoCategoryId=10" : "";
    const url = `${BASE}/videos?part=snippet&chart=mostPopular${categoryParam}&regionCode=${region}&maxResults=${maxResults}&key=${key}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`YouTube trending error (${res.status}): ${await res.text()}`);
    const data = await res.json();
    return (data.items || []).map((item) => ({
      videoId: item.id,
      title: item.snippet.title,
      channelTitle: item.snippet.channelTitle,
      thumbnail: item.snippet.thumbnails?.medium?.url || null,
    }));
  }

  for (const region of [regionCode, "IN", "US"]) {
    const results = await fetchChart(region, true);
    if (results.length > 0) return results;
  }
  // Last resort: unfiltered trending for the requested region, better than
  // an empty section.
  return fetchChart(regionCode, false);
}
