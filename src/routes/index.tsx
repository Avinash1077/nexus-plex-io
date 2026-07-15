import { createFileRoute } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { getHome } from "@/lib/content.functions";
import { Hero } from "@/components/hero";
import { Rail } from "@/components/rail";

const homeQuery = queryOptions({
  queryKey: ["home"],
  queryFn: () => getHome(),
  staleTime: 5 * 60_000,
});

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(homeQuery),
  component: Index,
  pendingComponent: HomePending,
  errorComponent: HomeError,
});

function Index() {
  const { data } = useSuspenseQuery(homeQuery);
  return (
    <div className="-mt-16 pb-16">
      <Hero items={data.trending} />
      <div className="space-y-2 pt-2">
        <Rail title="Trending this week" items={data.trending} />
        <Rail title="Popular Movies" items={data.popularMovies} />
        <Rail title="Popular TV Series" items={data.popularTv} />
        <Rail title="Trending Anime" items={data.trendingAnime} />
        <Rail title="Popular Anime" items={data.popularAnime} />
        <Rail title="Top Rated Movies" items={data.topRated} />
        <Rail title="Upcoming Releases" subtitle="Coming soon to theatres" items={data.upcoming} />
      </div>
    </div>
  );
}

function HomePending() {
  return (
    <div className="-mt-16">
      <div className="h-[75vh] w-full animate-pulse bg-muted/40" />
      <div className="space-y-8 p-8">
        <div className="h-6 w-48 animate-pulse rounded bg-muted/40" />
        <div className="h-64 w-full animate-pulse rounded bg-muted/40" />
      </div>
    </div>
  );
}

function HomeError({ error }: { error: Error }) {
  return (
    <div className="mx-auto max-w-lg px-6 py-24 text-center">
      <h1 className="text-2xl font-bold">Couldn't load the home feed</h1>
      <p className="mt-2 text-sm text-muted-foreground">{error.message}</p>
      <p className="mt-4 text-xs text-muted-foreground">Check that TMDB_API_KEY is set correctly.</p>
    </div>
  );
}
