import Image from "next/image";

const rankedLeagues = ["bronze", "silver", "gold", "diamond", "mythic", "legendary", "masters"] as const;

export default function RankedBadge({ tier }: { tier?: number }) {
  if (typeof tier !== "number" || !Number.isInteger(tier) || tier < 1 || tier > 19) {
    return <span aria-label="Rank not reported" className="text-muted">—</span>;
  }
  const league = rankedLeagues[Math.floor((tier - 1) / 3)];
  const division = tier === 19 ? "" : ["I", "II", "III"][(tier - 1) % 3];
  const label = `${league[0].toUpperCase()}${league.slice(1)}${division ? ` ${division}` : ""}`;
  return <span aria-label={label} title={label} className="inline-flex min-w-9 flex-col items-center">
    <Image src={`/fankit/ranks/icon_ranked_${league}.png`} alt="" width={32} height={24} className="h-6 w-8 object-contain" />
    {division && <span className="text-[10px] leading-3 text-blue">{division}</span>}
  </span>;
}
