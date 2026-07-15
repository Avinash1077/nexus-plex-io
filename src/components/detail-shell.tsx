import type { ReactNode } from "react";
import { Star, Calendar, Clock, Globe, Tag } from "lucide-react";
import { KindBadge } from "./kind-badge";
import type { MediaKind } from "@/lib/content.types";

type Props = {
  kind: MediaKind;
  title: string;
  originalTitle?: string | null;
  overview?: string | null;
  poster: string | null;
  backdrop: string | null;
  rating?: number | null;
  year?: string | number | null;
  runtime?: string | null;
  language?: string | null;
  genres?: string[];
  status?: string | null;
  studios?: string[];
  accent?: string | null;
  trailerHref?: string | null;
  extraChips?: ReactNode;
  children?: ReactNode;
};

export function DetailShell(p: Props) {
  return (
    <div className="-mt-16">
      <div className="relative isolate min-h-[80vh] w-full overflow-hidden">
        {p.backdrop ? (
          <img src={p.backdrop} alt="" aria-hidden className="absolute inset-0 h-full w-full object-cover opacity-60" />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 to-accent/10" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/85 to-background/20" />
        <div className="relative z-10 mx-auto max-w-[1400px] px-4 pb-12 pt-32 md:px-8">
          <div className="grid gap-8 md:grid-cols-[240px_1fr] lg:grid-cols-[300px_1fr]">
            <div className="mx-auto w-40 shrink-0 overflow-hidden rounded-2xl shadow-2xl ring-1 ring-white/10 md:mx-0 md:w-full">
              {p.poster ? (
                <img src={p.poster} alt={p.title} className="aspect-[2/3] w-full object-cover" />
              ) : (
                <div className="aspect-[2/3] w-full bg-muted" />
              )}
            </div>
            <div className="min-w-0 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <KindBadge kind={p.kind} />
                {p.status ? (
                  <span className="rounded-full glass px-2.5 py-0.5 text-[11px] uppercase tracking-wider">{p.status}</span>
                ) : null}
              </div>
              <h1
                className="text-3xl font-black leading-tight tracking-tight md:text-5xl"
                style={p.accent ? { color: p.accent } : undefined}
              >
                {p.title}
              </h1>
              {p.originalTitle && p.originalTitle !== p.title ? (
                <p className="text-sm text-muted-foreground">{p.originalTitle}</p>
              ) : null}
              <div className="flex flex-wrap gap-x-4 gap-y-2 text-sm text-muted-foreground">
                {p.rating ? (
                  <span className="inline-flex items-center gap-1 text-yellow-400">
                    <Star className="h-4 w-4 fill-yellow-400" /> {p.rating.toFixed(1)}
                  </span>
                ) : null}
                {p.year ? (
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-4 w-4" /> {p.year}
                  </span>
                ) : null}
                {p.runtime ? (
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-4 w-4" /> {p.runtime}
                  </span>
                ) : null}
                {p.language ? (
                  <span className="inline-flex items-center gap-1 uppercase">
                    <Globe className="h-4 w-4" /> {p.language}
                  </span>
                ) : null}
                {p.extraChips}
              </div>
              {p.genres?.length ? (
                <div className="flex flex-wrap gap-2">
                  {p.genres.map((g) => (
                    <span key={g} className="inline-flex items-center gap-1 rounded-full glass px-3 py-1 text-xs">
                      <Tag className="h-3 w-3" /> {g}
                    </span>
                  ))}
                </div>
              ) : null}
              {p.overview ? <p className="max-w-3xl text-base leading-relaxed text-foreground/90">{p.overview}</p> : null}
              {p.studios?.length ? (
                <p className="text-xs text-muted-foreground">Studio: {p.studios.join(", ")}</p>
              ) : null}
              {p.trailerHref ? (
                <a
                  href={p.trailerHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
                >
                  Watch trailer
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-[1400px] px-4 pb-16 md:px-8">{p.children}</div>
    </div>
  );
}

export function SectionHeading({ children }: { children: ReactNode }) {
  return <h2 className="mb-4 text-xl font-bold tracking-tight md:text-2xl">{children}</h2>;
}

export function CastGrid({
  cast,
}: {
  cast: Array<{ id?: string | number; name: string; character?: string | null; profile?: string | null }>;
}) {
  if (!cast.length) return null;
  return (
    <div className="scrollbar-hide -mx-1 flex gap-4 overflow-x-auto pb-2">
      {cast.map((c, i) => (
        <div key={c.id ?? i} className="w-32 shrink-0 text-center">
          <div className="mx-auto aspect-square w-24 overflow-hidden rounded-full bg-muted ring-1 ring-white/10">
            {c.profile ? (
              <img src={c.profile} alt={c.name} className="h-full w-full object-cover" loading="lazy" />
            ) : null}
          </div>
          <p className="mt-2 line-clamp-1 text-sm font-medium">{c.name}</p>
          {c.character ? <p className="line-clamp-2 text-xs text-muted-foreground">{c.character}</p> : null}
        </div>
      ))}
    </div>
  );
}

export function CardGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">{children}</div>
  );
}