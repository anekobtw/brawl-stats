"use client";

import Image from "next/image";
import { useState } from "react";
import fanAssets from "../../public/fankit/manifest.json";
import { MapArt } from "./map-art";
import {
  battleBrawlers,
  battleDate,
  modeName,
  recentResults,
  type PlayerBrawler,
  type PlayerData,
} from "./player-data";

const panel = "rounded-xl border border-border bg-surface";
const button = "rounded-lg bg-accent px-4 py-2.5 text-xs font-bold text-ink transition hover:brightness-110";
const portraitPaths: Record<string, string> = fanAssets.brawlers;

export function PlayerPortrait({ brawler, size = 40 }: { brawler?: { id: number; name: string }; size?: number }) {
  const [failed, setFailed] = useState(false);
  if (!brawler || !portraitPaths[brawler.id] || failed) {
    return <span aria-label={brawler?.name ?? "Player"} className="inline-flex shrink-0 items-center justify-center rounded-lg bg-raised text-xs font-bold text-accent" style={{ width: size, height: size }}>{brawler?.name.slice(0, 2) ?? "BS"}</span>;
  }
  return <Image src={portraitPaths[brawler.id]} alt={brawler.name} width={size} height={size} onError={() => setFailed(true)} className="shrink-0 rounded-lg bg-raised object-cover" />;
}

export default function LiveDashboard({ data, active, onNavigate }: {
  data: PlayerData;
  active: string;
  onNavigate: (section: string) => void;
}) {
  const { player, battles } = data;
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All power levels");
  const [sort, setSort] = useState("Trophies");
  const [selected, setSelected] = useState<PlayerBrawler | null>(null);
  const [planned, setPlanned] = useState<number[]>([]);
  const results = recentResults(battles);
  const power11 = player.brawlers.filter((brawler) => brawler.power === 11).length;
  const trophyChanges = battles.filter((item) => typeof item.battle.trophyChange === "number");
  const trophyChange = trophyChanges.reduce((total, item) => total + (item.battle.trophyChange ?? 0), 0);
  const performance = player.brawlers.map((brawler) => {
    const played = battles.filter((item) => battleBrawlers(item, player.tag).some((b) => b.id === brawler.id));
    return { brawler, played: played.length, ...recentResults(played) };
  });
  const roster = performance.filter(({ brawler }) =>
    brawler.name.toLowerCase().includes(query.toLowerCase()) &&
    (filter !== "Below Power 11" || brawler.power < 11) &&
    (filter !== "Power 11" || brawler.power === 11),
  ).sort((a, b) => sort === "Power level"
    ? b.brawler.power - a.brawler.power
    : sort === "Recent win rate"
      ? (b.rate ?? -1) - (a.rate ?? -1)
      : b.brawler.trophies - a.brawler.trophies);
  const togglePlan = (id: number) => setPlanned((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const latestMaps = Array.from(new Map(battles.map((item) => [`${item.event.mode ?? item.battle.mode}:${item.event.map ?? item.event.id}`, item])).values());

  return <div className="space-y-6">
    {data.battlelogWarning && <p role="status" className="rounded-lg border border-accent/30 bg-accent/5 p-4 text-xs leading-6 text-accent">{data.battlelogWarning}</p>}
    {(active === "Overview" || active === "Battle insights") && <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {[
        { label: "Total trophies", value: player.trophies.toLocaleString(), note: `Personal best: ${player.highestTrophies.toLocaleString()}` },
        { label: "Brawlers unlocked", value: player.brawlers.length, note: "Owned brawlers returned by the API" },
        { label: "Power 11 brawlers", value: power11, note: `Of ${player.brawlers.length} owned · not full equipment completion` },
        { label: "Recent win rate", value: results.rate === null ? "—" : `${results.rate.toFixed(1)}%`, note: `${results.wins} wins / ${results.count} battles with a result` },
      ].map((stat) => <div key={stat.label} className={`${panel} p-4`}>
        <h2 className="text-[11px] text-muted">{stat.label}</h2>
        <div className="mt-4 font-display text-3xl text-accent">{stat.value}</div>
        <p className="mt-3 text-[10px] leading-5 text-muted">{stat.note}</p>
      </div>)}
    </section>}

    {(active === "Overview" || active === "Upgrade planner") && <section className="grid gap-5 xl:grid-cols-2">
      <div className={`${panel} p-5`}>
        <h2 className="text-sm font-semibold">Your account at a glance</h2>
        <p className="mt-2 text-xs leading-6 text-muted">Official lifetime victory counts. The API does not provide lifetime losses or an all-time win rate.</p>
        <dl className="mt-4 grid grid-cols-3 gap-3">
          {[["3v3 victories", player["3vs3Victories"]], ["Solo victories", player.soloVictories], ["Duo victories", player.duoVictories]].map(([label, value]) => <div key={label}><dt className="text-[10px] text-muted">{label}</dt><dd className="mt-2 font-display text-2xl">{Number(value).toLocaleString()}</dd></div>)}
        </dl>
      </div>
      <div className={`${panel} p-5`}>
        <h2 className="text-sm font-semibold">Power-level progress</h2>
        <p className="mt-3 font-display text-3xl">{power11} / {player.brawlers.length} <span className="text-base text-muted">at Power 11</span></p>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-raised"><div className="h-full bg-accent" style={{ width: `${player.brawlers.length ? power11 / player.brawlers.length * 100 : 0}%` }} /></div>
        <p className="mt-3 text-[11px] leading-6 text-muted">Power level only, not a maxed-account percentage. Coins, power points, hypercharges and upgrade budgets are not available from the player API.</p>
        <button className="mt-3 text-xs font-semibold text-accent" onClick={() => onNavigate("Upgrade planner")}>Manage your upgrade shortlist →</button>
      </div>
    </section>}

    {active === "Upgrade planner" && <section className={`${panel} p-5`}>
      <h2 className="text-sm font-semibold">Your upgrade shortlist · {planned.length} selected</h2>
      <p className="mt-2 mb-5 text-xs leading-6 text-muted">Choose from your actual brawlers below Power 11. This local shortlist makes no in-game changes; resource balances and costs are not provided by the API.</p>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {player.brawlers.filter((b) => b.power < 11).map((b) => <button key={b.id} aria-pressed={planned.includes(b.id)} onClick={() => togglePlan(b.id)} className={`flex items-center gap-3 rounded-lg border p-3 text-left ${planned.includes(b.id) ? "border-accent bg-accent/5" : "border-border hover:bg-raised"}`}>
          <PlayerPortrait brawler={b} /><span className="flex-1 text-xs font-semibold">{b.name}<span className="mt-1 block text-[10px] font-normal text-muted">Power {b.power} · {b.trophies} trophies</span></span><span className="text-accent">{planned.includes(b.id) ? "✓" : "+"}</span>
        </button>)}
      </div>
      {!player.brawlers.some((b) => b.power < 11) && <p className="text-xs text-muted">All returned brawlers are at Power 11.</p>}
    </section>}

    {(active === "Overview" || active === "Brawlers") && <section className={`${panel} overflow-hidden`}>
      <div className="flex items-center justify-between gap-3 p-5">
        <h2 className="text-sm font-semibold">Your brawlers <span className="ml-2 text-[10px] text-muted">{active === "Overview" ? "Top 10" : `${roster.length} matching / ${player.brawlers.length} owned`}</span></h2>
        <button className="text-xs text-accent" onClick={() => onNavigate(active === "Overview" ? "Brawlers" : "Overview")}>{active === "Overview" ? "View all →" : "Back to overview"}</button>
      </div>
      <div className="flex flex-wrap gap-2 px-5 pb-4">
        <input aria-label="Search brawlers" placeholder="Search brawlers..." value={query} onChange={(event) => setQuery(event.target.value)} className="min-w-28 flex-1 rounded-lg border border-border bg-background px-3 py-2 text-xs outline-none focus:border-accent" />
        <select aria-label="Filter brawlers" value={filter} onChange={(event) => setFilter(event.target.value)} className="rounded-lg border border-border bg-surface px-2 py-2 text-xs text-muted">{["All power levels", "Below Power 11", "Power 11"].map((value) => <option key={value}>{value}</option>)}</select>
        <select aria-label="Sort brawlers" value={sort} onChange={(event) => setSort(event.target.value)} className="rounded-lg border border-border bg-surface px-2 py-2 text-xs text-muted">{["Trophies", "Power level", "Recent win rate"].map((value) => <option key={value}>{value}</option>)}</select>
      </div>
      {roster.length > 0 && <div aria-label={`Top three brawlers by ${sort.toLowerCase()}`} className="grid grid-cols-3 items-end gap-2 px-3 pt-3 pb-5 sm:gap-4 sm:px-5">
        {roster.slice(0, 3).map(({ brawler: b, rate }, index) => <button key={b.id} onClick={() => setSelected(b)} aria-label={`Rank ${index + 1}: ${b.name}, ${b.trophies} trophies, Power ${b.power}`} className={`group min-w-0 overflow-hidden rounded-xl border text-center transition hover:-translate-y-1 ${index === 0 ? "order-2 border-accent/50 bg-linear-to-b from-accent/10 to-raised/30" : index === 1 ? "order-1 border-blue/25 bg-linear-to-b from-blue/5 to-raised/30" : "order-3 border-purple/25 bg-linear-to-b from-purple/5 to-raised/30"}`}>
          <div className={`flex flex-col items-center px-2 pb-3 ${index === 0 ? "pt-5" : "pt-4"}`}>
            <span className={`mb-3 text-[9px] font-bold tracking-[.18em] ${index === 0 ? "text-accent" : index === 1 ? "text-blue" : "text-purple"}`}>{index === 0 ? "TOP BRAWLER" : `RANK 0${index + 1}`}</span>
            <div className={`rounded-2xl border p-1.5 shadow-lg transition group-hover:scale-105 ${index === 0 ? "border-accent/60 bg-accent/10" : "border-border bg-surface"}`}><PlayerPortrait brawler={b} size={index === 0 ? 88 : 64} /></div>
            <span className="mt-3 block w-full truncate font-display text-base sm:text-xl">{b.name}</span>
            <span className="mt-1 text-sm font-bold text-accent sm:text-lg">{b.trophies.toLocaleString()} <span className="text-[9px] font-normal text-muted">trophies</span></span>
            <span className="mt-1 text-[9px] text-muted">Power {b.power}{rate !== null ? ` · ${rate.toFixed(1)}% wins` : ""}</span>
          </div>
          <div className={`flex items-center justify-center border-t font-display ${index === 0 ? "h-14 border-accent/25 bg-accent/10 text-3xl text-accent" : index === 1 ? "h-9 border-blue/15 bg-blue/5 text-xl text-blue" : "h-7 border-purple/15 bg-purple/5 text-lg text-purple"}`}>{index + 1}</div>
        </button>)}
      </div>}
      {roster.length > 3 && <div className="grid grid-cols-[24px_1fr_60px_45px_65px] gap-2 bg-raised/40 px-3 py-3 text-[8px] text-muted sm:px-5 sm:text-[9px]"><span>RANK</span><span>BRAWLER</span><span>TROPHIES</span><span>POWER</span><span>RECENT WIN %</span></div>}
      {roster.slice(3, active === "Overview" ? 10 : undefined).map(({ brawler: b, rate, count }, index) => <button key={b.id} onClick={() => setSelected(b)} aria-label={`Rank ${index + 4}: ${b.name}, ${b.trophies} trophies, Power ${b.power}`} className="grid w-full grid-cols-[24px_1fr_60px_45px_65px] items-center gap-2 border-t border-border px-3 py-3 text-left hover:bg-raised/50 sm:px-5">
        <span className="font-display text-base text-muted">{String(index + 4).padStart(2, "0")}</span><span className="flex min-w-0 items-center gap-3"><PlayerPortrait brawler={b} size={32} /><span className="truncate text-[11px] font-semibold">{b.name}</span></span><span className="text-[11px]">{b.trophies.toLocaleString()}</span><span className="text-[11px] text-purple">{b.power}</span><span className="text-[10px] text-success" title={`${count} recent battles with a result`}>{rate === null ? "—" : `${rate.toFixed(1)}%`}</span>
      </button>)}
      {!roster.length && <p className="p-8 text-center text-xs text-muted">No brawlers match your search.</p>}
      <p className="border-t border-border p-4 text-[10px] leading-5 text-muted">Recent win rate uses only returned battles with victory, defeat or draw results; draws count as non-wins. Ranked placements without results are excluded. A dash means no result-bearing battles, not a 0% win rate.</p>
    </section>}

    {(active === "Overview" || active === "Battle insights") && <section className={`${panel} p-5`}>
      <h2 className="text-sm font-semibold">Recent battle insights</h2>
      <p className="mt-2 text-xs leading-6 text-muted">{battles.length} battles returned by the official battle log, not a fixed 7-day or 30-day history. {trophyChanges.length ? `Net trophy change: ${trophyChange > 0 ? "+" : ""}${trophyChange} across ${trophyChanges.length} battles reporting trophy changes.` : "No trophy changes are available in this log."}</p>
      {active === "Battle insights" && <div className="mt-5 space-y-3">
        {performance.filter((entry) => entry.played > 0).sort((a, b) => b.played - a.played).map(({ brawler, played, rate, count }) => <div key={brawler.id} className="flex items-center gap-3 rounded-lg bg-raised/50 p-3"><PlayerPortrait brawler={brawler} size={32} /><span className="flex-1 text-xs">{brawler.name}<span className="mt-1 block text-[10px] text-muted">{played} appearances · {count} with results</span></span><span className="text-xs text-success">{rate === null ? "No result" : `${rate.toFixed(1)}% wins`}</span></div>)}
      </div>}
      {!battles.length && <p className="mt-4 text-xs text-muted">{data.battlelogWarning ? "Battle insights are unavailable while the battle log cannot be loaded." : "No recent battles were returned for this player. Play a match and look up the player again to refresh."}</p>}
      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {battles.slice(0, active === "Overview" ? 5 : undefined).map((item, index) => {
          const owned = battleBrawlers(item, player.tag);
          const date = battleDate(item.battleTime);
          const mode = item.event.mode ?? item.battle.mode;
          const outcome = item.battle.result ?? (typeof item.battle.rank === "number" ? `Placement #${item.battle.rank}` : "No result");
          const outcomeStyle = item.battle.result === "victory" ? "border-success/30 bg-success/15 text-success" : item.battle.result === "defeat" ? "border-danger/30 bg-danger/15 text-danger" : "border-border bg-raised text-muted";
          return <article key={`${item.battleTime}-${index}`} className="overflow-hidden rounded-xl border border-border bg-background/40">
            <div className="relative overflow-hidden border-b border-border">
              <MapArt event={{ ...item.event, mode }} className="h-36 w-full sm:h-40" />
              <span className={`absolute top-3 right-3 rounded-md border px-2.5 py-1 text-[10px] font-bold capitalize shadow-lg backdrop-blur-md ${outcomeStyle}`}>{outcome}</span>
            </div>
            <div className="p-4">
              <div className="text-[9px] font-bold uppercase tracking-[.15em] text-purple">{modeName(mode)}</div>
              <h3 className="mt-1.5 truncate font-display text-xl">{item.event.map ?? "Map not provided"}</h3>
              <div className="mt-3 flex min-w-0 items-center gap-2">
                <div className="flex shrink-0 -space-x-1">{owned.map((b) => <span key={b.id} className="rounded-lg border-2 border-surface"><PlayerPortrait brawler={b} size={26} /></span>)}</div>
                <span className="truncate text-[10px] text-muted">{owned.map((b) => b.name).join(", ") || "Brawler not provided"}</span>
              </div>
              <div className="mt-4 flex items-end justify-between gap-2 border-t border-border pt-3">
                <div className="min-w-0 text-[9px] leading-5 text-muted"><div className="truncate">{item.battle.type ?? "Battle type not provided"}</div>{date ? <time dateTime={date.toISOString()}>{date.toLocaleString()}</time> : "Time not provided"}</div>
                {typeof item.battle.trophyChange === "number" && <div className={`shrink-0 text-right font-display text-xl ${item.battle.trophyChange > 0 ? "text-success" : item.battle.trophyChange < 0 ? "text-danger" : "text-muted"}`}>{item.battle.trophyChange > 0 ? "+" : ""}{item.battle.trophyChange}<span className="mt-0.5 block font-sans text-[8px] text-muted">TROPHIES</span></div>}
              </div>
            </div>
          </article>;
        })}
      </div>
      {active === "Overview" && battles.length > 5 && <button className="mt-4 text-xs text-accent" onClick={() => onNavigate("Battle insights")}>View all recent battles →</button>}
      <p className="mt-4 text-[10px] leading-5 text-muted">Recent samples are not all-time win rates. In multi-brawler battles the result is attributed to each reported brawler. Artwork shows the map environment, not its playable layout.</p>
    </section>}

    {active === "Events & maps" && <section className={`${panel} p-5`}>
      <h2 className="text-sm font-semibold">Maps in your recent battles</h2>
      <p className="mt-2 mb-4 text-xs leading-6 text-muted">Observed in this player’s battle log, not the current event rotation. No recommended picks or map win rates are inferred.</p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{latestMaps.map((item) => <article key={`${item.event.id}-${item.event.map}`} className="overflow-hidden rounded-xl border border-border bg-background/40"><MapArt event={{ ...item.event, mode: item.event.mode ?? item.battle.mode }} className="h-44 w-full" /><div className="p-4"><div className="text-[9px] font-bold uppercase tracking-[.15em] text-purple">{modeName(item.event.mode ?? item.battle.mode)}</div><h3 className="mt-2 font-display text-xl">{item.event.map ?? "Map not provided"}</h3><p className="mt-3 text-[10px] text-muted">Observed in your recent battles · Environment artwork</p></div></article>)}</div>
      {!latestMaps.length && <p className="text-xs text-muted">No map data is available in the returned battle log.</p>}
    </section>}

    {selected && <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 p-5 backdrop-blur-sm" onClick={() => setSelected(null)}>
      <section role="dialog" aria-modal="true" aria-label={`${selected.name} details`} onClick={(event) => event.stopPropagation()} onKeyDown={(event) => { if (event.key === "Escape") setSelected(null); }} className={`${panel} relative max-h-[85vh] w-full max-w-md overflow-y-auto p-7`}>
        <button autoFocus aria-label="Close brawler details" onClick={() => setSelected(null)} className="absolute top-4 right-4 rounded px-2 py-1 text-muted hover:bg-raised">✕</button>
        <div className="flex items-center gap-4"><PlayerPortrait brawler={selected} size={64} /><h2 className="font-display text-2xl">{selected.name}</h2></div>
        <dl className="mt-5 grid grid-cols-3 gap-3 rounded-lg bg-raised p-4">{[["Trophies", selected.trophies], ["Personal best", selected.highestTrophies], ["Power", selected.power]].map(([label, value]) => <div key={label}><dt className="text-[10px] text-muted">{label}</dt><dd className="mt-2 text-lg">{value}</dd></div>)}</dl>
        {[["Gadgets", selected.gadgets], ["Star powers", selected.starPowers], ["Gears", selected.gears ?? []]].map(([label, items]) => <div key={label as string} className="mt-5"><h3 className="text-xs font-semibold">{label as string}</h3><p className="mt-2 text-xs leading-6 text-muted">{(items as { name: string }[]).map((item) => item.name).join(", ") || "None reported"}</p></div>)}
        {selected.power < 11 && <button onClick={() => togglePlan(selected.id)} aria-pressed={planned.includes(selected.id)} className={`${button} mt-6 w-full`}>{planned.includes(selected.id) ? "Remove from upgrade shortlist" : "Add to upgrade shortlist"}</button>}
        <p className="mt-4 text-[10px] leading-5 text-muted">Official owned-brawler data. The shortlist is local to this loaded profile; it does not spend resources or change your game account.</p>
      </section>
    </div>}
  </div>;
}
