export type MediaKind = "movie" | "tv" | "anime";

export type MediaCard = {
  id: string | number;
  kind: MediaKind;
  title: string;
  originalTitle?: string;
  poster: string | null;
  backdrop: string | null;
  year?: number | string | null;
  rating?: number | null;
  overview?: string;
  genres?: string[];
  accentColor?: string | null;
};

export type SearchGroups = {
  query: string;
  movies: MediaCard[];
  tv: MediaCard[];
  anime: MediaCard[];
};