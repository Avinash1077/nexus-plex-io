import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { MessageCircle, Send, Sparkles, X, Loader2, ExternalLink } from "lucide-react";

const QUICK_PROMPTS: Array<{ emoji: string; label: string; prompt: string }> = [
  { emoji: "🎬", label: "Recommend a Movie", prompt: "Recommend me a great movie tonight" },
  { emoji: "📺", label: "Recommend a TV Series", prompt: "Recommend a binge-worthy TV series" },
  { emoji: "🌸", label: "Recommend an Anime", prompt: "Recommend an amazing anime" },
  { emoji: "😂", label: "I Want Comedy", prompt: "I want to laugh — recommend a comedy" },
  { emoji: "😭", label: "Make Me Cry", prompt: "Recommend something emotional that will make me cry" },
  { emoji: "🤯", label: "Mind Blowing", prompt: "Recommend a mind-blowing sci-fi or mystery" },
  { emoji: "👨‍👩‍👧", label: "Family Movie", prompt: "Recommend a family-friendly movie for tonight" },
  { emoji: "❤️", label: "Romantic", prompt: "Recommend a romantic movie or series" },
  { emoji: "👻", label: "Horror Night", prompt: "Recommend a genuinely scary horror pick" },
  { emoji: "🍿", label: "Weekend Binge", prompt: "I have the whole weekend — recommend a series to binge" },
  { emoji: "⚔️", label: "Compare Two Titles", prompt: "Compare two titles for me: " },
];

export function KaleidoAI() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const { messages, sendMessage, status, error, stop } = useChat({
    transport: new DefaultChatTransport({ api: "/api/chat" }),
  });

  const isLoading = status === "submitted" || status === "streaming";

  useEffect(() => {
    if (open) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open, messages.length, status]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, status]);

  const submit = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;
    void sendMessage({ text: trimmed });
    setInput("");
  };

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close Kaleido AI" : "Open Kaleido AI"}
        className="fixed bottom-5 right-5 z-50 group flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-primary to-fuchsia-500 text-white shadow-2xl shadow-primary/40 ring-1 ring-white/20 transition-all hover:scale-110 active:scale-95"
      >
        <span className="absolute inset-0 rounded-full bg-primary/40 blur-xl transition-opacity group-hover:opacity-100 opacity-60" aria-hidden />
        <span className="relative">
          {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
        </span>
        {!open && (
          <span className="absolute -top-1 -right-1 flex h-3 w-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-fuchsia-400/70" />
            <span className="relative inline-flex h-3 w-3 rounded-full bg-fuchsia-500" />
          </span>
        )}
      </button>

      {/* Chat panel */}
      {open && (
        <div className="fixed inset-x-2 bottom-24 z-50 md:inset-x-auto md:right-5 md:bottom-24 md:w-[420px] animate-in fade-in slide-in-from-bottom-4 duration-200">
          <div className="flex h-[75vh] max-h-[640px] flex-col overflow-hidden rounded-2xl border border-white/10 bg-background/80 backdrop-blur-xl shadow-2xl">
            {/* Header */}
            <div className="flex items-center gap-3 border-b border-white/10 bg-gradient-to-r from-primary/20 via-fuchsia-500/10 to-transparent p-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-primary to-fuchsia-500 text-white shadow-lg">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">Kaleido AI</p>
                <p className="text-[11px] text-muted-foreground">Your entertainment concierge</p>
              </div>
              <button
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="rounded-md p-1.5 text-muted-foreground hover:bg-white/5 hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth">
              {messages.length === 0 ? (
                <EmptyState onPick={submit} />
              ) : (
                messages.map((m) => <Message key={m.id} m={m} />)
              )}
              {status === "submitted" && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> Kaleido is thinking…
                </div>
              )}
              {error && (
                <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive">
                  {error.message.includes("402")
                    ? "AI credits exhausted for this workspace — add credits in Lovable settings."
                    : error.message.includes("429")
                      ? "Rate limited — give it a moment and try again."
                      : error.message}
                </div>
              )}
            </div>

            {/* Quick prompts (only when empty) */}
            {messages.length === 0 && (
              <div className="border-t border-white/10 px-3 py-2">
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_PROMPTS.slice(0, 6).map((p) => (
                    <button
                      key={p.label}
                      onClick={() => submit(p.prompt)}
                      className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] text-foreground/90 transition hover:border-primary/40 hover:bg-primary/10"
                    >
                      <span className="mr-1">{p.emoji}</span>
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submit(input);
              }}
              className="flex items-end gap-2 border-t border-white/10 p-3"
            >
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    submit(input);
                  }
                }}
                placeholder="Ask for a recommendation, or compare two titles…"
                rows={1}
                className="max-h-28 flex-1 resize-none rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-sm placeholder:text-muted-foreground/70 focus:border-primary/40 focus:outline-none"
              />
              {isLoading ? (
                <button
                  type="button"
                  onClick={stop}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-foreground hover:bg-white/20"
                  aria-label="Stop"
                >
                  <span className="block h-2.5 w-2.5 rounded-sm bg-current" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim()}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-fuchsia-500 text-white shadow-md transition hover:opacity-90 disabled:opacity-40"
                  aria-label="Send"
                >
                  <Send className="h-4 w-4" />
                </button>
              )}
            </form>
          </div>
        </div>
      )}
    </>
  );
}

function EmptyState({ onPick }: { onPick: (p: string) => void }) {
  return (
    <div className="flex flex-col items-center py-6 text-center">
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/30 to-fuchsia-500/30 ring-1 ring-white/10">
        <Sparkles className="h-7 w-7 text-primary" />
      </div>
      <h3 className="text-lg font-bold">Hi, I'm Kaleido AI ✨</h3>
      <p className="mt-1 max-w-[280px] text-xs text-muted-foreground">
        Tell me your mood, how much time you have, or a title you love — I'll pick something perfect.
      </p>
      <div className="mt-4 grid w-full grid-cols-2 gap-2">
        {QUICK_PROMPTS.map((p) => (
          <button
            key={p.label}
            onClick={() => onPick(p.prompt)}
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-left text-[11px] transition hover:border-primary/40 hover:bg-primary/10"
          >
            <span className="mr-1 text-sm">{p.emoji}</span>
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Message({ m }: { m: UIMessage }) {
  const isUser = m.role === "user";
  return (
    <div className={isUser ? "flex justify-end" : "flex justify-start"}>
      <div className={isUser ? "max-w-[85%]" : "max-w-[92%] w-full"}>
        {!isUser && (
          <div className="mb-1 flex items-center gap-1.5 text-[10px] uppercase tracking-widest text-muted-foreground">
            <Sparkles className="h-3 w-3 text-primary" /> Kaleido AI
          </div>
        )}
        <div
          className={
            isUser
              ? "rounded-2xl rounded-br-sm bg-gradient-to-br from-primary to-fuchsia-500 px-3.5 py-2 text-sm text-white shadow-md"
              : "rounded-2xl rounded-bl-sm bg-white/5 px-3.5 py-2 text-sm text-foreground/95 ring-1 ring-white/5"
          }
        >
          {m.parts.map((p, i) => {
            if (p.type === "text") return <FormattedText key={i} text={p.text} />;
            if (p.type === "tool-searchCatalog") return <ToolCatalog key={i} part={p} />;
            return null;
          })}
        </div>
      </div>
    </div>
  );
}

function FormattedText({ text }: { text: string }) {
  // Very lightweight markdown-ish rendering: **bold**, bullets, paragraphs.
  const blocks = text.split(/\n{2,}/);
  return (
    <div className="space-y-2 whitespace-pre-wrap leading-relaxed">
      {blocks.map((b, i) => {
        const lines = b.split("\n");
        const isList = lines.every((l) => /^[-*•]\s/.test(l.trim()));
        if (isList) {
          return (
            <ul key={i} className="list-disc space-y-1 pl-4">
              {lines.map((l, j) => (
                <li key={j}>{renderInline(l.replace(/^[-*•]\s+/, ""))}</li>
              ))}
            </ul>
          );
        }
        return <p key={i}>{renderInline(b)}</p>;
      })}
    </div>
  );
}

function renderInline(s: string) {
  const parts = s.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) =>
    p.startsWith("**") && p.endsWith("**") ? (
      <strong key={i} className="font-semibold text-primary/95">{p.slice(2, -2)}</strong>
    ) : (
      <span key={i}>{p}</span>
    ),
  );
}

function ToolCatalog({ part }: { part: any }) {
  const state = part.state as string;
  if (state === "input-streaming" || state === "input-available") {
    return (
      <div className="my-2 flex items-center gap-2 rounded-lg bg-white/5 px-2.5 py-1.5 text-[11px] text-muted-foreground">
        <Loader2 className="h-3 w-3 animate-spin" /> Searching Kaleido catalog…
      </div>
    );
  }
  if (state !== "output-available") return null;
  const out = part.output as { movies: any[]; tv: any[]; anime: any[] };
  const all = [...(out.movies ?? []), ...(out.tv ?? []), ...(out.anime ?? [])].slice(0, 4);
  if (!all.length) return null;
  return (
    <div className="my-2 grid gap-2">
      {all.map((r) => (
        <Link
          key={`${r.kind}-${r.id}`}
          to={r.url}
          className="group flex items-center gap-3 rounded-lg border border-white/10 bg-white/5 p-2 transition hover:border-primary/40 hover:bg-primary/10"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-gradient-to-br from-primary/30 to-fuchsia-500/30 text-[10px] font-bold uppercase">
            {r.kind[0]}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold group-hover:text-primary">
              {r.title}{" "}
              <span className="text-muted-foreground font-normal">
                {r.year ? `· ${r.year}` : ""} {r.rating ? `· ★ ${Number(r.rating).toFixed(1)}` : ""}
              </span>
            </p>
            <p className="line-clamp-1 text-[11px] text-muted-foreground">{r.overview}</p>
          </div>
          <ExternalLink className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary" />
        </Link>
      ))}
    </div>
  );
}