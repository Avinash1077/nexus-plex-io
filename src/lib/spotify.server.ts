// Spotify Web API — client credentials flow. Metadata only, no playback.

let cachedToken: { token: string; expiresAt: number } | null = null;

async function getToken(): Promise<string | null> {
  const id = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!id || !secret) return null;
  const now = Date.now();
  if (cachedToken && cachedToken.expiresAt > now + 30_000) return cachedToken.token;
  const basic = btoa(`${id}:${secret}`);
  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${basic}`,
      "content-type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  if (!res.ok) return null;
  const j = (await res.json()) as { access_token: string; expires_in: number };
  cachedToken = { token: j.access_token, expiresAt: now + j.expires_in * 1000 };
  return j.access_token;
}

export type SpotifyAlbum = {
  id: string;
  name: string;
  artist: string;
  image: string | null;
  url: string;
  releaseDate: string | null;
  totalTracks: number;
  tracks: Array<{
    id: string;
    name: string;
    artist: string;
    durationMs: number;
    previewUrl: string | null;
    url: string;
    trackNumber: number;
  }>;
};

export async function findSpotifySoundtrack(title: string, year?: number | string | null): Promise<SpotifyAlbum | null> {
  const token = await getToken();
  if (!token) return null;
  const yearPart = year ? ` ${year}` : "";
  const queries = [
    `${title} soundtrack${yearPart}`,
    `${title} original soundtrack`,
    `${title} score`,
  ];
  for (const q of queries) {
    const url = new URL("https://api.spotify.com/v1/search");
    url.searchParams.set("q", q);
    url.searchParams.set("type", "album");
    url.searchParams.set("limit", "5");
    const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) continue;
    const j = (await res.json()) as any;
    const albums = j.albums?.items ?? [];
    // Prefer titles that look like a soundtrack/score
    const scored = albums
      .map((a: any) => {
        const name = (a.name ?? "").toLowerCase();
        const t = title.toLowerCase();
        const hasKeyword =
          name.includes("soundtrack") ||
          name.includes("original motion picture") ||
          name.includes("original television") ||
          name.includes("score") ||
          name.includes("ost");
        const boost =
          (name.includes("soundtrack") ? 3 : 0) +
          (name.includes("original motion picture") ? 4 : 0) +
          (name.includes("original television") ? 4 : 0) +
          (name.includes("score") ? 2 : 0) +
          (name.includes(t) ? 2 : 0) +
          (hasKeyword && name.includes(t) ? 3 : 0);
        return { a, boost };
      })
      .sort((x: any, y: any) => y.boost - x.boost);
    const pick = scored[0]?.a;
    // Require both a soundtrack keyword AND the title to appear — avoids
    // matching unrelated albums that happen to share the film's name.
    if (!pick || scored[0].boost < 5) continue;
    const albumId = pick.id as string;
    const tracksRes = await fetch(`https://api.spotify.com/v1/albums/${albumId}/tracks?limit=50`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    const tracksJson = tracksRes.ok ? ((await tracksRes.json()) as any) : { items: [] };
    return {
      id: albumId,
      name: pick.name,
      artist: (pick.artists ?? []).map((a: any) => a.name).join(", "),
      image: pick.images?.[0]?.url ?? null,
      url: pick.external_urls?.spotify ?? `https://open.spotify.com/album/${albumId}`,
      releaseDate: pick.release_date ?? null,
      totalTracks: pick.total_tracks ?? tracksJson.items?.length ?? 0,
      tracks: (tracksJson.items ?? []).map((t: any) => ({
        id: t.id,
        name: t.name,
        artist: (t.artists ?? []).map((a: any) => a.name).join(", "),
        durationMs: t.duration_ms ?? 0,
        previewUrl: t.preview_url ?? null,
        url: t.external_urls?.spotify ?? `https://open.spotify.com/track/${t.id}`,
        trackNumber: t.track_number ?? 0,
      })),
    };
  }
  return null;
}