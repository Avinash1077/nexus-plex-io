// MusicBrainz — no auth. Requires a descriptive User-Agent.
const UA = "Kaleido/1.0 ( https://lovable.dev )";

async function mb<T = any>(path: string): Promise<T> {
  const res = await fetch(`https://musicbrainz.org/ws/2/${path}${path.includes("?") ? "&" : "?"}fmt=json`, {
    headers: { "user-agent": UA, accept: "application/json" },
  });
  if (!res.ok) throw new Error(`MusicBrainz ${res.status}`);
  return res.json() as Promise<T>;
}

export type Soundtrack = {
  found: boolean;
  albumName?: string;
  artist?: string;
  composer?: string;
  releaseGroupId?: string;
  releaseId?: string;
  coverArtUrl?: string | null;
  trackCount?: number;
  tracks?: Array<{ title: string; length: number | null; artist?: string; number?: string; previewUrl?: string | null; spotifyUrl?: string }>;
  links: { spotify: string; appleMusic: string; youtubeMusic: string };
  spotify?: {
    albumUrl: string;
    albumId: string;
    releaseDate?: string | null;
    tracks: Array<{ id: string; name: string; artist: string; durationMs: number; previewUrl: string | null; url: string; trackNumber: number }>;
  } | null;
};

function externalLinks(query: string): Soundtrack["links"] {
  const q = encodeURIComponent(query);
  return {
    spotify: `https://open.spotify.com/search/${q}`,
    appleMusic: `https://music.apple.com/us/search?term=${q}`,
    youtubeMusic: `https://music.youtube.com/search?q=${q}`,
  };
}

export async function findSoundtrack(title: string, year?: number | string | null): Promise<Soundtrack> {
  const searchQuery = `${title} soundtrack`;
  const links = externalLinks(searchQuery);
  // Try Spotify first — richer data, direct links.
  let spotify: Soundtrack["spotify"] = null;
  try {
    const { findSpotifySoundtrack } = await import("./spotify.server");
    const sp = await findSpotifySoundtrack(title, year ?? null);
    if (sp) {
      spotify = {
        albumUrl: sp.url,
        albumId: sp.id,
        releaseDate: sp.releaseDate,
        tracks: sp.tracks,
      };
      // If Spotify found a great match, we can return early with combined data.
      const spotifyLinks = { ...links, spotify: sp.url };
      let flatTracks = sp.tracks.map((t) => ({
        title: t.name,
        length: t.durationMs,
        artist: t.artist,
        number: String(t.trackNumber),
        previewUrl: t.previewUrl,
        spotifyUrl: t.url,
      }));
      // Backfill missing Spotify previews via iTunes (30s samples, no auth).
      try {
        const { fillPreviews } = await import("./itunes.server");
        flatTracks = await fillPreviews(flatTracks, sp.artist);
      } catch {
        /* ignore backfill errors */
      }
      return {
        found: true,
        albumName: sp.name,
        artist: sp.artist,
        composer: sp.artist,
        coverArtUrl: sp.image,
        trackCount: sp.tracks.length,
        tracks: flatTracks,
        links: spotifyLinks,
        spotify,
      };
    }
  } catch {
    /* fall through to MusicBrainz */
  }
  try {
    const q = encodeURIComponent(
      `release:"${title.replace(/"/g, "")}" AND (secondarytype:soundtrack OR type:soundtrack)`,
    );
    const search = await mb<any>(`release-group?query=${q}&limit=5`);
    const rg = search["release-groups"]?.[0];
    if (!rg) return { found: false, links, spotify };
    // Get one release from group with tracks
    const releases = await mb<any>(`release?release-group=${rg.id}&inc=recordings+artist-credits&limit=1`);
    const release = releases.releases?.[0];
    const tracks: Soundtrack["tracks"] = [];
    let composer: string | undefined;
    if (release) {
      composer = release["artist-credit"]?.map((a: any) => a.name).join(", ");
      for (const medium of release.media ?? []) {
        for (const t of medium.tracks ?? []) {
          tracks.push({
            title: t.title,
            length: t.length ?? null,
            number: t.number,
            artist: t.recording?.["artist-credit"]?.map((a: any) => a.name).join(", "),
          });
        }
      }
    }
    // Cover art
    let coverArtUrl: string | null = null;
    try {
      const ca = await fetch(`https://coverartarchive.org/release-group/${rg.id}`, {
        headers: { accept: "application/json", "user-agent": UA },
      });
      if (ca.ok) {
        const cj = (await ca.json()) as any;
        coverArtUrl = cj.images?.[0]?.thumbnails?.large ?? cj.images?.[0]?.image ?? null;
      }
    } catch {
      /* ignore */
    }
    // Backfill previews via iTunes for MusicBrainz tracks too.
    let flatTracks = tracks.slice(0, 40);
    try {
      const { fillPreviews } = await import("./itunes.server");
      flatTracks = await fillPreviews(flatTracks, composer);
    } catch {
      /* ignore */
    }
    return {
      found: true,
      albumName: rg.title,
      artist: rg["artist-credit"]?.map((a: any) => a.name).join(", "),
      composer,
      releaseGroupId: rg.id,
      releaseId: release?.id,
      coverArtUrl,
      trackCount: tracks.length,
      tracks: flatTracks,
      links,
      spotify,
    };
  } catch {
    return { found: false, links, spotify };
  }
}