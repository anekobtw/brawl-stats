"use client";

import { useEffect, useRef, useState } from "react";
import ProfileAvatar from "./profile-avatar";

type Match = { tag: string; name: string; trophies: number; iconId?: number };

export default function PlayerNameSearch({
  onSelect,
  loadingPlayer,
  playerError,
}: {
  onSelect: (tag: string) => Promise<void>;
  loadingPlayer: boolean;
  playerError: string;
}) {
  const [query, setQuery] = useState("");
  const [searchedName, setSearchedName] = useState("");
  const [results, setResults] = useState<Match[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [source, setSource] = useState("");
  const [showPlayerError, setShowPlayerError] = useState(true);
  const request = useRef<AbortController | null>(null);
  const busy = loading || loadingPlayer;
  const visibleError = error || (showPlayerError ? playerError : "");

  useEffect(() => () => request.current?.abort(), []);

  async function selectPlayer(tag: string) {
    setError("");
    setShowPlayerError(true);
    await onSelect(tag);
  }

  async function submit() {
    if (busy) return;
    const value = query.trim();
    setError("");
    if (value.startsWith("#") || /^[0289PYLQGRJCUV]{3,15}$/i.test(value)) {
      setResults([]);
      setPage(0);
      setHasMore(false);
      setSource("");
      await selectPlayer(value);
    } else {
      await search(value, 1);
    }
  }

  async function search(query: string, nextPage: number) {
    if (busy) return;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError("");
    setShowPlayerError(false);
    if (nextPage === 1) {
      setResults([]);
      setHasMore(false);
      setSource("");
      setPage(0);
    }
    try {
      const response = await fetch(`/api/player-search?name=${encodeURIComponent(query)}&page=${nextPage}`, { cache: "no-store", signal: controller.signal });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Name search failed. Try a player tag instead.");
        return;
      }
      setResults(data.players);
      setSearchedName(query);
      setPage(data.page);
      setHasMore(data.hasMore);
      setSource(data.source);
    } catch {
      if (!controller.signal.aborted) setError("Name search could not be reached. Try a player tag instead.");
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }

  return <section className="mt-5">
    <form onSubmit={(event) => { event.preventDefault(); void submit(); }}>
      <label htmlFor="player-search" className="text-xs font-semibold">Player name or tag</label>
      <input
        id="player-search"
        value={query}
        onChange={(event) => { setQuery(event.target.value); setError(""); setShowPlayerError(false); }}
        minLength={2}
        maxLength={40}
        required
        disabled={busy}
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        placeholder="anekobtw or #2YCCP0RY0J"
        aria-describedby="player-search-help player-search-coverage"
        aria-invalid={Boolean(visibleError)}
        className="mt-2 w-full rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none focus:border-accent disabled:opacity-60"
      />
      <p id="player-search-help" className="mt-2 text-[10px] leading-5 text-muted">Prefix a tag with # to distinguish it from a name. Bare tag-shaped text (3–15 tag characters) also loads a tag; other text searches player names.</p>
      <button type="submit" disabled={busy} className="mt-4 w-full rounded-lg bg-accent px-4 py-2.5 text-xs font-bold text-ink transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60">
        {loadingPlayer ? "Loading player…" : loading ? "Searching names…" : "Find player"}
      </button>
      <p id="player-search-coverage" className="mt-3 text-[10px] leading-5 text-muted">Names: third-party BrawlFind prefix index, 0–200,000 trophies. Coverage may be incomplete or stale; this undocumented provider can be unavailable. Selecting a result loads fresh official data.</p>
    </form>
    {visibleError && <p role="alert" className="mt-3 text-xs leading-6 text-danger">{visibleError}</p>}
    <div aria-live="polite" aria-busy={busy} className="mt-3 space-y-2">
      {busy && <p role="status" className="text-xs text-muted">{loadingPlayer ? "Loading official profile and recent battles…" : "Searching BrawlFind…"}</p>}
      {page > 0 && <p className="text-[10px] text-muted">Indexed matches for “{searchedName}”</p>}
      {page > 0 && !results.length && <p className="text-xs text-muted">No indexed matches. This does not mean the player does not exist; try their tag.</p>}
      {results.map((player) => <button type="button" key={player.tag} disabled={busy} onClick={() => void selectPlayer(player.tag)} className="flex w-full items-center gap-3 rounded-lg border border-border p-3 text-left hover:bg-raised disabled:opacity-60">
        <ProfileAvatar player={{ name: player.name, icon: player.iconId ? { id: player.iconId } : undefined }} size={32} />
        <span className="min-w-0 flex-1 font-display"><span className="block truncate text-xs font-semibold">{player.name}</span><span className="mt-1 block text-[10px] text-muted">{player.tag} · {player.trophies.toLocaleString()} indexed trophies</span></span>
      </button>)}
    </div>
    {page > 0 && <div className="mt-3 flex items-center justify-between gap-2 text-xs">
      <button type="button" disabled={busy || page <= 1} onClick={() => void search(searchedName, page - 1)} className="text-accent disabled:opacity-40">Previous</button>
      <a href={source} target="_blank" rel="noreferrer" className="text-muted underline">BrawlFind · Page {page}</a>
      <button type="button" disabled={busy || !hasMore} onClick={() => void search(searchedName, page + 1)} className="text-accent disabled:opacity-40">Next</button>
    </div>}
  </section>;
}
