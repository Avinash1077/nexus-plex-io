import { createServerFn } from "@tanstack/react-start";

// -------- Home / discovery --------

export const getHome = createServerFn({ method: "GET" }).handler(async () => {
  const { tmdb } = await import("./tmdb.server");
  const { anilist, ANIME_CARD_FRAGMENT } = await import("./anilist.server");
  const { mapMovie, mapTv, mapAnime } = await import("./content.mappers");

  async function safeAnime(promise: Promise<any>, fallbackFilter: "bypopularity" | "airing" | "favorite") {
    try {
      return await promise;
    } catch (e) {
      console.warn("AniList failed, falling back to Jikan:", (e as Error).message);
      const { jikanTopAnime } = await import("./jikan.server");
      return jikanTopAnime(fallbackFilter);
    }
  }

  const [trending, popMovies, popTv, topRatedMovies, upcoming, popAnime, trendingAnime] = await Promise.all([
    tmdb<any>("/trending/all/week"),
    tmdb<any>("/movie/popular"),
    tmdb<any>("/tv/popular"),
    tmdb<any>("/movie/top_rated"),
    tmdb<any>("/movie/upcoming"),
    safeAnime(
      anilist<any>(`query { Page(perPage: 20) { media(type: ANIME, sort: POPULARITY_DESC) { ${ANIME_CARD_FRAGMENT} } } }`),
      "bypopularity",
    ),
    safeAnime(
      anilist<any>(`query { Page(perPage: 20) { media(type: ANIME, sort: TRENDING_DESC) { ${ANIME_CARD_FRAGMENT} } } }`),
      "airing",
    ),
  ]);

  const trendingCards = (trending.results ?? []).map((r: any) =>
    r.media_type === "tv" ? mapTv(r) : mapMovie(r),
  );

  return {
    trending: trendingCards,
    popularMovies: (popMovies.results ?? []).map(mapMovie),
    popularTv: (popTv.results ?? []).map(mapTv),
    topRated: (topRatedMovies.results ?? []).map(mapMovie),
    upcoming: (upcoming.results ?? []).map(mapMovie),
    popularAnime: (popAnime.Page?.media ?? []).map(mapAnime),
    trendingAnime: (trendingAnime.Page?.media ?? []).map(mapAnime),
  };
});

// -------- Search --------

export const search = createServerFn({ method: "GET" })
  .inputValidator((data: { q: string }) => data)
  .handler(async ({ data }) => {
    const q = (data.q ?? "").trim();
    if (!q) return { query: "", movies: [], tv: [], anime: [] };
    const { tmdb } = await import("./tmdb.server");
    const { anilist, ANIME_CARD_FRAGMENT } = await import("./anilist.server");
    const { mapMovie, mapTv, mapAnime } = await import("./content.mappers");

    const [multi, animeRes] = await Promise.all([
      tmdb<any>("/search/multi", { query: q, include_adult: "false" }),
      anilist<any>(`query ($q: String) { Page(perPage: 20) { media(type: ANIME, search: $q, sort: SEARCH_MATCH) { ${ANIME_CARD_FRAGMENT} } } }`, { q })
        .catch(async (e) => {
          console.warn("AniList search failed, falling back to Jikan:", e.message);
          const { jikanSearchAnime } = await import("./jikan.server");
          return jikanSearchAnime(q);
        }),
    ]);
    const movies = (multi.results ?? []).filter((r: any) => r.media_type === "movie").map(mapMovie);
    const tv = (multi.results ?? []).filter((r: any) => r.media_type === "tv").map(mapTv);
    const anime = (animeRes.Page?.media ?? []).map(mapAnime);
    return { query: q, movies, tv, anime };
  });

// -------- Movie details --------

export const getMovie = createServerFn({ method: "GET" })
  .inputValidator((data: { id: number }) => data)
  .handler(async ({ data }) => {
    const { tmdb, poster, backdrop } = await import("./tmdb.server");
    const { mapMovie } = await import("./content.mappers");
    const { findSoundtrack } = await import("./musicbrainz.server");

    const m = await tmdb<any>(`/movie/${data.id}`, {
      append_to_response: "credits,videos,recommendations,similar,release_dates",
    });
    const soundtrack = await findSoundtrack(m.title, m.release_date?.slice(0, 4));

    return {
      id: m.id,
      kind: "movie" as const,
      title: m.title,
      originalTitle: m.original_title,
      overview: m.overview,
      poster: poster(m.poster_path, "w500"),
      backdrop: backdrop(m.backdrop_path, "original"),
      rating: m.vote_average,
      voteCount: m.vote_count,
      runtime: m.runtime,
      releaseDate: m.release_date,
      status: m.status,
      language: m.original_language,
      genres: (m.genres ?? []).map((g: any) => g.name),
      studios: (m.production_companies ?? []).map((c: any) => ({ name: c.name, logo: c.logo_path ? `https://image.tmdb.org/t/p/w200${c.logo_path}` : null })),
      trailerKey:
        (m.videos?.results ?? []).find((v: any) => v.site === "YouTube" && v.type === "Trailer")?.key ??
        (m.videos?.results ?? []).find((v: any) => v.site === "YouTube")?.key ??
        null,
      cast: (m.credits?.cast ?? []).slice(0, 15).map((c: any) => ({
        id: c.id,
        name: c.name,
        character: c.character,
        profile: c.profile_path ? `https://image.tmdb.org/t/p/w200${c.profile_path}` : null,
      })),
      director:
        (m.credits?.crew ?? []).find((c: any) => c.job === "Director")?.name ?? null,
      similar: (m.similar?.results ?? []).slice(0, 12).map(mapMovie),
      recommendations: (m.recommendations?.results ?? []).slice(0, 12).map(mapMovie),
      soundtrack,
    };
  });

// -------- TV details --------

export const getTv = createServerFn({ method: "GET" })
  .inputValidator((data: { id: number }) => data)
  .handler(async ({ data }) => {
    const { tmdb, poster, backdrop } = await import("./tmdb.server");
    const { mapTv } = await import("./content.mappers");
    const { findSoundtrack } = await import("./musicbrainz.server");

    const t = await tmdb<any>(`/tv/${data.id}`, {
      append_to_response: "credits,videos,recommendations,similar,aggregate_credits",
    });
    const soundtrack = await findSoundtrack(t.name, t.first_air_date?.slice(0, 4));

    return {
      id: t.id,
      kind: "tv" as const,
      title: t.name,
      originalTitle: t.original_name,
      overview: t.overview,
      poster: poster(t.poster_path, "w500"),
      backdrop: backdrop(t.backdrop_path, "original"),
      rating: t.vote_average,
      voteCount: t.vote_count,
      episodeRuntime: t.episode_run_time?.[0] ?? null,
      firstAirDate: t.first_air_date,
      lastAirDate: t.last_air_date,
      status: t.status,
      inProduction: t.in_production,
      language: t.original_language,
      genres: (t.genres ?? []).map((g: any) => g.name),
      studios: (t.production_companies ?? []).map((c: any) => ({ name: c.name, logo: c.logo_path ? `https://image.tmdb.org/t/p/w200${c.logo_path}` : null })),
      networks: (t.networks ?? []).map((n: any) => ({ name: n.name, logo: n.logo_path ? `https://image.tmdb.org/t/p/w200${n.logo_path}` : null })),
      totalSeasons: t.number_of_seasons,
      totalEpisodes: t.number_of_episodes,
      seasons: (t.seasons ?? []).map((s: any) => ({
        id: s.id,
        seasonNumber: s.season_number,
        name: s.name,
        overview: s.overview,
        airDate: s.air_date,
        episodeCount: s.episode_count,
        poster: poster(s.poster_path, "w342"),
      })),
      trailerKey:
        (t.videos?.results ?? []).find((v: any) => v.site === "YouTube" && v.type === "Trailer")?.key ??
        (t.videos?.results ?? []).find((v: any) => v.site === "YouTube")?.key ??
        null,
      cast: (t.aggregate_credits?.cast ?? t.credits?.cast ?? []).slice(0, 15).map((c: any) => ({
        id: c.id,
        name: c.name,
        character: c.roles?.[0]?.character ?? c.character,
        profile: c.profile_path ? `https://image.tmdb.org/t/p/w200${c.profile_path}` : null,
      })),
      creators: (t.created_by ?? []).map((c: any) => c.name),
      similar: (t.similar?.results ?? []).slice(0, 12).map(mapTv),
      recommendations: (t.recommendations?.results ?? []).slice(0, 12).map(mapTv),
      soundtrack,
    };
  });

// -------- TV season episodes --------

export const getSeason = createServerFn({ method: "GET" })
  .inputValidator((data: { id: number; season: number }) => data)
  .handler(async ({ data }) => {
    const { tmdb } = await import("./tmdb.server");
    const s = await tmdb<any>(`/tv/${data.id}/season/${data.season}`);
    return {
      seasonNumber: s.season_number,
      name: s.name,
      overview: s.overview,
      episodes: (s.episodes ?? []).map((e: any) => ({
        id: e.id,
        episodeNumber: e.episode_number,
        name: e.name,
        overview: e.overview,
        airDate: e.air_date,
        runtime: e.runtime,
        rating: e.vote_average,
        still: e.still_path ? `https://image.tmdb.org/t/p/w500${e.still_path}` : null,
      })),
    };
  });

// -------- Anime details --------

export const getAnime = createServerFn({ method: "GET" })
  .inputValidator((data: { id: number }) => data)
  .handler(async ({ data }) => {
    const { anilist, ANIME_DETAILS_QUERY } = await import("./anilist.server");
    const { mapAnime } = await import("./content.mappers");
    const { findSoundtrack } = await import("./musicbrainz.server");

    let res: any;
    try {
      res = await anilist<any>(ANIME_DETAILS_QUERY, { id: data.id });
    } catch (e) {
      console.warn("AniList details failed, falling back to Jikan:", (e as Error).message);
      const { jikanAnimeDetails } = await import("./jikan.server");
      res = await jikanAnimeDetails(data.id);
    }
    const a = res.Media;

    // Themes from Jikan (MyAnimeList) — best-effort
    let openings: string[] = [];
    let endings: string[] = [];
    if (a.idMal) {
      try {
        const jk = await fetch(`https://api.jikan.moe/v4/anime/${a.idMal}/themes`, { headers: { accept: "application/json" } });
        if (jk.ok) {
          const j = (await jk.json()) as any;
          openings = j.data?.openings ?? [];
          endings = j.data?.endings ?? [];
        }
      } catch {
        /* ignore */
      }
    }

    const primaryTitle = a.title?.english || a.title?.romaji || a.title?.userPreferred;
    const soundtrack = await findSoundtrack(primaryTitle, a.seasonYear ?? null);

    const relations = (a.relations?.edges ?? [])
      .filter((e: any) => e.node?.type === "ANIME")
      .map((e: any) => ({ relation: e.relationType, ...mapAnime(e.node) }));
    const recommendations = (a.recommendations?.nodes ?? [])
      .map((n: any) => n.mediaRecommendation)
      .filter(Boolean)
      .map(mapAnime);

    return {
      id: a.id,
      kind: "anime" as const,
      titleEnglish: a.title?.english,
      titleRomaji: a.title?.romaji,
      titleNative: a.title?.native,
      title: primaryTitle,
      overview: (a.description ?? "").replace(/<[^>]*>/g, ""),
      poster: a.coverImage?.extraLarge || a.coverImage?.large || null,
      backdrop: a.bannerImage ?? null,
      accentColor: a.coverImage?.color ?? null,
      rating: a.averageScore != null ? a.averageScore / 10 : null,
      episodes: a.episodes,
      duration: a.duration,
      format: a.format,
      status: a.status,
      season: a.season,
      seasonYear: a.seasonYear,
      startDate: a.startDate,
      endDate: a.endDate,
      genres: a.genres ?? [],
      source: a.source,
      studios: (a.studios?.nodes ?? []).map((s: any) => s.name),
      trailer: a.trailer
        ? {
            site: a.trailer.site,
            id: a.trailer.id,
            url:
              a.trailer.site === "youtube"
                ? `https://www.youtube.com/watch?v=${a.trailer.id}`
                : a.trailer.site === "dailymotion"
                  ? `https://www.dailymotion.com/video/${a.trailer.id}`
                  : null,
          }
        : null,
      characters: (a.characters?.edges ?? []).map((e: any) => ({
        role: e.role,
        name: e.node?.name?.full,
        image: e.node?.image?.medium,
        voiceActor: e.voiceActors?.[0]
          ? { name: e.voiceActors[0].name?.full, image: e.voiceActors[0].image?.medium }
          : null,
      })),
      streamingEpisodes: a.streamingEpisodes ?? [],
      externalLinks: (a.externalLinks ?? []).map((l: any) => ({ site: l.site, url: l.url, type: l.type })),
      relations,
      recommendations,
      openings,
      endings,
      soundtrack,
    };
  });

// -------- Browse / filter --------

export type BrowseInput = {
  kind: "movie" | "tv" | "anime";
  genre?: string;
  year?: string;
  language?: string;
  minRating?: string;
  sort?: string;
  page?: number;
};

export const browse = createServerFn({ method: "GET" })
  .inputValidator((data: BrowseInput) => data)
  .handler(async ({ data }) => {
    const { tmdb } = await import("./tmdb.server");
    const { anilist, ANIME_CARD_FRAGMENT } = await import("./anilist.server");
    const { mapMovie, mapTv, mapAnime } = await import("./content.mappers");

    const page = data.page ?? 1;

    if (data.kind === "anime") {
      const vars: any = { page, perPage: 24, sort: data.sort === "rating" ? "SCORE_DESC" : data.sort === "date" ? "START_DATE_DESC" : "POPULARITY_DESC" };
      if (data.genre) vars.genre = data.genre;
      if (data.year) vars.seasonYear = Number(data.year);
      const res = await anilist<any>(
        `query ($page: Int, $perPage: Int, $sort: [MediaSort], $genre: String, $seasonYear: Int) {
          Page(page: $page, perPage: $perPage) {
            pageInfo { hasNextPage currentPage }
            media(type: ANIME, sort: $sort, genre: $genre, seasonYear: $seasonYear) { ${ANIME_CARD_FRAGMENT} }
          }
        }`,
        vars,
      );
      return {
        results: (res.Page?.media ?? []).map(mapAnime),
        hasMore: !!res.Page?.pageInfo?.hasNextPage,
        page,
      };
    }

    const sortMap: Record<string, string> = {
      popularity: "popularity.desc",
      rating: "vote_average.desc",
      date: data.kind === "tv" ? "first_air_date.desc" : "release_date.desc",
    };
    const params: Record<string, string | number> = {
      page,
      sort_by: sortMap[data.sort ?? "popularity"] ?? "popularity.desc",
      include_adult: "false",
      "vote_count.gte": 50,
    };
    if (data.genre) params.with_genres = data.genre;
    if (data.language) params.with_original_language = data.language;
    if (data.minRating) params["vote_average.gte"] = data.minRating;
    if (data.year) {
      if (data.kind === "movie") params.primary_release_year = data.year;
      else params.first_air_date_year = data.year;
    }
    const res = await tmdb<any>(`/discover/${data.kind}`, params);
    return {
      results: (res.results ?? []).map(data.kind === "movie" ? mapMovie : mapTv),
      hasMore: (res.page ?? 1) < (res.total_pages ?? 1),
      page,
    };
  });

// -------- Genre list (for filter dropdown) --------

export const getGenres = createServerFn({ method: "GET" })
  .inputValidator((data: { kind: "movie" | "tv" | "anime" }) => data)
  .handler(async ({ data }) => {
    if (data.kind === "anime") {
      const { anilist } = await import("./anilist.server");
      const res = await anilist<any>(`query { GenreCollection }`);
      return { genres: (res.GenreCollection ?? []).map((g: string) => ({ id: g, name: g })) };
    }
    const { tmdb } = await import("./tmdb.server");
    const res = await tmdb<any>(`/genre/${data.kind}/list`);
    return { genres: (res.genres ?? []).map((g: any) => ({ id: String(g.id), name: g.name })) };
  });