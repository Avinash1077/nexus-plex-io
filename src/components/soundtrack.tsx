import { Music, ExternalLink, Play, Pause } from "lucide-react";
import { useRef, useState, useEffect } from "react";

type Track = { title: string; length: number | null; artist?: string; number?: string; previewUrl?: string | null; spotifyUrl?: string };

type Props = {
  data: {
    found: boolean;
    albumName?: string;
    artist?: string;
    composer?: string;
    coverArtUrl?: string | null;
    trackCount?: number;
    tracks?: Track[];
    links: { spotify: string; appleMusic: string; youtubeMusic: string };
  };
};

function fmt(ms: number | null) {
  if (!ms) return "";
  const s = Math.round(ms / 1000);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, "0")}`;
}

export function Soundtrack({ data }: Props) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playingIdx, setPlayingIdx] = useState<number | null>(null);

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, []);

  function toggle(idx: number, url: string) {
    if (playingIdx === idx && audioRef.current) {
      audioRef.current.pause();
      setPlayingIdx(null);
      return;
    }
    if (audioRef.current) {
      audioRef.current.pause();
    }
    const a = new Audio(url);
    a.volume = 0.8;
    a.onended = () => setPlayingIdx(null);
    a.onpause = () => {
      // Only clear if this is still the active audio
      if (audioRef.current === a && a.ended === false && a.currentTime > 0) {
        // paused mid-way; keep playingIdx state managed by explicit toggle
      }
    };
    audioRef.current = a;
    a.play().catch(() => setPlayingIdx(null));
    setPlayingIdx(idx);
  }

  const previewCount = (data.tracks ?? []).filter((t) => t.previewUrl).length;

  return (
    <div className="rounded-3xl glass p-6 md:p-8">
      <div className="grid gap-6 md:grid-cols-[220px_1fr]">
        <div className="mx-auto w-40 shrink-0 md:mx-0 md:w-full">
          <div className="aspect-square w-full overflow-hidden rounded-2xl bg-muted ring-1 ring-white/10">
            {data.coverArtUrl ? (
              <img src={data.coverArtUrl} alt={data.albumName ?? "Soundtrack cover"} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center">
                <Music className="h-12 w-12 text-muted-foreground" />
              </div>
            )}
          </div>
        </div>
        <div className="min-w-0">
          {data.found ? (
            <>
              <p className="text-xs uppercase tracking-widest text-muted-foreground">Soundtrack</p>
              <h3 className="mt-1 text-2xl font-bold">{data.albumName}</h3>
              {data.composer ? <p className="mt-1 text-sm text-muted-foreground">Composer: {data.composer}</p> : null}
              {data.artist && data.artist !== data.composer ? (
                <p className="text-sm text-muted-foreground">Artist: {data.artist}</p>
              ) : null}
            </>
          ) : (
            <>
              <p className="text-xs uppercase tracking-widest text-muted-foreground">Soundtrack</p>
              <h3 className="mt-1 text-2xl font-bold">No album metadata found</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                Search on your favourite music service to find the soundtrack.
              </p>
            </>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={data.links.spotify} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-[#1DB954] px-3 py-1.5 text-xs font-semibold text-black transition hover:opacity-90">
              Spotify <ExternalLink className="h-3 w-3" />
            </a>
            <a href={data.links.appleMusic} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-black transition hover:opacity-90">
              Apple Music <ExternalLink className="h-3 w-3" />
            </a>
            <a href={data.links.youtubeMusic} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-90">
              YouTube Music <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </div>

      {data.tracks?.length ? (
        <div className="mt-8">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Tracklist ({data.tracks.length})</p>
            {previewCount > 0 ? (
              <p className="text-xs text-muted-foreground">{previewCount} × 30s previews</p>
            ) : (
              <p className="text-xs text-muted-foreground">No 30s previews available for this album</p>
            )}
          </div>
          <ol className="divide-y divide-white/5">
            {data.tracks.map((t, i) => (
              <li key={i} className="grid grid-cols-[2rem_1fr_auto_auto] items-center gap-3 py-2 text-sm">
                {t.previewUrl ? (
                  <button
                    type="button"
                    onClick={() => toggle(i, t.previewUrl!)}
                    aria-label={playingIdx === i ? `Pause preview of ${t.title}` : `Play 30-second preview of ${t.title}`}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/90 text-primary-foreground transition hover:bg-primary"
                  >
                    {playingIdx === i ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 translate-x-[1px]" />}
                  </button>
                ) : (
                  <div
                    title="No 30-second preview available"
                    aria-label="No preview available"
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-dashed border-white/15 text-muted-foreground/60"
                  >
                    <Music className="h-3.5 w-3.5" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate">{t.title}</p>
                  {t.artist ? <p className="truncate text-xs text-muted-foreground">{t.artist}</p> : null}
                  {!t.previewUrl ? (
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground/70">Preview unavailable</p>
                  ) : null}
                </div>
                <span className="tabular-nums text-xs text-muted-foreground">{fmt(t.length)}</span>
                {!t.previewUrl ? (
                  <a
                    href={`https://music.youtube.com/search?q=${encodeURIComponent(`${t.title} ${t.artist ?? ""}`.trim())}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-muted-foreground transition hover:border-white/30 hover:text-foreground"
                  >
                    <ExternalLink className="h-3 w-3" /> Listen
                  </a>
                ) : (
                  <span />
                )}
              </li>
            ))}
          </ol>
          {previewCount === 0 ? (
            <p className="mt-4 rounded-xl border border-white/10 bg-white/5 p-3 text-xs text-muted-foreground">
              Spotify and iTunes don't publish 30-second samples for this album. Use the <span className="font-semibold text-foreground">Listen</span> button on any track to hear it on YouTube Music, or open the full album on Spotify / Apple Music above.
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}