"use client";

import Image from "next/image";
import { useState } from "react";
import fanAssets from "../../public/fankit/manifest.json";
import type { Player } from "./player-data";

export default function ProfileAvatar({ player, size = 40 }: { player: Pick<Player, "name" | "icon">; size?: number }) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  const icons: Record<string, string> = fanAssets.playerIcons;
  const source = player.icon ? icons[player.icon.id] : undefined;
  if (!source || failedSource === source) {
    return <span aria-label={`${player.name} avatar unavailable`} className="inline-flex shrink-0 items-center justify-center rounded-lg bg-raised text-xs font-bold text-accent" style={{ width: size, height: size }}>{player.name.slice(0, 2)}</span>;
  }
  return <Image src={source} alt={`${player.name} avatar`} width={size} height={size} onError={() => setFailedSource(source)} className="shrink-0 rounded-lg bg-raised object-cover" />;
}
