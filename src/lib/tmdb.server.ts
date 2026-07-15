const BASE = "https://api.themoviedb.org/3";

function auth(): { headers: Record<string, string>; keyParam: string } {
  const key = process.env.TMDB_API_KEY ?? "";
  if (key.startsWith("ey")) {
    return { headers: { Authorization: `Bearer ${key}`, accept: "application/json" }, keyParam: "" };
  }
  return { headers: { accept: "application/json" }, keyParam: key };
}

export async function tmdb<T = any>(path: string, params: Record<string, string | number | undefined> = {}): Promise<T> {
  const { headers, keyParam } = auth();
  const url = new URL(BASE + path);
  if (keyParam) url.searchParams.set("api_key", keyParam);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== "") url.searchParams.set(k, String(v));
  }
  const res = await fetch(url.toString(), { headers });
  if (!res.ok) throw new Error(`TMDb ${res.status}: ${await res.text().catch(() => res.statusText)}`);
  return res.json() as Promise<T>;
}

export const IMG = "https://image.tmdb.org/t/p";
export function poster(path: string | null | undefined, size: "w200" | "w342" | "w500" | "original" = "w500") {
  return path ? `${IMG}/${size}${path}` : null;
}
export function backdrop(path: string | null | undefined, size: "w780" | "w1280" | "original" = "w1280") {
  return path ? `${IMG}/${size}${path}` : null;
}