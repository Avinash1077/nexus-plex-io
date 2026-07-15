import { createFileRoute, useNavigate, notFound } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery, useQuery } from "@tanstack/react-query";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { browse, getGenres, type BrowseInput } from "@/lib/content.functions";
import { ContentCard } from "@/components/content-card";
import type { MediaCard } from "@/lib/content.types";
import { Film, Tv, Sparkles } from "lucide-react";

const searchSchema = z.object({
  genre: fallback(z.string(), "").default(""),
  year: fallback(z.string(), "").default(""),
  language: fallback(z.string(), "").default(""),
  minRating: fallback(z.string(), "").default(""),
  sort: fallback(z.string(), "popularity").default("popularity"),
  page: fallback(z.number().int(), 1).default(1),
});

const KINDS = { movie: { label: "Movies", icon: Film }, tv: { label: "TV Series", icon: Tv }, anime: { label: "Anime", icon: Sparkles } } as const;
type Kind = keyof typeof KINDS;

const browseQ = (input: BrowseInput) =>
  queryOptions({
    queryKey: ["browse", input],
    queryFn: () => browse({ data: input }),
    staleTime: 60_000,
  });

const genresQ = (kind: Kind) =>
  queryOptions({ queryKey: ["genres", kind], queryFn: () => getGenres({ data: { kind } }), staleTime: 60 * 60_000 });

export const Route = createFileRoute("/browse/$kind")({
  validateSearch: zodValidator(searchSchema),
  loaderDeps: ({ search }) => search,
  loader: ({ context, params, deps }) => {
    if (!(params.kind in KINDS)) throw notFound();
    const kind = params.kind as Kind;
    context.queryClient.ensureQueryData(browseQ({ kind, ...deps }));
  },
  head: ({ params }) => ({
    meta: [
      { title: `Browse ${KINDS[params.kind as Kind]?.label ?? "Content"} — Kaleido` },
      { name: "description", content: `Discover ${KINDS[params.kind as Kind]?.label ?? "content"} with filters.` },
    ],
  }),
  component: BrowsePage,
  errorComponent: ({ error }) => <div className="p-24 text-center text-sm text-muted-foreground">{error.message}</div>,
  notFoundComponent: () => <div className="p-24 text-center text-sm text-muted-foreground">Unknown category.</div>,
});

const YEARS = Array.from({ length: 40 }, (_, i) => String(new Date().getFullYear() - i));
const LANGS = [
  ["en", "English"], ["ja", "Japanese"], ["ko", "Korean"], ["es", "Spanish"], ["fr", "French"],
  ["de", "German"], ["hi", "Hindi"], ["zh", "Chinese"], ["it", "Italian"], ["pt", "Portuguese"],
];
const RATINGS = ["9", "8", "7", "6", "5"];
const SORTS = [["popularity", "Popularity"], ["rating", "Rating"], ["date", "Release Date"]];

function BrowsePage() {
  const { kind: rawKind } = Route.useParams();
  const kind = rawKind as Kind;
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const meta = KINDS[kind];
  const Icon = meta.icon;

  const { data } = useSuspenseQuery(browseQ({ kind, ...search }));
  const { data: genresData } = useQuery(genresQ(kind));

  type SP = z.infer<typeof searchSchema>;
  const update = (patch: Partial<SP>) =>
    navigate({ search: (prev: SP) => ({ ...prev, ...patch, page: 1 }) });

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-8 md:px-8">
      <div className="mb-6 flex items-center gap-3">
        <div className="grid h-11 w-11 place-items-center rounded-xl glass"><Icon className="h-5 w-5" /></div>
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">Browse {meta.label}</h1>
          <p className="text-xs text-muted-foreground">Filter and discover</p>
        </div>
      </div>

      <div className="mb-8 flex flex-wrap gap-2">
        <Select label="Genre" value={search.genre} onChange={(v) => update({ genre: v })}
          options={[["", "All genres"], ...(genresData?.genres ?? []).map((g: { id: string; name: string }) => [g.id, g.name] as [string, string])]} />
        {kind !== "anime" && (
          <Select label="Language" value={search.language} onChange={(v) => update({ language: v })}
            options={[["", "Any language"], ...LANGS as Array<[string, string]>]} />
        )}
        <Select label="Year" value={search.year} onChange={(v) => update({ year: v })}
          options={[["", "Any year"], ...YEARS.map((y) => [y, y] as [string, string])]} />
        {kind !== "anime" && (
          <Select label="Min rating" value={search.minRating} onChange={(v) => update({ minRating: v })}
            options={[["", "Any rating"], ...RATINGS.map((r) => [r, `${r}+`] as [string, string])]} />
        )}
        <Select label="Sort" value={search.sort} onChange={(v) => update({ sort: v })}
          options={SORTS as Array<[string, string]>} />
      </div>

      {data.results.length ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {data.results.map((c: MediaCard) => <ContentCard key={String(c.id)} card={c} />)}
        </div>
      ) : (
        <div className="py-24 text-center text-sm text-muted-foreground">No results. Try adjusting filters.</div>
      )}

      <div className="mt-8 flex items-center justify-center gap-3">
        <button
          disabled={search.page <= 1}
          onClick={() => navigate({ search: (p: SP) => ({ ...p, page: Math.max(1, p.page - 1) }) })}
          className="rounded-full glass px-4 py-2 text-sm disabled:opacity-40"
        >
          Previous
        </button>
        <span className="text-sm text-muted-foreground">Page {search.page}</span>
        <button
          disabled={!data.hasMore}
          onClick={() => navigate({ search: (p: SP) => ({ ...p, page: p.page + 1 }) })}
          className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-40"
        >
          Next
        </button>
      </div>
    </div>
  );
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: Array<[string, string]> }) {
  return (
    <label className="flex flex-col gap-1 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-w-[10rem] rounded-lg glass px-3 py-2 text-sm outline-none ring-1 ring-white/10 focus:ring-primary"
      >
        {options.map(([v, l]) => (
          <option key={v} value={v} className="bg-background">{l}</option>
        ))}
      </select>
    </label>
  );
}