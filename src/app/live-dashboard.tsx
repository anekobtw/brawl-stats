"use client";

import Image from "next/image";
import { useState } from "react";
import portraitAssets from "../../public/fankit/portraits/manifest.json";
import starPowerAssets from "../../public/fankit/star-powers/manifest.json";
import equipmentAssets from "../../public/fankit/equipment/manifest.json";
import extraGadgets from "../../public/fankit/equipment/extra-gadgets.json";
import equipmentCatalog from "../../public/fankit/equipment/catalog.json";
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
const portraitPaths: Record<string, string> = portraitAssets;
const starPowerPaths: Record<string, string> = starPowerAssets;
const gadgetPaths: Record<string, string> = { ...equipmentAssets.gadgets, ...extraGadgets };
const gearPaths: Record<string, string> = equipmentAssets.gears;
const hyperchargePaths: Record<string, string> = equipmentAssets.hypercharges;
type EquipmentItem = { id: number; name: string };
const availableEquipment: Record<string, {
  starPowers: EquipmentItem[];
  gadgets: EquipmentItem[];
  hyperCharges: EquipmentItem[];
  gears: EquipmentItem[];
}> = equipmentCatalog;

function TrophyIcon() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" className="inline-block size-4 shrink-0 text-accent" fill="currentColor"><path d="M7 2h10v3h4v4a5 5 0 0 1-5 5h-.1a6 6 0 0 1-2.9 2.9V20h4v2H7v-2h4v-3.1A6 6 0 0 1 8.1 14H8a5 5 0 0 1-5-5V5h4V2Zm0 5H5v2a3 3 0 0 0 2.1 2.9A8 8 0 0 1 7 11V7Zm10 0v4c0 .3 0 .6-.1.9A3 3 0 0 0 19 9V7h-2Z" /></svg>;
}

function EquipmentStrip({ brawler }: { brawler: PlayerBrawler }) {
  const catalog = availableEquipment[brawler.id];
  const groups = [
    { key: "starPowers", label: "Star powers", owned: brawler.starPowers, available: catalog?.starPowers, paths: starPowerPaths },
    { key: "gadgets", label: "Gadgets", owned: brawler.gadgets, available: catalog?.gadgets, paths: gadgetPaths },
    { key: "hyperCharges", label: "Hypercharge", owned: brawler.hyperCharges, available: catalog?.hyperCharges, paths: hyperchargePaths },
    { key: "gears", label: "Gears", owned: brawler.gears, available: catalog?.gears, paths: gearPaths },
  ];

  return <div aria-label="Brawler equipment" className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-4 rounded-lg border border-border bg-background/60 px-4 py-5">
    {groups.map(({ key, label, owned, available, paths }) => {
      const ownedIds = new Set(owned?.map((item) => item.id));
      const items = Array.from(new Map([...(available ?? []), ...(owned ?? [])].map((item) => [item.id, item])).values());
      items.sort((a, b) => Number(ownedIds.has(b.id)) - Number(ownedIds.has(a.id)));
      if (!items.length) return null;
      return <ul key={key} aria-label={label} className={`flex flex-wrap items-center gap-1 ${key === "gears" ? "sm:ml-auto" : ""}`}>
        {items.map((item) => {
          const isOwned = owned === undefined ? undefined : ownedIds.has(item.id);
          const status = isOwned === undefined ? "Ownership unavailable" : isOwned ? "Owned" : "Not owned";
          const description = `${label}: ${item.name} — ${status}`;
          const src = paths[key === "gears" ? item.name.toUpperCase() : key === "hyperCharges" ? brawler.id : item.id];
          return <li key={item.id}>
            <span role="img" tabIndex={0} aria-label={description} title={description} className="group relative flex size-11 items-center justify-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-accent">
              <span className={`flex size-10 items-center justify-center ${isOwned === false ? "opacity-30 grayscale" : isOwned === undefined ? "opacity-50 grayscale" : ""}`}>
                {src ? <Image src={src} alt="" width={40} height={40} unoptimized className="size-10 object-contain" /> : key === "hyperCharges" ? <svg aria-hidden="true" viewBox="0 0 40 40" className="size-10 text-purple" fill="currentColor"><path d="M23 2 7 23h11l-2 15 17-23H22l1-13Z" /></svg> : <span className="text-center text-[9px] leading-3 text-muted">{item.name}</span>}
              </span>
              {isOwned === false && <svg aria-hidden="true" viewBox="0 0 24 24" className="absolute size-5 text-foreground drop-shadow-[0_1px_2px_black]" fill="currentColor"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h1Zm2 0h6V7a3 3 0 0 0-6 0v3Zm2 4v4h2v-4h-2Z" /></svg>}
              <span aria-hidden="true" className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden w-max max-w-48 -translate-x-1/2 rounded-md border border-border bg-surface px-2 py-1 text-center text-[10px] leading-4 text-foreground shadow-lg group-hover:block group-focus-visible:block">{item.name}<br />{status}</span>
            </span>
          </li>;
        })}
      </ul>;
    })}
  </div>;
}

export function PlayerPortrait({ brawler, size = 40 }: { brawler?: { id: number; name: string }; size?: number }) {
  const src = brawler ? portraitPaths[brawler.id] : undefined;
  if (!src) {
    return <span role="img" aria-label={brawler?.name ?? "Player"} className="inline-flex shrink-0 items-center justify-center rounded-lg bg-raised text-muted" style={{ width: size, height: size }}><svg aria-hidden="true" viewBox="0 0 24 24" className="size-2/3" fill="currentColor"><circle cx="12" cy="8" r="4" /><path d="M3 22v-3a9 9 0 0 1 18 0v3H3Z" /></svg></span>;
  }
  return <Image src={src} alt={brawler!.name} width={size} height={size} unoptimized className="shrink-0 rounded-lg bg-raised object-cover" />;
}

export default function LiveDashboard({ data, active, onNavigate }: {
  data: PlayerData;
  active: string;
  onNavigate: (section: string) => void;
}) {
  const { player, battles } = data;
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
  const roster = [...performance].sort((a, b) => b.brawler.trophies - a.brawler.trophies);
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

    {(active === "Overview" || active === "Brawlers") && <section aria-label="Brawlers by trophies" className={`${panel} overflow-hidden`}>
      {roster.length > 0 && <div aria-label="Top three brawlers by trophies" className="grid grid-cols-3 items-end gap-2 px-3 pt-5 pb-5 sm:gap-4 sm:px-5">
        {roster.slice(0, 3).map(({ brawler: b, rate }, index) => <button key={b.id} onClick={() => setSelected(b)} aria-label={`Rank ${index + 1}: ${b.name}, ${b.trophies} trophies, Power ${b.power}`} className={`group min-w-0 overflow-hidden rounded-xl border text-center transition hover:-translate-y-1 ${index === 0 ? "order-2 border-accent/50 bg-linear-to-b from-accent/10 to-raised/30" : index === 1 ? "order-1 border-blue/25 bg-linear-to-b from-blue/5 to-raised/30" : "order-3 border-purple/25 bg-linear-to-b from-purple/5 to-raised/30"}`}>
          <div className={`flex flex-col items-center px-2 pb-3 ${index === 0 ? "pt-5" : "pt-4"}`}>
            <div className={`rounded-2xl border p-1.5 shadow-lg transition group-hover:scale-105 ${index === 0 ? "border-accent/60 bg-accent/10" : "border-border bg-surface"}`}><PlayerPortrait brawler={b} size={index === 0 ? 88 : 64} /></div>
            <span className="mt-3 block w-full truncate font-display text-base sm:text-xl">{b.name}</span>
            <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-bold text-accent sm:text-lg"><TrophyIcon />{b.trophies.toLocaleString()}</span>
            <span className="mt-1 text-[9px] text-muted">Power {b.power}{rate !== null ? ` · ${rate.toFixed(1)}% wins` : ""}</span>
          </div>
          <div className={`flex items-center justify-center border-t font-display ${index === 0 ? "h-14 border-accent/25 bg-accent/10 text-3xl text-accent" : index === 1 ? "h-9 border-blue/15 bg-blue/5 text-xl text-blue" : "h-7 border-purple/15 bg-purple/5 text-lg text-purple"}`}>{index + 1}</div>
        </button>)}
      </div>}
      {roster.slice(3, active === "Overview" ? 10 : undefined).map(({ brawler: b, rate, count }, index) => <button key={b.id} onClick={() => setSelected(b)} aria-label={`Rank ${index + 4}: ${b.name}, ${b.trophies} trophies, Power ${b.power}`} className="grid w-full grid-cols-[24px_minmax(0,1fr)_76px_32px_48px] items-center gap-2 border-t border-border px-3 py-3 text-left hover:bg-raised/50 sm:px-5">
        <span className="font-display text-base text-muted">{String(index + 4).padStart(2, "0")}</span><span className="flex min-w-0 items-center gap-3"><PlayerPortrait brawler={b} size={32} /><span className="truncate text-[11px] font-semibold">{b.name}</span></span><span className="inline-flex items-center gap-1 text-[11px]"><TrophyIcon />{b.trophies.toLocaleString()}</span><span aria-label={`Power ${b.power}`} className="text-[11px] text-purple">{b.power}</span><span aria-label="Recent win rate" className="text-[10px] text-success" title={`${count} recent battles with a result`}>{rate === null ? "—" : `${rate.toFixed(1)}%`}</span>
      </button>)}
      {!roster.length && <p className="p-8 text-center text-xs text-muted">No owned brawlers were returned.</p>}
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
      <p className="mt-4 text-[10px] leading-5 text-muted">Recent samples are not all-time win rates. In multi-brawler battles the result is attributed to each reported brawler. Artwork is decorative: a map environment, game-mode banner or general Brawl Stars artwork, not the playable layout.</p>
    </section>}

    {active === "Events & maps" && <section className={`${panel} p-5`}>
      <h2 className="text-sm font-semibold">Maps in your recent battles</h2>
      <p className="mt-2 mb-4 text-xs leading-6 text-muted">Observed in this player’s battle log, not the current event rotation. No recommended picks or map win rates are inferred.</p>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{latestMaps.map((item) => <article key={`${item.event.id}-${item.event.map}`} className="overflow-hidden rounded-xl border border-border bg-background/40"><MapArt event={{ ...item.event, mode: item.event.mode ?? item.battle.mode }} className="h-44 w-full" /><div className="p-4"><div className="text-[9px] font-bold uppercase tracking-[.15em] text-purple">{modeName(item.event.mode ?? item.battle.mode)}</div><h3 className="mt-2 font-display text-xl">{item.event.map ?? "Map not provided"}</h3><p className="mt-3 text-[10px] text-muted">Observed in your recent battles · Decorative artwork, not map layout</p></div></article>)}</div>
      {!latestMaps.length && <p className="text-xs text-muted">No map data is available in the returned battle log.</p>}
    </section>}

    {selected && <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 p-5 backdrop-blur-sm" onClick={() => setSelected(null)}>
      <section role="dialog" aria-modal="true" aria-label={`${selected.name} details`} onClick={(event) => event.stopPropagation()} onKeyDown={(event) => { if (event.key === "Escape") setSelected(null); }} className={`${panel} relative max-h-[85vh] w-full max-w-3xl overflow-y-auto p-5 sm:p-7`}>
        <button autoFocus aria-label="Close brawler details" onClick={() => setSelected(null)} className="absolute top-4 right-4 rounded px-2 py-1 text-muted hover:bg-raised">✕</button>
        <div className="flex items-center gap-4"><PlayerPortrait brawler={selected} size={64} /><h2 className="font-display text-2xl">{selected.name}</h2></div>
        <dl className="mt-5 grid grid-cols-3 gap-3 rounded-lg bg-raised p-4">{[["Trophies", selected.trophies], ["Personal best", selected.highestTrophies], ["Power", selected.power]].map(([label, value]) => <div key={label}><dt className="text-[10px] text-muted">{label}</dt><dd className="mt-2 flex items-center gap-1.5 text-lg">{label !== "Power" && <TrophyIcon />}{Number(value).toLocaleString()}</dd></div>)}</dl>
        <EquipmentStrip brawler={selected} />
        {selected.power < 11 && <button onClick={() => togglePlan(selected.id)} aria-pressed={planned.includes(selected.id)} className={`${button} mt-6 w-full`}>{planned.includes(selected.id) ? "Remove from upgrade shortlist" : "Add to upgrade shortlist"}</button>}
        <p className="mt-4 text-[10px] leading-5 text-muted">Official owned-brawler data. The shortlist is local to this loaded profile; it does not spend resources or change your game account.</p>
      </section>
    </div>}
  </div>;
}
