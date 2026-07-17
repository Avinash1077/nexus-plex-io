// iTunes Search API — no auth. Returns 30s preview URLs (m4a) for tracks.
// Used as a fallback when Spotify's preview_url is null (common in 2024+).

type ItunesTrack = {
  trackId: number;
  trackName: string;
  artistName: string;
  collectionName?: string;
  previewUrl?: string;
  trackTimeMillis?: number;
  trackViewUrl?: string;
};

function norm(s: string) {
  return s
    .toLowerCase()
    .replace(/\(.*?\)|\[.*?\]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

export async function findItunesPreview(
  trackTitle: string,
  artist?: string,
): Promise<{ previewUrl: string; trackUrl?: string } | null> {
  const term = [trackTitle, artist].filter(Boolean).join(" ").trim();
  if (!term) return null;
  const url = new URL("https://itunes.apple.com/search");
  url.searchParams.set("term", term);
  url.searchParams.set("entity", "song");
  url.searchParams.set("limit", "10");
  try {
    const res = await fetch(url, { headers: { accept: "application/json" } });
    if (!res.ok) return null;
    const j = (await res.json()) as { results?: ItunesTrack[] };
    const results = j.results ?? [];
    if (!results.length) return null;
    const wantTitle = norm(trackTitle);
    const wantArtist = artist ? norm(artist) : "";
    // Score candidates
    const scored = results
      .filter((r) => r.previewUrl)
      .map((r) => {
        const t = norm(r.trackName ?? "");
        const a = norm(r.artistName ?? "");
        let score = 0;
        if (t === wantTitle) score += 5;
        else if (t.includes(wantTitle) || wantTitle.includes(t)) score += 2;
        if (wantArtist && (a === wantArtist || a.includes(wantArtist) || wantArtist.includes(a))) score += 3;
        return { r, score };
      })
      .sort((x, y) => y.score - x.score);
    const best = scored[0];
    if (!best || best.score < 2) return null;
    return { previewUrl: best.r.previewUrl!, trackUrl: best.r.trackViewUrl };
  } catch {
    return null;
  }
}

export async function fillPreviews<T extends { title: string; artist?: string; previewUrl?: string | null }>(
  tracks: T[],
  fallbackArtist?: string,
  maxLookups = 25,
): Promise<T[]> {
  const out = [...tracks];
  const targets: number[] = [];
  for (let i = 0; i < out.length && targets.length < maxLookups; i++) {
    if (!out[i].previewUrl) targets.push(i);
  }
  await Promise.all(
    targets.map(async (i) => {
      const hit = await findItunesPreview(out[i].title, out[i].artist || fallbackArtist);
      if (hit) out[i] = { ...out[i], previewUrl: hit.previewUrl };
    }),
  );
  return out;
}