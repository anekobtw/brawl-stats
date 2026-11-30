import { load } from "cheerio";

const headers = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const name = (params.get("name") ?? "").trim();
  const page = Number(params.get("page") ?? "1");
  if (name.length < 2 || name.length > 40 || !Number.isSafeInteger(page) || page < 1 || page > 10000) {
    return Response.json({ error: "Enter a player name between 2 and 40 characters and a valid search page." }, { status: 400, headers });
  }
  const source = `https://www.brawlfind.com/search/player/${encodeURIComponent(name)}/0-200000${page > 1 ? `/${page}` : ""}`;
  let response: Response;
  try {
    response = await fetch(source, { next: { revalidate: 60 }, signal: AbortSignal.timeout(12000) });
  } catch {
    return Response.json({ error: "BrawlFind name search could not be reached or timed out. Player-tag lookup is still available." }, { status: 502, headers });
  }
  if (!response.ok) {
    const error = response.status === 404
      ? "BrawlFind returned no search page for this name. Its index may not contain this player; try their tag instead."
      : response.status === 429
        ? "BrawlFind is limiting search requests. Please try later or use a player tag."
        : "BrawlFind name search is currently unavailable. Please use a player tag.";
    return Response.json({ error }, { status: response.status === 429 ? 429 : 502, headers });
  }
  const $ = load(await response.text());
  if ($("#vSearchBy").attr("mydata") !== "Player") {
    return Response.json({ error: "BrawlFind's search page format changed or access was blocked. Please use a player tag." }, { status: 502, headers });
  }
  const players: { tag: string; name: string; trophies: number; iconId?: number }[] = [];
  $(".card-body").each((_, element) => {
    const card = $(element);
    const href = card.find('a[href^="/player/"]').first().attr("href");
    const tag = href?.match(/^\/player\/([0289PYLQGRJCUV]+)$/)?.[1];
    const displayName = card.find(".card-title").text().trim();
    const trophies = Number(card.find(".text-trophies").text().replace(/,/g, "").trim());
    const image = card.closest(".card").find('img[src*="/profiles/"]').attr("src");
    const icon = image?.match(/\/profiles\/(\d+)\.webp(?:\?|$)/)?.[1];
    if (tag && displayName && Number.isFinite(trophies) && !players.some((player) => player.tag === `#${tag}`)) {
      players.push({ tag: `#${tag}`, name: displayName, trophies, ...(icon ? { iconId: Number(icon) } : {}) });
    }
  });
  if (!players.length && $(".card-title").length) {
    return Response.json({ error: "BrawlFind results could not be read. Please use a player tag." }, { status: 502, headers });
  }
  return Response.json({ players, page, hasMore: $("#btnNext").length > 0, source }, { headers });
}
