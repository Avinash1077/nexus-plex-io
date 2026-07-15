import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Play, Info, Star } from "lucide-react";
import type { MediaCard } from "@/lib/content.types";
import { KindBadge } from "./kind-badge";

export function Hero({ items }: { items: MediaCard[] }) {
  const [i, setI] = useState(0);
  const slides = items.slice(0, 5);
  useEffect(() => {
    if (slides.length <= 1) return;
    const t = setInterval(() => setI((v) => (v + 1) % slides.length), 7000);
    return () => clearInterval(t);
  }, [slides.length]);

  if (slides.length === 0) {
    return <div className="h-[70vh] w-full animate-pulse bg-muted/40" />;
  }
  const c = slides[i];
  const to =
    c.kind === "movie"
      ? { to: "/movie/$id" as const, params: { id: String(c.id) } }
      : c.kind === "tv"
        ? { to: "/tv/$id" as const, params: { id: String(c.id) } }
        : { to: "/anime/$id" as const, params: { id: String(c.id) } };

  return (
    <section className="relative isolate h-[75vh] min-h-[520px] w-full overflow-hidden">
      {slides.map((s, idx) => (
        <img
          key={s.id}
          src={s.backdrop ?? s.poster ?? ""}
          alt=""
          aria-hidden
          className="absolute inset-0 h-full w-full object-cover transition-opacity duration-1000"
          style={{ opacity: idx === i ? 1 : 0 }}
        />
      ))}
      <div className="absolute inset-0" style={{ background: "var(--gradient-hero)" }} />
      <div className="absolute inset-0 bg-gradient-to-r from-background via-background/70 to-transparent" />
      <div className="relative z-10 flex h-full items-end pb-16">
        <div className="max-w-2xl space-y-4 px-4 md:px-8">
          <div className="flex items-center gap-2">
            <KindBadge kind={c.kind} />
            {c.rating ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-black/40 px-2 py-0.5 text-xs text-white backdrop-blur">
                <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                {c.rating.toFixed(1)}
              </span>
            ) : null}
            {c.year ? <span className="text-xs text-white/70">{c.year}</span> : null}
          </div>
          <h1 className="text-4xl font-black leading-tight tracking-tight text-white drop-shadow-lg md:text-6xl">
            {c.title}
          </h1>
          {c.overview ? (
            <p className="line-clamp-3 max-w-xl text-sm text-white/80 md:text-base">{c.overview}</p>
          ) : null}
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              {...to}
              className="inline-flex items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-black transition hover:scale-[1.03] hover:bg-white/90"
            >
              <Play className="h-4 w-4 fill-current" />
              Watch trailer
            </Link>
            <Link
              {...to}
              className="inline-flex items-center gap-2 rounded-full glass px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              <Info className="h-4 w-4" />
              More info
            </Link>
          </div>
        </div>
      </div>
      <div className="absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
        {slides.map((_, idx) => (
          <button
            key={idx}
            onClick={() => setI(idx)}
            aria-label={`Slide ${idx + 1}`}
            className={`h-1.5 rounded-full transition-all ${idx === i ? "w-8 bg-primary" : "w-4 bg-white/40"}`}
          />
        ))}
      </div>
    </section>
  );
}