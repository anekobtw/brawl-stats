"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import LiveDashboard from "./live-dashboard";
import type { PlayerData } from "./player-data";
import ProfileAvatar from "./profile-avatar";
import PlayerNameSearch from "./player-name-search";

type IconName =
  | "grid"
  | "brawlers"
  | "bolt"
  | "chart"
  | "trophy"
  | "search"
  | "arrow"
  | "close"
  | "globe"
  | "chevron";

function Icon({
  name,
  className = "",
}: {
  name: IconName;
  className?: string;
}) {
  const paths: Record<IconName, React.ReactNode> = {
    grid: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </>
    ),
    brawlers: (
      <>
        <path d="M7 3h10l4 6-2 10-7 3-7-3L3 9Z" />
        <path d="m7 10 3 2m7-2-3 2M9 17h6" />
      </>
    ),
    bolt: <path d="m13 2-9 12h7l-1 8 10-13h-8Z" />,
    chart: (
      <>
        <path d="M4 3v17h17M8 14l4-5 4 3 5-7" />
      </>
    ),
    trophy: (
      <>
        <path d="M7 3h10v7a5 5 0 0 1-10 0ZM7 5H3v3a5 5 0 0 0 5 5m9-8h4v3a5 5 0 0 1-5 5M12 15v5m-5 1h10" />
      </>
    ),
    search: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 5 5" />
      </>
    ),
    arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
    close: <path d="m6 6 12 12M6 18 18 6" />,
    globe: (
      <>
        <circle cx="12" cy="12" r="9" />
        <ellipse cx="12" cy="12" rx="4" ry="9" />
        <path d="M3 12h18" />
      </>
    ),
    chevron: <path d="m9 5 7 7-7 7" />,
  };
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`size-5 shrink-0 ${className}`}
    >
      {paths[name]}
    </svg>
  );
}

const nav: { label: string; icon: IconName }[] = [
  { label: "Overview", icon: "grid" },
  { label: "Brawlers", icon: "brawlers" },
  { label: "Upgrade planner", icon: "bolt" },
  { label: "Battle insights", icon: "chart" },
  { label: "Events & maps", icon: "globe" },
];
const panel = "rounded-xl border border-border bg-surface";
const button =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-xs font-bold text-ink transition hover:brightness-110 active:scale-[.98]";


const defaultPlayerTag = "#2YCCP0RY0J";

export default function Home() {
  const [active, setActive] = useState("Overview");
  const [profileOpen, setProfileOpen] = useState(false);
  const [liveData, setLiveData] = useState<PlayerData | null>(null);
  const [requestedTag, setRequestedTag] = useState(defaultPlayerTag);
  const [lookupError, setLookupError] = useState("");
  const [loadingPlayer, setLoadingPlayer] = useState(true);

  const loadPlayer = useCallback(async (tag: string, signal?: AbortSignal) => {
    setLoadingPlayer(true);
    setLookupError("");
    setRequestedTag(tag);
    try {
      const response = await fetch(`/api/player?tag=${encodeURIComponent(tag.trim())}`, { cache: "no-store", signal });
      const result = await response.json();
      if (signal?.aborted) return;
      if (!response.ok) {
        setLookupError(result.error ?? "Player lookup failed. Please try again.");
        return;
      }
      setLiveData(result as PlayerData);
      setProfileOpen(false);
      setActive("Overview");
    } catch {
      if (!signal?.aborted) {
        setLookupError("The player lookup could not be reached. Check your connection and try again.");
      }
    } finally {
      if (!signal?.aborted) setLoadingPlayer(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadPlayer(defaultPlayerTag, controller.signal);
    return () => controller.abort();
  }, [loadPlayer]);

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[216px] flex-col border-r border-border bg-surface lg:flex">
        <Link href="/" className="flex items-center gap-2.5 px-6 pt-8 pb-9">
          <span className="flex size-9 rotate-[-7deg] items-center justify-center rounded-lg bg-accent text-ink">
            <Icon name="brawlers" className="size-7" />
          </span>
          <span className="font-display text-[25px] leading-none tracking-wide">
            BRAWL<span className="text-accent">STATS</span>
          </span>
        </Link>
        <nav className="space-y-1 px-3">
          {nav.map((item) => (
            <button
              key={item.label}
              onClick={() => setActive(item.label)}
              aria-current={active === item.label ? "page" : undefined}
              className={`flex w-full items-center gap-3 whitespace-nowrap rounded-lg px-3 py-3 text-[12px] font-medium transition ${active === item.label ? "bg-accent/10 text-accent" : "text-muted hover:bg-raised hover:text-foreground"}`}
            >
              <Icon name={item.icon} />
              {item.label}
            </button>
          ))}
        </nav>
        <div className="mx-4 mt-auto mb-5 rounded-xl border border-border bg-background/60 p-4">
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold">
            <Icon name="bolt" className="size-4 text-accent" />
            Every upgrade counts.
          </div>
          <p className="text-[11px] leading-5 text-muted">
            Less guessing.
            <br />
            More getting maxed.
          </p>
          <button
            onClick={() => setActive("Upgrade planner")}
            className="mt-3 flex items-center gap-2 text-[11px] font-semibold text-accent"
          >
            Make a plan <Icon name="arrow" className="size-3.5" />
          </button>
        </div>
        <div className="flex items-center gap-3 border-t border-border p-5">
          {liveData ? <ProfileAvatar player={liveData.player} size={32} /> : <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-raised text-muted"><Icon name="brawlers" /></span>}
          <div className="min-w-0">
            <div className="max-w-28 truncate text-xs font-semibold">{liveData?.player.name ?? (loadingPlayer ? "Loading player…" : "No profile loaded")}</div>
            <div className="mt-1 text-[10px] text-muted">{liveData?.player.tag ?? requestedTag}</div>
          </div>
          <button
            aria-label="Change player"
            className="ml-auto text-muted"
            onClick={() => setProfileOpen(true)}
          >
            <Icon name="chevron" className="size-4" />
          </button>
        </div>
      </aside>

      <div className="lg:ml-[216px]">
        <header className="flex h-[76px] items-center justify-between gap-4 border-b border-border px-5 md:px-8">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-muted">Your account</span>
            <Icon name="chevron" className="size-3 text-muted" />
            <span>{active}</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              aria-label="Find a player by name or tag"
              onClick={() => setProfileOpen(true)}
              className="flex items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2 text-xs text-muted"
            >
              <Icon name="search" className="size-4" />
              <span className="hidden sm:inline">Find a player by name or tag...</span>
              <kbd className="hidden rounded border border-border px-1.5 text-[10px] sm:block">#</kbd>
            </button>
            <span className="hidden items-center gap-1.5 text-[10px] text-muted md:flex">
              <span className={`size-1.5 rounded-full ${liveData ? "bg-success" : loadingPlayer ? "bg-accent" : "bg-danger"}`} />
              {liveData ? "Official API data" : loadingPlayer ? "Loading official profile" : "Profile unavailable"}
            </span>
          </div>
        </header>
        <nav className="flex gap-2 overflow-x-auto border-b border-border px-4 py-3 lg:hidden">
          {nav.map((item) => (
            <button
              key={item.label}
              onClick={() => setActive(item.label)}
              aria-current={active === item.label ? "page" : undefined}
              className={`shrink-0 rounded-md px-3 py-2 text-xs ${active === item.label ? "bg-accent/10 text-accent" : "text-muted"}`}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <main className="mx-auto max-w-[1480px] px-5 py-7 md:px-8">
          <div className="mb-6">
            <h1 className="font-display text-[32px] leading-tight tracking-wide">
              {active === "Overview" ? "YOUR NEXT LEVEL STARTS HERE." : active.toUpperCase()}
            </h1>
          </div>

          {loadingPlayer && (
            <section role="status" className={`${panel} mb-5 flex items-center gap-3 p-5`}>
              <span aria-hidden="true" className="size-5 shrink-0 animate-spin rounded-full border-2 border-accent/20 border-t-accent" />
              <div>
                <h2 className="text-sm font-semibold">Loading official player profile…</h2>
                <p className="mt-1 text-xs text-muted">Fetching {requestedTag} and recent battles from Brawl Stars.</p>
              </div>
            </section>
          )}
          {lookupError && !profileOpen && (
            <section className={`${panel} mb-5 p-5`}>
              <h2 className="text-sm font-semibold">Could not load player</h2>
              <p role="alert" className="mt-2 text-xs leading-6 text-danger">{lookupError}</p>
              {liveData && <p className="mt-2 text-xs text-muted">Still showing {liveData.player.name} ({liveData.player.tag}).</p>}
              <div className="mt-4 flex flex-wrap gap-3">
                <button disabled={loadingPlayer} onClick={() => void loadPlayer(requestedTag)} className={`${button} disabled:opacity-60`}>Retry lookup</button>
                <button onClick={() => setProfileOpen(true)} className="rounded-lg border border-border px-4 py-2.5 text-xs font-semibold hover:bg-raised">Change player</button>
              </div>
            </section>
          )}

          {liveData && (
            <>
              <section className={`${panel} relative mb-5 flex flex-wrap items-center justify-between gap-5 overflow-hidden px-5 py-5`}>
                <div className="flex items-center gap-4">
                  <div className="relative rounded-xl border-2 border-accent/70 bg-accent/10 p-1">
                    <ProfileAvatar player={liveData.player} size={64} />
                    <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded bg-accent px-2 text-[9px] font-black text-ink">{liveData.player.expLevel}</span>
                  </div>
                  <div>
                    <h2 className="font-display text-2xl tracking-wide">{liveData.player.name}</h2>
                    <div className="mt-1.5 flex gap-3 text-[11px] text-muted">
                      <span>{liveData.player.tag}</span>
                      <span className="text-border">|</span>
                      <span>{liveData.player.club?.name || "No club"}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-7">
                  <div className="hidden text-right sm:block">
                    <div className="text-[10px] text-muted">Personal best</div>
                    <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                      <Icon name="trophy" className="size-4 text-accent" />
                      {liveData.player.highestTrophies.toLocaleString()}
                    </div>
                  </div>
                  <div className="h-9 w-px bg-border" />
                  <button onClick={() => setProfileOpen(true)} className="rounded-lg border border-border bg-raised px-3.5 py-2.5 text-[11px] font-semibold hover:border-muted">
                    Switch player <span className="ml-2 text-muted">⇄</span>
                  </button>
                </div>
              </section>
              <LiveDashboard key={liveData.fetchedAt} data={liveData} active={active} onNavigate={setActive} />
            </>
          )}

          <footer className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-[9px] text-muted">
            <span>Built for the grind. Made for the brawlers.</span>
            <span>
              Unofficial fan content · Not endorsed by Supercell.{" "}
              <a href="https://supercell.com/en/fan-content-policy/" target="_blank" rel="noreferrer" className="ml-1 underline underline-offset-2 hover:text-foreground">Fan Content Policy ↗</a>
            </span>
          </footer>
        </main>
      </div>

      {profileOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 p-5 backdrop-blur-sm" onClick={() => setProfileOpen(false)}>
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="player-search-title"
            className={`${panel} relative max-h-[90vh] w-full max-w-md overflow-y-auto p-7 shadow-2xl`}
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => { if (event.key === "Escape") setProfileOpen(false); }}
          >
            <button autoFocus onClick={() => setProfileOpen(false)} aria-label="Close dialog" className="absolute top-4 right-4 rounded p-1 text-muted hover:bg-raised"><Icon name="close" /></button>
            <div className="mb-4 flex size-14 items-center justify-center rounded-xl bg-accent/10 text-accent"><Icon name="search" className="size-7" /></div>
            <h2 id="player-search-title" className="font-display text-2xl">YOUR PLAYER. YOUR PROGRESS.</h2>
            <p className="mt-3 text-xs leading-6 text-muted">Find a player, then load their fresh profile and recent battles from the official API. No account login; API credentials stay on the server.</p>
            <PlayerNameSearch onSelect={loadPlayer} loadingPlayer={loadingPlayer} playerError={lookupError} />
          </section>
        </div>
      )}
    </div>
  );
}
