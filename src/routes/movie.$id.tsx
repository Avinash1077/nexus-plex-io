import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getMovie } from "@/lib/content.functions";
import { DetailShell, SectionHeading, CastGrid, CardGrid } from "@/components/detail-shell";
import { ContentCard } from "@/components/content-card";
import { Soundtrack } from "@/components/soundtrack";
import type { MediaCard } from "@/lib/content.types";

const q = (id: number) =>
  queryOptions({
    queryKey: ["movie", id],
    queryFn: () => getMovie({ data: { id } }),
    staleTime: 10 * 60_000,
  });

export const Route = createFileRoute("/movie/$id")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(q(Number(params.id))),
  head: () => ({ meta: [{ title: "Movie — Kaleido" }] }),
  component: MoviePage,
  errorComponent: ({ error }) => <div className="p-24 text-center text-sm text-muted-foreground">{error.message}</div>,
});

function MoviePage() {
  const { id } = Route.useParams();
  const { data: m } = useSuspenseQuery(q(Number(id)));
  const runtime = m.runtime ? `${Math.floor(m.runtime / 60)}h ${m.runtime % 60}m` : null;
  return (
    <DetailShell
      kind="movie"
      title={m.title}
      originalTitle={m.originalTitle}
      overview={m.overview}
      poster={m.poster}
      backdrop={m.backdrop}
      rating={m.rating}
      year={m.releaseDate?.slice(0, 4)}
      runtime={runtime}
      language={m.language}
      genres={m.genres}
      status={m.status}
      studios={m.studios.map((s: { name: string }) => s.name)}
      trailerHref={m.trailerKey ? `https://www.youtube.com/watch?v=${m.trailerKey}` : null}
      extraChips={m.director ? <span>Directed by {m.director}</span> : null}
    >
      {m.trailerKey ? (
        <section className="mb-12">
          <SectionHeading>Trailer</SectionHeading>
          <div className="aspect-video w-full overflow-hidden rounded-2xl ring-1 ring-white/10">
            <iframe
              src={`https://www.youtube.com/embed/${m.trailerKey}`}
              title="Trailer"
              allowFullScreen
              className="h-full w-full"
            />
          </div>
        </section>
      ) : null}
      {m.cast.length ? (
        <section className="mb-12">
          <SectionHeading>Cast</SectionHeading>
          <CastGrid cast={m.cast} />
        </section>
      ) : null}
      <section className="mb-12">
        <SectionHeading>Soundtrack</SectionHeading>
        <Soundtrack data={m.soundtrack} />
      </section>
      {m.similar.length ? (
        <section className="mb-12">
          <SectionHeading>Similar Titles</SectionHeading>
          <CardGrid>{m.similar.map((c: MediaCard) => <ContentCard key={String(c.id)} card={c} />)}</CardGrid>
        </section>
      ) : null}
      {m.recommendations.length ? (
        <section>
          <SectionHeading>Recommendations</SectionHeading>
          <CardGrid>{m.recommendations.map((c: MediaCard) => <ContentCard key={String(c.id)} card={c} />)}</CardGrid>
        </section>
      ) : null}
    </DetailShell>
  );
}