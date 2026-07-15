import { backdrop, poster } from "./tmdb.server";
import type { MediaCard } from "./content.types";

export function mapMovie(m: any): MediaCard {
  return {
    id: m.id,
    kind: "movie",
    title: m.title ?? m.name ?? "Untitled",
    originalTitle: m.original_title ?? m.original_name,
    poster: poster(m.poster_path),
    backdrop: backdrop(m.backdrop_path),
    year: m.release_date ? String(m.release_date).slice(0, 4) : null,
    rating: m.vote_average ?? null,
    overview: m.overview ?? "",
  };
}

export function mapTv(m: any): MediaCard {
  return {
    id: m.id,
    kind: "tv",
    title: m.name ?? m.title ?? "Untitled",
    originalTitle: m.original_name,
    poster: poster(m.poster_path),
    backdrop: backdrop(m.backdrop_path),
    year: m.first_air_date ? String(m.first_air_date).slice(0, 4) : null,
    rating: m.vote_average ?? null,
    overview: m.overview ?? "",
  };
}

export function mapAnime(a: any): MediaCard {
  return {
    id: a.id,
    kind: "anime",
    title: a.title?.english || a.title?.romaji || a.title?.userPreferred || "Untitled",
    originalTitle: a.title?.native,
    poster: a.coverImage?.extraLarge || a.coverImage?.large || null,
    backdrop: a.bannerImage ?? null,
    year: a.seasonYear ?? null,
    rating: a.averageScore != null ? a.averageScore / 10 : null,
    overview: (a.description ?? "").replace(/<[^>]*>/g, ""),
    genres: a.genres ?? [],
    accentColor: a.coverImage?.color ?? null,
  };
}