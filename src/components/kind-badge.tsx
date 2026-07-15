import { Film, Tv, Sparkles } from "lucide-react";
import type { MediaKind } from "@/lib/content.types";
import { cn } from "@/lib/utils";

const map = {
  movie: { label: "Movie", Icon: Film, tone: "bg-primary/90 text-primary-foreground" },
  tv: { label: "TV", Icon: Tv, tone: "bg-accent/90 text-accent-foreground" },
  anime: { label: "Anime", Icon: Sparkles, tone: "bg-fuchsia-500/90 text-white" },
} as const;

export function KindBadge({ kind, className }: { kind: MediaKind; className?: string }) {
  const { label, Icon, tone } = map[kind];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider backdrop-blur-md",
        tone,
        className,
      )}
    >
      <Icon className="h-3 w-3" />
      {label}
    </span>
  );
}