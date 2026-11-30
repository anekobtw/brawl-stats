"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import LiveDashboard from "./live-dashboard";
import type { PlayerData } from "./player-data";
import fanAssets from "../../public/fankit/manifest.json";
import ProfileAvatar from "./profile-avatar";
import PlayerNameSearch from "./player-name-search";

type IconName = "grid" | "brawlers" | "bolt" | "chart" | "trophy" | "search" | "arrow" | "clock" | "check" | "close" | "globe" | "star" | "chevron";

function Icon({ name, className = "" }: { name: IconName; className?: string }) {
  const paths: Record<IconName, React.ReactNode> = {
    grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
    brawlers: <><path d="M7 3h10l4 6-2 10-7 3-7-3L3 9Z" /><path d="m7 10 3 2m7-2-3 2M9 17h6" /></>,
    bolt: <path d="m13 2-9 12h7l-1 8 10-13h-8Z" />,
    chart: <><path d="M4 3v17h17M8 14l4-5 4 3 5-7" /></>,
    trophy: <><path d="M7 3h10v7a5 5 0 0 1-10 0ZM7 5H3v3a5 5 0 0 0 5 5m9-8h4v3a5 5 0 0 1-5 5M12 15v5m-5 1h10" /></>,
    search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></>,
    arrow: <path d="M4 12h16m-6-6 6 6-6 6" />,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    close: <path d="m6 6 12 12M6 18 18 6" />,
    globe: <><circle cx="12" cy="12" r="9" /><ellipse cx="12" cy="12" rx="4" ry="9" /><path d="M3 12h18" /></>,
    star: <path d="m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3-5.7-3-5.7 3 1.1-6.3-4.6-4.5 6.4-.9Z" />,
    chevron: <path d="m9 5 7 7-7 7" />,
  };
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`size-5 shrink-0 ${className}`}>{paths[name]}</svg>;
}

const brawlers = [
  {
    name: "Spike",
    id: 16000005,
    rarity: "Legendary",
    trophies: 982,
    power: 10,
    win: 68.4,
    color: "bg-accent",
    role: "Damage dealer",
    cost: 2800,
  },
  {
    name: "Shelly",
    id: 16000000,
    rarity: "Starting brawler",
    trophies: 864,
    power: 11,
    win: 61.2,
    color: "bg-purple",
    role: "Damage dealer",
    cost: 0,
  },
  {
    name: "Colt",
    id: 16000001,
    rarity: "Rare",
    trophies: 842,
    power: 9,
    win: 59.8,
    color: "bg-blue",
    role: "Damage dealer",
    cost: 4675,
  },
  {
    name: "Piper",
    id: 16000015,
    rarity: "Epic",
    trophies: 815,
    power: 10,
    win: 64.7,
    color: "bg-pink",
    role: "Marksman",
    cost: 2800,
  },
  {
    name: "Crow",
    id: 16000012,
    rarity: "Legendary",
    trophies: 798,
    power: 11,
    win: 62.1,
    color: "bg-accent",
    role: "Assassin",
    cost: 0,
  },
  {
    name: "Jessie",
    id: 16000007,
    rarity: "Super rare",
    trophies: 756,
    power: 9,
    win: 57.6,
    color: "bg-success",
    role: "Controller",
    cost: 4675,
  },
  {
    name: "Leon",
    id: 16000023,
    rarity: "Legendary",
    trophies: 734,
    power: 10,
    win: 60.3,
    color: "bg-accent",
    role: "Assassin",
    cost: 2800,
  },
  {
    name: "Barley",
    id: 16000006,
    rarity: "Rare",
    trophies: 706,
    power: 8,
    win: 55.4,
    color: "bg-blue",
    role: "Artillery",
    cost: 5925,
  },
];
type Brawler = typeof brawlers[number];
const nav: { label: string; icon: IconName }[] = [{ label: "Overview", icon: "grid" }, { label: "Brawlers", icon: "brawlers" }, { label: "Upgrade planner", icon: "bolt" }, { label: "Battle insights", icon: "chart" }, { label: "Events & maps", icon: "globe" }];
const panel = "rounded-xl border border-border bg-surface";
const small = "text-[11px] font-semibold uppercase tracking-[.12em] text-muted";
const button = "inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-xs font-bold text-ink transition hover:brightness-110 active:scale-[.98]";

function Portrait({ brawler, size = 48 }: { brawler: Brawler; size?: number }) {
  return (
    <Image
      src={fanAssets.brawlers[String(brawler.id) as keyof typeof fanAssets.brawlers]}
      alt={brawler.name}
      width={size}
      height={size}
      className="rounded-lg bg-raised object-cover"
    />
  );
}

export default function Home() {
  const [active, setActive] = useState("Overview");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All brawlers");
  const [sort, setSort] = useState("Trophies");
  const [selected, setSelected] = useState<Brawler | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [planned, setPlanned] = useState<string[]>([]);
  const [period, setPeriod] = useState("7 days");
  const [liveData, setLiveData] = useState<PlayerData | null>(null);
  const [playerTag, setPlayerTag] = useState("");
  const [lookupError, setLookupError] = useState("");
  const [loadingPlayer, setLoadingPlayer] = useState(false);
  async function loadPlayer(tag: string) {
    setLoadingPlayer(true);
    setLookupError("");
    try {
      const response = await fetch(`/api/player?tag=${encodeURIComponent(tag.trim())}`, { cache: "no-store" });
      const result = await response.json();
      if (!response.ok) {
        setLookupError(result.error ?? "Player lookup failed. Please try again.");
        return;
      }
      setLiveData(result as PlayerData);
      setSelected(null);
      setProfileOpen(false);
      setActive("Overview");
    } catch {
      setLookupError("The player lookup could not be reached. Check your connection and try again.");
    } finally {
      setLoadingPlayer(false);
    }
  }
  const roster = brawlers.filter(b => b.name.toLowerCase().includes(query.toLowerCase()) && (filter !== "Not maxed" || b.power < 11) && (filter !== "Maxed" || b.power === 11)).sort((a, b) => sort === "Win rate" ? b.win - a.win : sort === "Power level" ? b.power - a.power : b.trophies - a.trophies);
  const togglePlan = (name: string) => setPlanned(current => current.includes(name) ? current.filter(n => n !== name) : [...current, name]);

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
          {liveData ? <ProfileAvatar player={liveData.player} size={32} /> : <Portrait brawler={brawlers[0]} size={32} />}
          <div>
            <div className="max-w-28 truncate text-xs font-semibold">{liveData?.player.name ?? "Starr Player"}</div>
            <div className="mt-1 text-[10px] text-muted">{liveData ? liveData.player.tag : "Demo account"}</div>
          </div>
          <button
            aria-label="Account details"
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
              aria-label="Find a player by tag or name"
              onClick={() => setProfileOpen(true)}
              className="flex items-center gap-3 rounded-lg border border-border bg-surface px-3 py-2 text-xs text-muted"
            >
              <Icon name="search" className="size-4" />
              <span className="hidden sm:inline">Find a player by tag or name...</span>
              <kbd className="hidden rounded border border-border px-1.5 text-[10px] sm:block">
                #
              </kbd>
            </button>
            <span className="hidden items-center gap-1.5 text-[10px] text-muted md:flex">
              <span className="size-1.5 rounded-full bg-success" />
              {liveData ? "Official API data" : "Demo workspace"}
            </span>
          </div>
        </header>
        <nav className="flex gap-2 overflow-x-auto border-b border-border px-4 py-3 lg:hidden">{nav.map(item => <button key={item.label} onClick={() => setActive(item.label)} className={`shrink-0 rounded-md px-3 py-2 text-xs ${active === item.label ? "bg-accent/10 text-accent" : "text-muted"}`}>{item.label}</button>)}</nav>
        <main className="mx-auto max-w-[1480px] px-5 py-7 md:px-8">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="font-display text-[32px] leading-tight tracking-wide">
                {active === "Overview"
                  ? "YOUR NEXT LEVEL STARTS HERE."
                  : active.toUpperCase()}
              </h1>
            </div>
            <span className="flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-[10px] text-muted">
              <span className="size-1.5 rounded-full bg-accent" />
              {liveData ? `Live profile · Loaded ${new Date(liveData.fetchedAt).toLocaleTimeString()}` : "Demo data · Explore the dashboard"}
            </span>
          </div>

          <section
            className={`${panel} relative mb-5 flex flex-wrap items-center justify-between gap-5 overflow-hidden px-5 py-5`}
          >
            <div className="flex items-center gap-4">
              <div className="relative rounded-xl border-2 border-accent/70 bg-accent/10 p-1">
                {liveData ? <ProfileAvatar player={liveData.player} size={64} /> : <Portrait brawler={brawlers[0]} size={64} />}
                <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded bg-accent px-2 text-[9px] font-black text-ink">
                  {liveData?.player.expLevel ?? 198}
                </span>
              </div>
              <div>
                <div className="flex items-center gap-3">
                  <h2 className="font-display text-2xl tracking-wide">
                    {liveData?.player.name ?? "STARR PLAYER"}
                  </h2>
                  {!liveData && <span className="rounded bg-purple/10 px-1.5 py-0.5 text-[9px] font-bold text-purple">
                    MYTHIC III
                  </span>}
                </div>
                <div className="mt-1.5 flex gap-3 text-[11px] text-muted">
                  <span>{liveData?.player.tag ?? "#8Y2L0P9Q"}</span>
                  <span className="text-border">|</span>
                  <span>{liveData ? liveData.player.club?.name || "No club" : "✦ Star Park Legends"}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-7">
              <div className="hidden text-right sm:block">
                <div className="text-[10px] text-muted">Personal best</div>
                <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold">
                  <Icon name="trophy" className="size-4 text-accent" />
                  {liveData ? liveData.player.highestTrophies.toLocaleString() : "43,218"}
                </div>
              </div>
              <div className="h-9 w-px bg-border" />
              <button
                onClick={() => setProfileOpen(true)}
                className="rounded-lg border border-border bg-raised px-3.5 py-2.5 text-[11px] font-semibold hover:border-muted"
              >
                Switch player <span className="ml-2 text-muted">⇄</span>
              </button>
            </div>
          </section>

          {liveData ? (
            <LiveDashboard key={liveData.fetchedAt} data={liveData} active={active} onNavigate={setActive} />
          ) : (
            <>
          {(active === "Overview" || active === "Battle insights") && (
            <>
              <section className="mb-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
                {[
                  {
                    title: "Total trophies",
                    value: "42,856",
                    icon: "trophy" as IconName,
                    delta: "+324",
                    note: "this week",
                    color: "text-accent",
                  },
                  {
                    title: "Brawlers unlocked",
                    value: "78",
                    suffix: "/ 88",
                    icon: "brawlers" as IconName,
                    delta: "10",
                    note: "left to discover",
                    color: "text-blue",
                  },
                  {
                    title: "Maxed brawlers",
                    value: "24",
                    suffix: "/ 78",
                    icon: "bolt" as IconName,
                    delta: "+3",
                    note: "this season",
                    color: "text-purple",
                  },
                  {
                    title: "3v3 win rate",
                    value: "62.8",
                    suffix: "%",
                    icon: "chart" as IconName,
                    delta: "+4.2%",
                    note: "vs. last week",
                    color: "text-success",
                  },
                ].map((stat) => (
                  <div key={stat.title} className={`${panel} p-4`}>
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-[11px] text-muted">
                        {stat.title}
                      </span>
                      <Icon
                        name={stat.icon}
                        className={`size-4 ${stat.color}`}
                      />
                    </div>
                    <div className="font-display text-[30px] leading-none tracking-wide">
                      {stat.value}
                      <span className="ml-1 font-sans text-sm font-medium text-muted">
                        {stat.suffix}
                      </span>
                    </div>
                    <div className="mt-3 flex items-center gap-1.5 text-[10px]">
                      <span
                        className={
                          stat.title === "Brawlers unlocked"
                            ? "text-muted"
                            : "text-success"
                        }
                      >
                        {stat.title !== "Brawlers unlocked" && "↗ "}
                        {stat.delta}
                      </span>
                      <span className="text-muted">{stat.note}</span>
                    </div>
                  </div>
                ))}
              </section>
            </>
          )}

          {(active === "Overview" || active === "Upgrade planner") && (
            <section className="mb-6 grid gap-5 xl:grid-cols-[1.45fr_1fr]">
              <div className={`${panel} p-5`}>
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-sm font-semibold">The road to maxed</h2>
                    <p className="mt-1.5 text-[11px] text-muted">
                      One upgrade closer to your full potential.
                    </p>
                  </div>
                  <span className="rounded-md bg-accent/10 px-2 py-1 text-[10px] font-semibold text-accent">
                    ACCOUNT PROGRESSION
                  </span>
                </div>
                <div className="mt-6 flex items-end justify-between">
                  <div>
                    <span className="font-display text-[36px] leading-none">
                      48.6<span className="ml-0.5 text-xl text-muted">%</span>
                    </span>
                    <span className="ml-3 text-[11px] text-muted">
                      of the way to maxed
                    </span>
                  </div>
                  <span className="text-[10px] text-success">
                    Looking good ↗
                  </span>
                </div>
                <div className="mt-3 flex h-3 gap-1 overflow-hidden rounded-full bg-raised">
                  <div className="w-[31%] rounded-l-full bg-accent" />
                  <div className="w-[11%] bg-purple" />
                  <div className="w-[6.6%] rounded-r-full bg-blue" />
                </div>
                <div className="mt-5 grid grid-cols-3 gap-3">
                  {[
                    { title: "Power levels", value: "64%", color: "bg-accent" },
                    { title: "Star powers", value: "42%", color: "bg-purple" },
                    {
                      title: "Gadgets & gears",
                      value: "37%",
                      color: "bg-blue",
                    },
                  ].map((item) => (
                    <div key={item.title}>
                      <div className="flex items-center gap-1.5 text-[10px] text-muted">
                        <span
                          className={`size-1.5 rounded-full ${item.color}`}
                        />
                        {item.title}
                      </div>
                      <div className="mt-1.5 text-sm font-semibold">
                        {item.value}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
                  <span className="text-[10px] text-muted">
                    Estimated remaining{" "}
                    <span className="ml-2 font-semibold text-foreground">
                      ◉ 284,650 coins
                    </span>
                  </span>
                  <button
                    className="flex items-center gap-1.5 text-[11px] font-semibold text-accent"
                    onClick={() => setActive("Upgrade planner")}
                  >
                    Open upgrade planner{" "}
                    <Icon name="arrow" className="size-3.5" />
                  </button>
                </div>
              </div>
              <div className="relative isolate overflow-hidden rounded-xl border border-purple/20 bg-purple-deep p-5">
                <div className="absolute -right-10 -top-8 -z-10 size-64 rounded-full bg-purple/10 blur-3xl" />
                <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-widest text-purple">
                  <Icon name="star" className="size-3.5" />
                  YOUR NEXT BEST MOVE
                </div>
                <div className="relative z-10 mt-4 max-w-[66%]">
                  <h2 className="font-display text-[26px] leading-[1.1] tracking-wide">
                    A LITTLE SPIKE.
                    <br />A BIG UPGRADE.
                  </h2>
                  <p className="mt-3 text-[11px] leading-[1.8] text-purple/80">
                    Your highest win-rate brawler is still Power 10. Give him
                    the boost he deserves.
                  </p>
                  <button
                    onClick={() => setSelected(brawlers[0])}
                    className={`${button} mt-4`}
                  >
                    Upgrade Spike <Icon name="arrow" className="size-3.5" />
                  </button>
                  <div className="mt-2 text-[9px] text-purple/70">
                    Power 10 → 11 · 2,800 coins
                  </div>
                </div>
                <Image
                  src={fanAssets.spikeModel}
                  alt="Spike, your recommended next upgrade"
                  width={230}
                  height={260}
                  className="absolute -right-7 bottom-0 -z-0 h-[230px] w-[190px] object-contain drop-shadow-xl sm:right-0"
                />
              </div>
            </section>
          )}

          {active === "Upgrade planner" && (
            <section className={`${panel} mb-6 p-5`}>
              <div className="mb-4 flex flex-wrap justify-between gap-2">
                <h2 className="font-semibold">Your upgrade shortlist</h2>
                <span className="text-xs text-accent">
                  {planned.length} planned · ◉{" "}
                  {brawlers
                    .filter((b) => planned.includes(b.name))
                    .reduce((sum, b) => sum + b.cost, 0)
                    .toLocaleString()}{" "}
                  coins
                </span>
              </div>
              <p className="mb-4 text-xs text-muted">
                Select brawlers to budget their remaining Power 11 upgrades.
                This draft does not spend in-game resources.
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {brawlers
                  .filter((b) => b.power < 11)
                  .map((b) => (
                    <button
                      key={b.name}
                      onClick={() => togglePlan(b.name)}
                      aria-pressed={planned.includes(b.name)}
                      className={`flex items-center gap-3 rounded-lg border p-3 text-left ${planned.includes(b.name) ? "border-accent bg-accent/5" : "border-border hover:bg-raised"}`}
                    >
                      <Portrait brawler={b} size={40} />
                      <span className="flex-1 text-xs font-semibold">
                        {b.name}
                        <span className="mt-1 block text-[10px] font-normal text-muted">
                          Power {b.power} → 11 · {b.cost.toLocaleString()} coins
                        </span>
                      </span>
                      <span
                        className={`flex size-5 items-center justify-center rounded border ${planned.includes(b.name) ? "border-accent bg-accent text-ink" : "border-muted"}`}
                      >
                        {planned.includes(b.name) && (
                          <Icon name="check" className="size-3.5" />
                        )}
                      </span>
                    </button>
                  ))}
              </div>
            </section>
          )}

          <div
            className={`grid items-start gap-5 ${active === "Overview" ? "xl:grid-cols-[1.45fr_1fr]" : "grid-cols-1"}`}
          >
            {(active === "Overview" || active === "Brawlers") && (
              <section className={`${panel} overflow-hidden`}>
                <div className="flex items-center justify-between p-5 pb-4">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold">Your brawlers</h2>
                    <span className="rounded bg-raised px-1.5 py-0.5 text-[10px] text-muted">
                      {active === "Overview" ? "Top 4" : "8 featured"}
                    </span>
                  </div>
                  <button
                    onClick={() =>
                      setActive(active === "Overview" ? "Brawlers" : "Overview")
                    }
                    className="flex items-center gap-1 text-[10px] text-muted hover:text-accent"
                  >
                    {active === "Overview" ? "View all" : "Back to overview"}
                    <Icon name="chevron" className="size-3" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 px-5 pb-4">
                  <div className="flex min-w-24 flex-1 items-center gap-2 rounded-md border border-border bg-background px-2.5">
                    <Icon name="search" className="size-3.5 text-muted" />
                    <input
                      aria-label="Search brawlers"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search brawlers..."
                      className="w-full min-w-0 bg-transparent py-2 text-[10px] outline-none placeholder:text-muted"
                    />
                  </div>
                  <select
                    aria-label="Filter brawlers"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                    className="rounded-md border border-border bg-surface px-2 text-[10px] text-muted"
                  >
                    <option>All brawlers</option>
                    <option>Not maxed</option>
                    <option>Maxed</option>
                  </select>
                  <select
                    aria-label="Sort brawlers"
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    className="rounded-md border border-border bg-surface px-2 text-[10px] text-muted"
                  >
                    <option>Trophies</option>
                    <option>Win rate</option>
                    <option>Power level</option>
                  </select>
                </div>
                <div className="grid grid-cols-[1fr_52px_42px_50px_10px] gap-1 bg-raised/40 px-3 py-2 text-[8px] tracking-wide text-muted sm:grid-cols-[1fr_70px_60px_65px_14px] sm:gap-2 sm:px-5 sm:text-[9px]">
                  <span>BRAWLER</span>
                  <span>TROPHIES</span>
                  <span>POWER</span>
                  <span>WIN RATE</span>
                  <span />
                </div>
                {roster.slice(0, active === "Overview" ? 4 : 8).map((b) => (
                  <button
                    key={b.name}
                    onClick={() => setSelected(b)}
                    className="grid w-full grid-cols-[1fr_52px_42px_50px_10px] items-center gap-1 border-t border-border px-3 py-3 text-left transition hover:bg-raised/60 sm:grid-cols-[1fr_70px_60px_65px_14px] sm:gap-2 sm:px-5"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Portrait brawler={b} size={32} />
                      <span className="min-w-0 text-[11px] font-semibold">
                        {b.name}
                        <span
                          className={`mt-0.5 block truncate text-[8px] font-normal ${b.rarity === "Legendary" ? "text-accent" : "text-muted"}`}
                        >
                          {b.rarity}
                        </span>
                      </span>
                    </span>
                    <span className="flex items-center gap-1 text-[10px]">
                      <Icon name="trophy" className="size-3 text-accent" />
                      {b.trophies}
                    </span>
                    <span
                      className={`text-[10px] ${b.power === 11 ? "text-purple" : "text-muted"}`}
                    >
                      ϟ {b.power}
                    </span>
                    <span className="text-[10px] text-success">{b.win}%</span>
                    <Icon name="chevron" className="size-3 text-muted" />
                  </button>
                ))}
                {!roster.length && (
                  <p className="p-8 text-center text-xs text-muted">
                    No brawlers match your search.
                  </p>
                )}
                <div className="border-t border-border px-5 py-3 text-[9px] text-muted">
                  Sample roster · Win rates based on demo battles
                </div>
              </section>
            )}

            {(active === "Overview" || active === "Events & maps") && (
              <section className={panel}>
                <div className="flex items-center justify-between p-5 pb-4">
                  <h2 className="text-sm font-semibold">Find your next win</h2>
                  <span className="rounded bg-success/10 px-2 py-1 text-[8px] font-semibold tracking-wider text-success">
                    MAP PICKS
                  </span>
                </div>
                <p className="px-5 pb-4 text-[11px] text-muted">
                  The right brawler. The right battlefield.
                </p>
                {[
                  {
                    mode: "Gem Grab",
                    map: "Hard Rock Mine",
                    color: "text-purple",
                    bg: "bg-purple/10",
                    symbol: "◆",
                    picks: [brawlers[0], brawlers[5], brawlers[4]],
                    tip: "Control the middle. Keep your gem carrier safe.",
                  },
                  {
                    mode: "Brawl Ball",
                    map: "Backyard Bowl",
                    color: "text-blue",
                    bg: "bg-blue/10",
                    symbol: "◉",
                    picks: [brawlers[1], brawlers[2], brawlers[6]],
                    tip: "Use the open lanes to pressure from a distance.",
                  },
                  {
                    mode: "Knockout",
                    map: "Belle’s Rock",
                    color: "text-danger",
                    bg: "bg-danger/10",
                    symbol: "✦",
                    picks: [brawlers[3], brawlers[4], brawlers[7]],
                    tip: "Hold your angles and save your escape ability.",
                  },
                ].map((event) => (
                  <div
                    key={event.mode}
                    className="mx-5 flex items-center gap-3 border-t border-border py-3.5"
                  >
                    <span
                      className={`flex size-10 shrink-0 items-center justify-center rounded-lg text-2xl ${event.color} ${event.bg}`}
                    >
                      {event.symbol}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[11px] font-semibold">
                        {event.mode}
                      </div>
                      <div className="mt-1 text-[10px] text-muted">
                        {event.map}
                      </div>
                      {active === "Events & maps" && (
                        <p className="mt-2 text-xs text-muted">{event.tip}</p>
                      )}
                    </div>
                    <div className="flex -space-x-1.5">
                      {event.picks.map((b) => (
                        <button
                          key={b.name}
                          title={`View ${b.name}`}
                          onClick={() => setSelected(b)}
                          className="rounded-lg border-2 border-surface transition hover:-translate-y-1"
                        >
                          <Portrait brawler={b} size={29} />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                <div className="flex items-center gap-1.5 rounded-b-xl border-t border-border bg-raised/30 px-5 py-3 text-[9px] text-muted">
                  <Icon name="clock" className="size-3" />
                  Illustrative rotation · Not live event data
                </div>
              </section>
            )}
          </div>

          {active === "Battle insights" && (
            <section className={`${panel} p-5`}>
              <div className="mb-6 flex justify-between">
                <h2 className="font-semibold">Performance by brawler</h2>
                <select
                  aria-label="Battle period"
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  className="rounded border border-border bg-raised px-3 py-1 text-xs"
                >
                  <option>7 days</option>
                  <option>30 days</option>
                </select>
              </div>
              <p className="mb-6 text-xs text-muted">
                Demo win rates ·{" "}
                {period === "7 days" ? "Last 7 days" : "Last 30 days"} · Use
                these patterns to choose your next push.
              </p>
              <div className="space-y-5">
                {brawlers.slice(0, 5).map((b) => (
                  <div key={b.name} className="flex items-center gap-4">
                    <Portrait brawler={b} size={36} />
                    <span className="w-12 text-xs">{b.name}</span>
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-raised">
                      <div
                        className={`h-full rounded-full ${b.color}`}
                        style={{
                          width: `${period === "7 days" ? b.win : b.win - 3.2}%`,
                        }}
                      />
                    </div>
                    <span className="w-14 text-right text-xs text-success">
                      {(period === "7 days" ? b.win : b.win - 3.2).toFixed(1)}%
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
            </>
          )}
          <footer className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-[9px] text-muted">
            <span>Built for the grind. Made for the brawlers.</span>
            <span>
              Unofficial fan content · Not endorsed by Supercell.{" "}
              <a
                href="https://supercell.com/en/fan-content-policy/"
                target="_blank"
                rel="noreferrer"
                className="ml-1 underline underline-offset-2 hover:text-foreground"
              >
                Fan Content Policy ↗
              </a>
            </span>
          </footer>
        </main>
      </div>

      {(selected || profileOpen) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 p-5 backdrop-blur-sm"
          onClick={() => {
            setSelected(null);
            setProfileOpen(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label={
              selected ? `${selected.name} insights` : "Player account"
            }
            className={`${panel} relative max-h-[90vh] w-full max-w-md overflow-y-auto p-7 shadow-2xl`}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setSelected(null);
                setProfileOpen(false);
              }
            }}
          >
            <button
              autoFocus
              onClick={() => {
                setSelected(null);
                setProfileOpen(false);
              }}
              aria-label="Close dialog"
              className="absolute top-4 right-4 rounded p-1 text-muted hover:bg-raised"
            >
              <Icon name="close" />
            </button>
            {selected ? (
              <>
                <div className="mb-5 flex items-center gap-4">
                  <Portrait brawler={selected} size={72} />
                  <div>
                    <div className={`${small} text-accent`}>
                      {selected.rarity}
                    </div>
                    <h2 className="mt-1 font-display text-3xl uppercase">
                      {selected.name}
                    </h2>
                    <p className="text-xs text-muted">{selected.role}</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-2 rounded-lg bg-raised p-4 text-center">
                  {[
                    ["Trophies", selected.trophies],
                    ["Power", selected.power],
                    ["Win rate", `${selected.win}%`],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <div className="font-display text-xl">{value}</div>
                      <div className="mt-1 text-[10px] text-muted">{label}</div>
                    </div>
                  ))}
                </div>
                <h3 className="mt-6 text-sm font-semibold">
                  {selected.power < 11
                    ? "Make your next upgrade count."
                    : "Ready for your next trophy push."}
                </h3>
                <p className="mt-2 text-xs leading-6 text-muted">
                  {selected.power < 11
                    ? `Bring ${selected.name} from Power ${selected.power} to Power 11 for ${selected.cost.toLocaleString()} coins. Gadgets, gears, and star powers are not included.`
                    : `${selected.name} has reached Power 11. Try the recommended map picks to put that power to work.`}
                </p>
                {selected.power < 11 && (
                  <button
                    className={`${button} mt-5 w-full`}
                    onClick={() => togglePlan(selected.name)}
                  >
                    <Icon
                      name={planned.includes(selected.name) ? "check" : "bolt"}
                      className="size-4"
                    />
                    {planned.includes(selected.name)
                      ? "Added to plan · Click to remove"
                      : "Add to upgrade plan"}
                  </button>
                )}
                <p className="mt-4 text-[10px] text-muted">
                  Sample account insights. No in-game changes are made.
                </p>
              </>
            ) : (
              <>
                <div className="mb-4 flex size-14 items-center justify-center rounded-xl bg-accent/10 text-accent">
                  <Icon name="search" className="size-7" />
                </div>
                <h2 className="font-display text-2xl">
                  YOUR PLAYER. YOUR PROGRESS.
                </h2>
                <p className="mt-4 text-sm leading-6 text-muted">
                  Load a player by tag, or find their tag using BrawlFind’s
                  third-party name index. Selected profiles and recent battles
                  come from the official API. This is not an account login.
                </p>
                <form onSubmit={(event) => { event.preventDefault(); void loadPlayer(playerTag); }} className="mt-5">
                  <label htmlFor="player-tag" className="text-xs font-semibold">Player tag</label>
                  <input
                    id="player-tag"
                    value={playerTag}
                    onChange={(event) => { setPlayerTag(event.target.value); setLookupError(""); }}
                    placeholder="#2PP"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    required
                    aria-describedby={lookupError ? "lookup-error" : "lookup-help"}
                    aria-invalid={Boolean(lookupError)}
                    className="mt-2 w-full rounded-lg border border-border bg-background px-4 py-3 text-sm uppercase outline-none focus:border-accent"
                  />
                  <p id="lookup-help" className="mt-2 text-[10px] leading-5 text-muted">Include or omit the #. Your API credential stays on the server.</p>
                  {lookupError && <p id="lookup-error" role="alert" className="mt-3 text-xs leading-6 text-danger">{lookupError}</p>}
                  <button type="submit" disabled={loadingPlayer} className={`${button} mt-4 w-full disabled:cursor-wait disabled:opacity-60`}>
                    {loadingPlayer ? "Loading player…" : "Load player"} <Icon name="arrow" className="size-4" />
                  </button>
                  <span role="status" className="sr-only">{loadingPlayer ? "Loading official player profile and recent battles" : ""}</span>
                </form>
                <PlayerNameSearch onSelect={async (tag) => { setPlayerTag(tag); await loadPlayer(tag); }} loadingPlayer={loadingPlayer} />
                <button
                  className="mt-4 w-full text-xs text-muted hover:text-foreground"
                  onClick={() => {
                    setLiveData(null);
                    setProfileOpen(false);
                    setLookupError("");
                  }}
                >
                  {liveData ? "Return to demo account" : "Explore demo account"}
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
