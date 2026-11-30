"use client";

import Image from "next/image";
import { useState } from "react";
import mapAssets from "../../public/fankit/maps/catalog.json";

type MapEvent = { id?: number; map?: string; mode?: string };
type MapArtwork = (typeof mapAssets.assets)[number];
const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, "");
const assetsById = new Map<number, MapArtwork>(mapAssets.assets.map((asset) => [asset.id, asset]));
const mapsById = new Map(mapAssets.maps.map((map) => [map.id, map]));
const mapsByName = new Map<string, (typeof mapAssets.maps)[number][]>();
const modeAssets: Record<string, number> = mapAssets.modeAssets;
type ResolvedMapArtwork = MapArtwork & { scope: "environment" | "mode" | "general" };
for (const map of mapAssets.maps) {
  const key = normalize(map.title);
  const matches = mapsByName.get(key);
  if (matches) matches.push(map);
  else mapsByName.set(key, [map]);
}

function resolveMap(event: MapEvent) {
  const byId = event.id ? mapsById.get(event.id) : undefined;
  if (byId) return byId;
  if (!event.map) return undefined;
  const matches = mapsByName.get(normalize(event.map));
  if (!matches) return undefined;
  const modeMatches = event.mode ? matches.filter((map) => normalize(map.mode) === normalize(event.mode!)) : matches;
  // Never choose a different environment when a name is ambiguous across modes.
  if (!modeMatches.length) return undefined;
  const candidates = modeMatches;
  return candidates.every((map) => map.assetId === candidates[0].assetId) ? candidates[0] : undefined;
}

/** Returns local FanKit artwork with an explicit environment, mode or general scope. */
export function resolveMapArt(event: MapEvent): ResolvedMapArtwork | undefined {
  const map = resolveMap(event);
  const environment = map?.assetId ? assetsById.get(map.assetId) : undefined;
  if (environment?.renderPath) return { ...environment, scope: "environment" };
  const mode = modeAssets[normalize(event.mode ?? map?.mode ?? "")];
  const modeArtwork = mode ? assetsById.get(mode) : undefined;
  if (modeArtwork?.renderPath) return { ...modeArtwork, scope: "mode" };
  const general = assetsById.get(mapAssets.fallbackAssetId);
  return general?.renderPath ? { ...general, scope: "general" } : undefined;
}

const modeColors: Record<string, string> = {
  gemgrab: "#c974ff", brawlball: "#70d0fa", brawlball5v5: "#70d0fa",
  showdown: "#a5d96c", soloshowdown: "#a5d96c", duoshowdown: "#a5d96c", trioshowdown: "#a5d96c",
  knockout: "#ffb46b", knockout5v5: "#ffb46b", bounty: "#77d7ef", wipeout: "#77d7ef",
  heist: "#e88fba", hotzone: "#ff8e81", duels: "#f3b960", brawlhockey: "#8dcdff",
};

export function MapArt({ event, className = "" }: { event: MapEvent; className?: string }) {
  const artwork = resolveMapArt(event);
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const source = artwork?.renderPath;
  const visible = source && failedSource !== source;
  const color = modeColors[normalize(event.mode ?? "")] ?? "#8cb9cf";
  const artworkLabel = artwork?.scope === "environment" ? "Environment artwork" : artwork?.scope === "mode" ? "Game-mode artwork" : "Brawl Stars artwork";

  return <div className={`relative isolate min-h-24 overflow-hidden bg-[#111b24] ${className}`}>
    <div aria-hidden="true" className="absolute inset-0" style={{ background: `radial-gradient(ellipse at 20% 0%, ${color}35, transparent 70%), linear-gradient(135deg, #17232b, #0c131b)` }} />
    {visible ? <Image
      src={source}
      alt={`${artwork?.scope === "environment" ? event.map ?? "Map" : artwork?.scope === "mode" ? event.mode ?? "Game mode" : "Brawl Stars"} decorative artwork from Supercell FanKit, not a map layout`}
      fill
      sizes="(min-width: 1280px) 40vw, (min-width: 768px) 50vw, 100vw"
      onError={() => setFailedSource(source)}
      className="object-cover"
    /> : <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center opacity-45">
      <span className="relative flex h-16 w-16 rotate-12 items-center justify-center rounded-2xl border" style={{ borderColor: `${color}80`, backgroundColor: `${color}12` }}>
        <span className="h-6 w-6 -rotate-12 rounded-full border-2" style={{ borderColor: color }} />
        <span className="absolute -right-2 -top-2 h-3 w-3 rounded-full" style={{ backgroundColor: color }} />
      </span>
    </div>}
    <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/5 to-transparent" />
    <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 text-[9px] font-medium tracking-wide text-white/90">
      <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: color }} />
      {visible ? `${artworkLabel} · not map layout` : "Artwork unavailable"}
    </div>
  </div>;
}
