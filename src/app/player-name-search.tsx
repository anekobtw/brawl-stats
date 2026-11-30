"use client";

import { useState } from "react";
import ProfileAvatar from "./profile-avatar";

type Match = { tag: string; name: string; trophies: number; iconId?: number };

export default function PlayerNameSearch({ onSelect, loadingPlayer }: { onSelect: (tag: string) => Promise<void>; loadingPlayer: boolean }) {
  const [name, setName] = useState("");
  const [searchedName, setSearchedName] = useState("");
  const [results, setResults] = useState<Match[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [source, setSource] = useState("");

  async function search(query: string, nextPage: number) {
    setLoading(true);
    setError("");
    setResults([]);
    setHasMore(false);
    setSource("");
    setPage(0);
    try {
      const response = await fetch(`/api/player-search?name=${encodeURIComponent(query)}&page=${nextPage}`, { cache: "no-store" });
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
      setError("Name search could not be reached. Try a player tag instead.");
    } finally {
      setLoading(false);
    }
  }

  return <section className="mt-6 border-t border-border pt-5">
    <form onSubmit={(event) => { event.preventDefault(); void search(name.trim(), 1); }}>
      <label htmlFor="player-name" className="text-xs font-semibold">Or search by player name</label>
      <input id="player-name" value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={40} required autoComplete="off" placeholder="Player name" aria-describedby="name-search-help" className="mt-2 w-full rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none focus:border-accent" />
      <p id="name-search-help" className="mt-2 text-[10px] leading-5 text-muted">Third-party BrawlFind index · name-prefix matches · 0–200,000 trophies only. Coverage may be incomplete or stale. Select a tag to load fresh official data. This undocumented provider may be unavailable.</p>
      <button disabled={loading || loadingPlayer} className="mt-3 w-full rounded-lg border border-border bg-raised px-4 py-2.5 text-xs font-bold disabled:opacity-60">{loading ? "Searching names…" : "Search names"}</button>
    </form>
    {error && <p role="alert" className="mt-3 text-xs leading-6 text-danger">{error}</p>}
    <div aria-live="polite" className="mt-3 space-y-2">
      {page > 0 && !results.length && <p className="text-xs text-muted">No indexed matches. This does not mean the player does not exist.</p>}
      {results.map((player) => <button key={player.tag} disabled={loadingPlayer || loading} onClick={() => void onSelect(player.tag)} className="flex w-full items-center gap-3 rounded-lg border border-border p-3 text-left hover:bg-raised disabled:opacity-60">
        <ProfileAvatar player={{ name: player.name, icon: player.iconId ? { id: player.iconId } : undefined }} size={32} />
        <span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold">{player.name}</span><span className="mt-1 block text-[10px] text-muted">{player.tag} · {player.trophies.toLocaleString()} indexed trophies</span></span>
      </button>)}
    </div>
    {page > 0 && <div className="mt-3 flex items-center justify-between gap-2 text-xs">
      <button disabled={loading || loadingPlayer || page <= 1} onClick={() => void search(searchedName, page - 1)} className="text-accent disabled:opacity-40">Previous</button>
      <a href={source} target="_blank" rel="noreferrer" className="text-muted underline">BrawlFind · Page {page}</a>
      <button disabled={loading || loadingPlayer || !hasMore} onClick={() => void search(searchedName, page + 1)} className="text-accent disabled:opacity-40">Next</button>
    </div>}
  </section>;
}
