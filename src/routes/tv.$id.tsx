import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { getTv, getSeason } from "@/lib/content.functions";
import { DetailShell, SectionHeading, CastGrid, CardGrid } from "@/components/detail-shell";
import { ContentCard } from "@/components/content-card";
import { Soundtrack } from "@/components/soundtrack";
import type { MediaCard } from "@/lib/content.types";

const q = (id: number) =>
  queryOptions({
    queryKey: ["tv", id],
    queryFn: () => getTv({ data: { id } }),
    staleTime: 10 * 60_000,
  });

export const Route = createFileRoute("/tv/$id")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(q(Number(params.id))),
  head: () => ({ meta: [{ title: "TV Series — Kaleido" }] }),
  component: TvPage,
  errorComponent: ({ error }) => <div className="p-24 text-center text-sm text-muted-foreground">{error.message}</div>,
});

function TvPage() {
  const { id } = Route.useParams();
  const { data: t } = useSuspenseQuery(q(Number(id)));
  const defaultSeason = t.seasons.find((s: any) => s.seasonNumber > 0)?.seasonNumber ?? t.seasons[0]?.seasonNumber ?? 1;
  const [season, setSeason] = useState<number>(defaultSeason);

  const runtime = t.episodeRuntime ? `${t.episodeRuntime}m / ep` : null;

  return (
    <DetailShell
      kind="tv"
      title={t.title}
      originalTitle={t.originalTitle}
      overview={t.overview}
      poster={t.poster}
      backdrop={t.backdrop}
      rating={t.rating}
      year={t.firstAirDate?.slice(0, 4)}
      runtime={runtime}
      language={t.language}
      genres={t.genres}
      status={t.status ? `${t.status}${t.inProduction ? " • Running" : ""}` : null}
      studios={t.networks.map((n: { name: string }) => n.name)}
      trailerHref={t.trailerKey ? `https://www.youtube.com/watch?v=${t.trailerKey}` : null}
      extraChips={
        <>
          <span>{t.totalSeasons} seasons</span>
          <span>{t.totalEpisodes} episodes</span>
        </>
      }
    >
      {t.trailerKey ? (
        <section className="mb-12">
          <SectionHeading>Trailer</SectionHeading>
          <div className="aspect-video w-full overflow-hidden rounded-2xl ring-1 ring-white/10">
            <iframe src={`https://www.youtube.com/embed/${t.trailerKey}`} title="Trailer" allowFullScreen className="h-full w-full" />
          </div>
        </section>
      ) : null}

      {t.seasons.length ? (
        <section className="mb-12">
          <SectionHeading>Episodes</SectionHeading>
          <div className="scrollbar-hide mb-4 flex gap-2 overflow-x-auto">
            {t.seasons
              .filter((s: any) => s.seasonNumber >= 0)
              .map((s: any) => (
                <button
                  key={s.id}
                  onClick={() => setSeason(s.seasonNumber)}
                  className={`shrink-0 rounded-full px-4 py-1.5 text-sm transition ${
                    season === s.seasonNumber ? "bg-primary text-primary-foreground" : "glass hover:bg-white/10"
                  }`}
                >
                  {s.name}
                </button>
              ))}
          </div>
          <EpisodeList tvId={Number(id)} season={season} />
        </section>
      ) : null}

      {t.cast.length ? (
        <section className="mb-12">
          <SectionHeading>Cast</SectionHeading>
          <CastGrid cast={t.cast} />
        </section>
      ) : null}

      <section className="mb-12">
        <SectionHeading>Soundtrack</SectionHeading>
        <Soundtrack data={t.soundtrack} />
      </section>

      {t.similar.length ? (
        <section className="mb-12">
          <SectionHeading>Similar Titles</SectionHeading>
          <CardGrid>{t.similar.map((c: MediaCard) => <ContentCard key={String(c.id)} card={c} />)}</CardGrid>
        </section>
      ) : null}
      {t.recommendations.length ? (
        <section>
          <SectionHeading>Recommendations</SectionHeading>
          <CardGrid>{t.recommendations.map((c: MediaCard) => <ContentCard key={String(c.id)} card={c} />)}</CardGrid>
        </section>
      ) : null}
    </DetailShell>
  );
}

function EpisodeList({ tvId, season }: { tvId: number; season: number }) {
  const { data, isLoading } = useQuery({
    queryKey: ["tv", tvId, "season", season],
    queryFn: () => getSeason({ data: { id: tvId, season } }),
    staleTime: 10 * 60_000,
  });
  if (isLoading || !data) {
    return <div className="h-64 animate-pulse rounded-2xl bg-muted/40" />;
  }
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {data.episodes.map((e: any) => (
        <div key={e.id} className="flex gap-3 rounded-xl glass p-3">
          <div className="aspect-video w-40 shrink-0 overflow-hidden rounded-lg bg-muted">
            {e.still ? <img src={e.still} alt="" className="h-full w-full object-cover" loading="lazy" /> : null}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">Ep {e.episodeNumber} · {e.airDate ?? "TBA"}{e.runtime ? ` · ${e.runtime}m` : ""}</p>
            <p className="line-clamp-1 font-semibold">{e.name}</p>
            {e.overview ? <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{e.overview}</p> : null}
          </div>
        </div>
      ))}
    </div>
  );
}