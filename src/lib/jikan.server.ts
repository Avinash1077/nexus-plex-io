// Jikan (MyAnimeList unofficial) — free, no auth. Rate-limited (~3 rps).
// Used as a fallback for AniList and shaped to look like AniList responses
// so downstream mappers (mapAnime) keep working unchanged.

const BASE = "https://api.jikan.moe/v4";

async function jk<T = any>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`Jikan ${res.status}`);
  return res.json() as Promise<T>;
}

function toAniListShape(a: any) {
  return {
    id: a.mal_id,
    idMal: a.mal_id,
    title: {
      romaji: a.title,
      english: a.title_english ?? a.title,
      native: a.title_japanese,
      userPreferred: a.title_english ?? a.title,
    },
    coverImage: {
      large: a.images?.jpg?.large_image_url ?? a.images?.jpg?.image_url ?? null,
      extraLarge: a.images?.jpg?.large_image_url ?? a.images?.jpg?.image_url ?? null,
      color: null,
    },
    bannerImage: null,
    format: a.type,
    episodes: a.episodes,
    averageScore: a.score != null ? Math.round(a.score * 10) : null,
    meanScore: a.score != null ? Math.round(a.score * 10) : null,
    popularity: a.popularity,
    seasonYear: a.year ?? (a.aired?.from ? new Date(a.aired.from).getFullYear() : null),
    season: a.season?.toUpperCase?.() ?? null,
    genres: (a.genres ?? []).map((g: any) => g.name),
    status: a.status,
    description: a.synopsis,
  };
}

export async function jikanTopAnime(filter: "bypopularity" | "airing" | "favorite" = "bypopularity") {
  const j = await jk<any>(`/top/anime?filter=${filter}&limit=20`);
  return { Page: { media: (j.data ?? []).map(toAniListShape) } };
}

export async function jikanSearchAnime(q: string) {
  const j = await jk<any>(`/anime?q=${encodeURIComponent(q)}&limit=20&sfw=true`);
  return { Page: { media: (j.data ?? []).map(toAniListShape) } };
}

export async function jikanAnimeDetails(id: number) {
  const [full, chars, recs] = await Promise.all([
    jk<any>(`/anime/${id}/full`).then((r) => r.data),
    jk<any>(`/anime/${id}/characters`).then((r) => r.data).catch(() => []),
    jk<any>(`/anime/${id}/recommendations`).then((r) => r.data).catch(() => []),
  ]);
  const base = toAniListShape(full);
  const characters = {
    edges: (chars ?? []).slice(0, 12).map((c: any) => ({
      role: c.role,
      node: { id: c.character?.mal_id, name: { full: c.character?.name }, image: { medium: c.character?.images?.jpg?.image_url } },
      voiceActors: (c.voice_actors ?? [])
        .filter((v: any) => v.language === "Japanese")
        .slice(0, 1)
        .map((v: any) => ({ id: v.person?.mal_id, name: { full: v.person?.name }, image: { medium: v.person?.images?.jpg?.image_url }, languageV2: "Japanese" })),
    })),
  };
  const recommendations = {
    nodes: (recs ?? []).slice(0, 12).map((r: any) => ({
      mediaRecommendation: {
        id: r.entry?.mal_id,
        type: "ANIME",
        format: "TV",
        title: { romaji: r.entry?.title, english: r.entry?.title, userPreferred: r.entry?.title },
        coverImage: { large: r.entry?.images?.jpg?.large_image_url ?? r.entry?.images?.jpg?.image_url, color: null },
        averageScore: null,
        seasonYear: null,
      },
    })),
  };
  return {
    Media: {
      ...base,
      duration: full.duration ? parseInt(String(full.duration).match(/(\d+)/)?.[1] ?? "0", 10) || null : null,
      startDate: full.aired?.from ? splitDate(full.aired.from) : null,
      endDate: full.aired?.to ? splitDate(full.aired.to) : null,
      source: full.source,
      studios: { nodes: (full.studios ?? []).map((s: any) => ({ id: s.mal_id, name: s.name })) },
      trailer: full.trailer?.youtube_id ? { id: full.trailer.youtube_id, site: "youtube", thumbnail: full.trailer.images?.medium_image_url } : null,
      characters,
      relations: { edges: [] },
      recommendations,
      streamingEpisodes: (full.streaming ?? []).map((s: any) => ({ title: s.name, thumbnail: null, url: s.url, site: s.name })),
      externalLinks: (full.external ?? []).map((e: any) => ({ id: 0, url: e.url, site: e.name, type: null })),
    },
  };
}

function splitDate(iso: string) {
  const d = new Date(iso);
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() };
}