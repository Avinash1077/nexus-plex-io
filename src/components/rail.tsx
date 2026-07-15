import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ContentCard, ContentCardSkeleton } from "./content-card";
import type { MediaCard } from "@/lib/content.types";

export function Rail({ title, items, subtitle }: { title: string; subtitle?: string; items: MediaCard[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const scroll = (dir: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    el.scrollBy({ left: dir * el.clientWidth * 0.9, behavior: "smooth" });
  };
  return (
    <section className="group/rail relative py-6">
      <div className="mb-3 flex items-end justify-between gap-4 px-4 md:px-8">
        <div>
          <h2 className="text-xl font-bold tracking-tight md:text-2xl">{title}</h2>
          {subtitle ? <p className="text-xs text-muted-foreground">{subtitle}</p> : null}
        </div>
        <div className="hidden gap-2 md:flex">
          <button
            onClick={() => scroll(-1)}
            aria-label="Scroll left"
            className="rounded-full glass p-2 opacity-0 transition group-hover/rail:opacity-100 hover:bg-primary hover:text-primary-foreground"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => scroll(1)}
            aria-label="Scroll right"
            className="rounded-full glass p-2 opacity-0 transition group-hover/rail:opacity-100 hover:bg-primary hover:text-primary-foreground"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div
        ref={ref}
        className="scrollbar-hide flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-4 pb-2 md:px-8"
      >
        {items.length === 0
          ? Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="w-[42vw] shrink-0 snap-start sm:w-52 md:w-56">
                <ContentCardSkeleton />
              </div>
            ))
          : items.map((card) => (
              <div key={`${card.kind}-${card.id}`} className="w-[42vw] shrink-0 snap-start sm:w-52 md:w-56">
                <ContentCard card={card} />
              </div>
            ))}
      </div>
    </section>
  );
}