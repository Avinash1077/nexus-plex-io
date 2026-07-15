import { Link } from "@tanstack/react-router";
import { Star } from "lucide-react";
import type { MediaCard } from "@/lib/content.types";
import { KindBadge } from "./kind-badge";
import { cn } from "@/lib/utils";

function href(card: MediaCard) {
  if (card.kind === "movie") return { to: "/movie/$id" as const, params: { id: String(card.id) } };
  if (card.kind === "tv") return { to: "/tv/$id" as const, params: { id: String(card.id) } };
  return { to: "/anime/$id" as const, params: { id: String(card.id) } };
}

export function ContentCard({ card, className }: { card: MediaCard; className?: string }) {
  const target = href(card);
  return (
    <Link
      {...target}
      className={cn(
        "group relative block overflow-hidden rounded-xl bg-muted/40 hover-lift focus:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        className,
      )}
      style={card.accentColor ? { boxShadow: `0 0 0 1px ${card.accentColor}22` } : undefined}
    >
      <div className="aspect-[2/3] w-full overflow-hidden bg-muted">
        {card.poster ? (
          <img
            src={card.poster}
            alt={card.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-muted to-secondary text-xs text-muted-foreground">
            No image
          </div>
        )}
      </div>
      <div className="absolute left-2 top-2">
        <KindBadge kind={card.kind} />
      </div>
      {card.rating ? (
        <div className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-white backdrop-blur-md">
          <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
          {card.rating.toFixed(1)}
        </div>
      ) : null}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-2 bg-gradient-to-t from-black/95 via-black/70 to-transparent p-3 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
        <p className="line-clamp-1 text-sm font-semibold text-white">{card.title}</p>
        {card.year ? <p className="text-[11px] text-white/70">{card.year}</p> : null}
      </div>
      <div className="p-2">
        <p className="line-clamp-1 text-sm font-medium text-foreground group-hover:text-primary">{card.title}</p>
        <p className="text-xs text-muted-foreground">{card.year ?? ""}</p>
      </div>
    </Link>
  );
}

export function ContentCardSkeleton() {
  return (
    <div className="animate-pulse">
      <div className="aspect-[2/3] w-full rounded-xl bg-muted/60" />
      <div className="mt-2 h-4 w-3/4 rounded bg-muted/60" />
      <div className="mt-1 h-3 w-1/3 rounded bg-muted/40" />
    </div>
  );
}