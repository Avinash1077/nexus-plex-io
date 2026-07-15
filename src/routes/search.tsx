import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { z } from "zod";
import { useState } from "react";
import { search } from "@/lib/content.functions";
import { ContentCard } from "@/components/content-card";
import type { MediaCard } from "@/lib/content.types";
import { Film, Tv, Sparkles, LayoutGrid } from "lucide-react";

const schema = z.object({ q: fallback(z.string(), "").default("") });

const searchQuery = (q: string) =>
  queryOptions({
    queryKey: ["search", q],
    queryFn: () => search({ data: { q } }),
    staleTime: 60_000,
  });

export const Route = createFileRoute("/search")({
  validateSearch: zodValidator(schema),
  loaderDeps: ({ search }) => ({ q: search.q }),
  loader: ({ context, deps }) => {
    if (deps.q) context.queryClient.ensureQueryData(searchQuery(deps.q));
  },
  head: () => ({
    meta: [
      { title: "Search — Kaleido" },
      { name: "description", content: "Search movies, TV, and anime across Kaleido." },
    ],
  }),
  component: SearchPage,
});

type Tab = "all" | "movies" | "tv" | "anime";

function SearchPage() {
  const { q } = Route.useSearch();
  const [tab, setTab] = useState<Tab>("all");
  return q ? <SearchResults q={q} tab={tab} setTab={setTab} /> : <EmptySearch />;
}

function EmptySearch() {
  return (
    <div className="mx-auto max-w-xl px-6 py-24 text-center">
      <h1 className="text-2xl font-bold">Search Kaleido</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Try the search bar above — movies, TV, anime, all in one place.
      </p>
    </div>
  );
}

function SearchResults({ q, tab, setTab }: { q: string; tab: Tab; setTab: (t: Tab) => void }) {
  const { data } = useSuspenseQuery(searchQuery(q));

  const groups: Array<{ id: Tab; label: string; icon: any; items: MediaCard[] }> = [
    { id: "movies", label: "Movies", icon: Film, items: data.movies },
    { id: "tv", label: "TV Series", icon: Tv, items: data.tv },
    { id: "anime", label: "Anime", icon: Sparkles, items: data.anime },
  ];
  const total = data.movies.length + data.tv.length + data.anime.length;

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-8 md:px-8">
      <h1 className="text-2xl font-bold md:text-3xl">
        Results for <span className="text-gradient">"{q}"</span>
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">{total} matches across movies, TV & anime</p>

      <div className="scrollbar-hide mt-6 flex gap-2 overflow-x-auto">
        <TabButton active={tab === "all"} onClick={() => setTab("all")} icon={LayoutGrid} label="All" count={total} />
        {groups.map((g) => (
          <TabButton
            key={g.id}
            active={tab === g.id}
            onClick={() => setTab(g.id)}
            icon={g.icon}
            label={g.label}
            count={g.items.length}
          />
        ))}
      </div>

      <div className="mt-8 space-y-12">
        {(tab === "all" ? groups : groups.filter((g) => g.id === tab)).map((g) => (
          <section key={g.id}>
            <div className="mb-4 flex items-center gap-2">
              <g.icon className="h-5 w-5 text-primary" />
              <h2 className="text-xl font-bold">{g.label}</h2>
              <span className="text-xs text-muted-foreground">{g.items.length}</span>
            </div>
            {g.items.length ? (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
                {g.items.map((c) => <ContentCard key={`${c.kind}-${c.id}`} card={c} />)}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No {g.label.toLowerCase()} found.</p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon: Icon,
  label,
  count,
}: {
  active: boolean;
  onClick: () => void;
  icon: any;
  label: string;
  count: number;
}) {
  return (
    <button
      onClick={onClick}
      className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition ${
        active ? "bg-primary text-primary-foreground" : "glass text-foreground hover:bg-white/10"
      }`}
    >
      <Icon className="h-4 w-4" />
      {label}
      <span className={`rounded-full px-1.5 text-xs ${active ? "bg-white/20" : "bg-white/10"}`}>{count}</span>
    </button>
  );
}