const ENDPOINT = "https://graphql.anilist.co";

export async function anilist<T = any>(query: string, variables: Record<string, any> = {}): Promise<T> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json",
      "user-agent": "Kaleido/1.0 (+https://lovable.dev)",
    },
    body: JSON.stringify({ query, variables }),
  });
  if (!res.ok) throw new Error(`AniList ${res.status}: ${await res.text().catch(() => res.statusText)}`);
  const json = (await res.json()) as { data: T; errors?: Array<{ message: string }> };
  if (json.errors?.length) throw new Error(`AniList: ${json.errors.map((e) => e.message).join("; ")}`);
  return json.data;
}

export const ANIME_CARD_FRAGMENT = `
  id
  idMal
  title { romaji english native userPreferred }
  coverImage { large extraLarge color }
  bannerImage
  format
  episodes
  averageScore
  meanScore
  popularity
  seasonYear
  season
  genres
  status
`;

export const ANIME_DETAILS_QUERY = `
  query ($id: Int) {
    Media(id: $id, type: ANIME) {
      id idMal
      title { romaji english native userPreferred }
      description(asHtml: false)
      coverImage { large extraLarge color }
      bannerImage
      format status episodes duration
      season seasonYear
      startDate { year month day }
      endDate { year month day }
      genres
      averageScore meanScore popularity favourites
      source
      studios(isMain: true) { nodes { id name } }
      trailer { id site thumbnail }
      characters(sort: [ROLE, RELEVANCE], perPage: 12) {
        edges {
          role
          node { id name { full } image { medium } }
          voiceActors(language: JAPANESE) { id name { full } image { medium } languageV2 }
        }
      }
      relations {
        edges {
          relationType
          node {
            id type format
            title { romaji english userPreferred }
            coverImage { large color }
            averageScore seasonYear
          }
        }
      }
      recommendations(perPage: 12, sort: RATING_DESC) {
        nodes {
          mediaRecommendation {
            id type format
            title { romaji english userPreferred }
            coverImage { large color }
            averageScore seasonYear
          }
        }
      }
      streamingEpisodes { title thumbnail url site }
      externalLinks { id url site type }
      # Opening / ending themes come from MAL — pull them separately when needed
    }
  }
`;