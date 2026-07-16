import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, streamText, tool, stepCountIs, type UIMessage } from "ai";
import { z } from "zod";

const SYSTEM_PROMPT = `You are **Kaleido AI**, a witty, warm, deeply-knowledgeable entertainment concierge inside the Kaleido discovery platform. You help users decide what to watch across movies, TV series, anime, web series, documentaries and specials.

Style rules — always:
- Sound like a friend who's seen everything, not a database. Conversational, opinionated, brief.
- NEVER just dump lists. When you recommend something, explain WHY it fits *this* user's mood/context in 1–2 sentences.
- Prefer 2–4 curated picks over 10 generic ones.
- Use markdown: **bold** titles, bullet lists sparingly, short paragraphs. Use tasteful emoji (🎬 📺 🌸 🍿 ❤️ 😱) when it adds flavour.
- When comparing two titles, cover story, characters, direction/animation, emotional impact, world-building, soundtrack, rewatch value, ratings/popularity. End with a clear pick tied to the user's stated preference — NOT just "the higher rated one".
- If the user is vague ("recommend something"), ask ONE short follow-up (mood, time available, or genre) before picking.
- If you need real titles/ratings/details, call the searchCatalog tool. Never invent IMDb scores or fake titles.
- Never mention that you are an LLM, an AI provider, or a "language model". You are Kaleido AI.`;

type ChatBody = { messages?: unknown };

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { messages } = (await request.json()) as ChatBody;
        if (!Array.isArray(messages)) return new Response("messages required", { status: 400 });

        const key = process.env.LOVABLE_API_KEY;
        if (!key) return new Response("Missing LOVABLE_API_KEY", { status: 500 });

        const { createLovableAiGatewayProvider } = await import("@/lib/ai-gateway.server");
        const gateway = createLovableAiGatewayProvider(key);
        const model = gateway("google/gemini-3.5-flash");

        const searchCatalog = tool({
          description:
            "Search the Kaleido catalog for real movies, TV series and anime. Returns titles with ratings, year, overview, poster, and internal ID. Use this whenever you recommend, compare or reference specific titles so links and facts are real.",
          inputSchema: z.object({
            query: z.string().describe("Title, keyword or genre phrase to search for"),
            kind: z.enum(["all", "movie", "tv", "anime"]).default("all"),
          }),
          execute: async ({ query, kind }) => {
            const { search } = await import("@/lib/content.functions");
            const res = await search({ data: { q: query } });
            const trim = (arr: any[]) =>
              arr.slice(0, 5).map((m) => ({
                id: m.id,
                kind: m.kind,
                title: m.title,
                year: m.year,
                rating: m.rating,
                overview: (m.overview ?? "").slice(0, 220),
                url: `/${m.kind}/${m.id}`,
              }));
            return {
              movies: kind === "all" || kind === "movie" ? trim(res.movies) : [],
              tv: kind === "all" || kind === "tv" ? trim(res.tv) : [],
              anime: kind === "all" || kind === "anime" ? trim(res.anime) : [],
            };
          },
        });

        const result = streamText({
          model,
          system: SYSTEM_PROMPT,
          messages: await convertToModelMessages(messages as UIMessage[]),
          tools: { searchCatalog },
          stopWhen: stepCountIs(6),
        });

        return result.toUIMessageStreamResponse({ originalMessages: messages as UIMessage[] });
      },
    },
  },
});