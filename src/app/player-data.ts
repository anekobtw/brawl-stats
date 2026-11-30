export type PlayerBrawler = {
  id: number;
  name: string;
  power: number;
  rank?: number;
  trophies: number;
  highestTrophies: number;
  gadgets: { id: number; name: string }[];
  starPowers: { id: number; name: string }[];
  hyperCharges?: { id: number; name: string }[];
  gears?: { id: number; name: string; level?: number }[];
};

export type Player = {
  tag: string;
  name: string;
  icon?: { id: number };
  expLevel: number;
  trophies: number;
  highestTrophies: number;
  "3vs3Victories": number;
  soloVictories: number;
  duoVictories: number;
  rankedRank?: number;
  rankedRankName?: string;
  rankedElo?: number;
  highestAllTimeRankedRank?: number;
  highestAllTimeRankedRankName?: string;
  highestAllTimeRankedElo?: number;
  club?: { tag?: string; name?: string };
  brawlers: PlayerBrawler[];
};

export type BattleParticipant = {
  tag: string;
  name: string;
  brawler?: { id: number; name: string; power?: number; trophies?: number };
  brawlers?: { id: number; name: string; power?: number; trophies?: number }[];
  bannedBrawler?: { id: number; name: string };
  stats?: {
    kills?: number;
    deaths?: number;
    damageDealt?: number;
    healing?: number;
    damageTaken?: number;
    modeStat?: { type: string; value: number };
  };
};

export type Battle = {
  battleTime: string;
  event: { id: number; mode?: string; map?: string };
  battle: {
    mode?: string;
    type?: string;
    result?: string;
    rank?: number;
    trophyChange?: number;
    duration?: number;
    starPlayer?: BattleParticipant | null;
    teams?: BattleParticipant[][];
    players?: BattleParticipant[];
  };
};

export type PlayerData = {
  player: Player;
  battles: Battle[];
  battlelogWarning: string | null;
  fetchedAt: string;
};

export function battleBrawlers(item: Battle, tag: string) {
  const participants = item.battle.teams?.flat() ?? item.battle.players ?? [];
  const participant = participants.find((entry) => entry.tag === tag);
  return participant?.brawlers ?? (participant?.brawler ? [participant.brawler] : []);
}

export function recentResults(battles: Battle[]) {
  const decided = battles.filter((item) =>
    ["victory", "defeat", "draw"].includes(item.battle.result ?? ""),
  );
  const wins = decided.filter((item) => item.battle.result === "victory").length;
  return {
    count: decided.length,
    wins,
    rate: decided.length ? (wins / decided.length) * 100 : null,
  };
}

export function modeName(value?: string) {
  return value ? value.replace(/([a-z])([A-Z])/g, "$1 $2") : "Unknown mode";
}

export function battleDate(value: string) {
  const match = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})/.exec(value);
  if (!match) return null;
  const [, year, month, day, hour, minute, second] = match;
  return new Date(`${year}-${month}-${day}T${hour}:${minute}:${second}Z`);
}
