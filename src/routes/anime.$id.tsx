import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getAnime } from "@/lib/content.functions";
import { DetailShell, SectionHeading, CardGrid } from "@/components/detail-shell";
import { ContentCard } from "@/components/content-card";
import { Soundtrack } from "@/components/soundtrack";
import type { MediaCard } from "@/lib/content.types";
import { ExternalLink } from "lucide-react";

const q = (id: number) =>
  queryOptions({
    queryKey: ["anime", id],
    queryFn: () => getAnime({ data: { id } }),
    staleTime: 10 * 60_000,
  });

export const Route = createFileRoute("/anime/$id")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(q(Number(params.id))),
  head: () => ({ meta: [{ title: "Anime — Kaleido" }] }),
  component: AnimePage,
  errorComponent: ({ error }) => <div className="p-24 text-center text-sm text-muted-foreground">{error.message}</div>,
});

function AnimePage() {
  const { id } = Route.useParams();
  const { data: a } = useSuspenseQuery(q(Number(id)));
  const runtime = a.duration ? `${a.duration}m / ep` : null;

  return (
    <DetailShell
      kind="anime"
      title={a.title}
      originalTitle={a.titleNative}
      overview={a.overview}
      poster={a.poster}
      backdrop={a.backdrop}
      rating={a.rating}
      year={a.seasonYear}
      runtime={runtime}
      genres={a.genres}
      status={a.status}
      studios={a.studios}
      accent={a.accentColor}
      trailerHref={a.trailer?.url ?? null}
      extraChips={
        <>
          {a.episodes ? <span>{a.episodes} episodes</span> : null}
          {a.format ? <span>{a.format}</span> : null}
          {a.source ? <span>Source: {a.source}</span> : null}
          {a.season ? <span>{a.season} {a.seasonYear ?? ""}</span> : null}
        </>
      }
    >
      <div className="mb-8 grid gap-2 rounded-2xl glass p-4 text-sm md:grid-cols-3">
        {a.titleEnglish ? <div><span className="text-muted-foreground">English:</span> {a.titleEnglish}</div> : null}
        {a.titleRomaji ? <div><span className="text-muted-foreground">Romaji:</span> {a.titleRomaji}</div> : null}
        {a.titleNative ? <div><span className="text-muted-foreground">Japanese:</span> {a.titleNative}</div> : null}
      </div>

      {a.trailer?.url ? (
        <section className="mb-12">
          <SectionHeading>Trailer</SectionHeading>
          <div className="aspect-video w-full overflow-hidden rounded-2xl ring-1 ring-white/10">
            <iframe src={`https://www.youtube.com/embed/${a.trailer.id}`} title="Trailer" allowFullScreen className="h-full w-full" />
          </div>
        </section>
      ) : null}

      {a.streamingEpisodes?.length ? (
        <section className="mb-12">
          <SectionHeading>Episodes</SectionHeading>
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {a.streamingEpisodes.slice(0, 30).map((e: any, i: number) => (
              <a key={i} href={e.url} target="_blank" rel="noopener noreferrer" className="group flex gap-3 rounded-xl glass p-3 transition hover:bg-white/5">
                <div className="aspect-video w-32 shrink-0 overflow-hidden rounded-lg bg-muted">
                  {e.thumbnail ? <img src={e.thumbnail} alt="" className="h-full w-full object-cover" loading="lazy" /> : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs text-muted-foreground">{e.site}</p>
                  <p className="line-clamp-2 text-sm font-medium group-hover:text-primary">{e.title}</p>
                </div>
              </a>
            ))}
          </div>
        </section>
      ) : null}

      {a.characters?.length ? (
        <section className="mb-12">
          <SectionHeading>Characters & Voice Actors</SectionHeading>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {a.characters.map((c: any, i: number) => (
              <div key={i} className="flex items-center gap-3 rounded-xl glass p-3">
                <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full bg-muted ring-1 ring-white/10">
                  {c.image ? <img src={c.image} alt="" className="h-full w-full object-cover" /> : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-sm font-medium">{c.name}</p>
                  <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{c.role}</p>
                </div>
                {c.voiceActor ? (
                  <div className="flex items-center gap-2 border-l border-white/10 pl-3">
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-muted">
                      {c.voiceActor.image ? <img src={c.voiceActor.image} alt="" className="h-full w-full object-cover" /> : null}
                    </div>
                    <div className="min-w-0">
                      <p className="line-clamp-1 text-xs font-medium">{c.voiceActor.name}</p>
                      <p className="text-[10px] text-muted-foreground">JP VA</p>
                    </div>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {(a.openings?.length || a.endings?.length) ? (
        <section className="mb-12 grid gap-6 md:grid-cols-2">
          {a.openings?.length ? (
            <div className="rounded-2xl glass p-5">
              <p className="mb-3 text-xs uppercase tracking-widest text-muted-foreground">Openings</p>
              <ul className="space-y-2 text-sm">{a.openings.map((s: string, i: number) => <li key={i}>{s}</li>)}</ul>
            </div>
          ) : null}
          {a.endings?.length ? (
            <div className="rounded-2xl glass p-5">
              <p className="mb-3 text-xs uppercase tracking-widest text-muted-foreground">Endings</p>
              <ul className="space-y-2 text-sm">{a.endings.map((s: string, i: number) => <li key={i}>{s}</li>)}</ul>
            </div>
          ) : null}
        </section>
      ) : null}

      <section className="mb-12">
        <SectionHeading>Soundtrack</SectionHeading>
        <Soundtrack data={a.soundtrack} />
      </section>

      {a.externalLinks?.length ? (
        <section className="mb-12">
          <SectionHeading>External Links</SectionHeading>
          <div className="flex flex-wrap gap-2">
            {a.externalLinks.map((l: any, i: number) => (
              <a key={i} href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full glass px-3 py-1.5 text-xs transition hover:bg-white/10">
                {l.site} <ExternalLink className="h-3 w-3" />
              </a>
            ))}
          </div>
        </section>
      ) : null}

      {a.relations?.length ? (
        <section className="mb-12">
          <SectionHeading>Related</SectionHeading>
          <CardGrid>{a.relations.map((c: MediaCard & { relation: string }) => <ContentCard key={String(c.id)} card={c} />)}</CardGrid>
        </section>
      ) : null}
      {a.recommendations?.length ? (
        <section>
          <SectionHeading>Recommendations</SectionHeading>
          <CardGrid>{a.recommendations.map((c: MediaCard) => <ContentCard key={String(c.id)} card={c} />)}</CardGrid>
        </section>
      ) : null}
    </DetailShell>
  );
}