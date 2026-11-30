import type { Battle, Player, PlayerData } from "../../player-data";

const api = "https://api.brawlstars.com/v1";
const responseHeaders = { "Cache-Control": "no-store" };

class UpstreamError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function fetchOfficial<T>(path: string, token: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${api}${path}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(12000),
    });
  } catch {
    throw new UpstreamError("The Brawl Stars API could not be reached or timed out. Please try again.", 502);
  }

  if (!response.ok) {
    switch (response.status) {
      case 400:
        throw new UpstreamError("The Brawl Stars API rejected this player tag. Check the tag in your in-game profile.", 400);
      case 401:
        throw new UpstreamError("The server's Brawl Stars API token was rejected. The site operator must check its credentials.", 502);
      case 403:
        throw new UpstreamError("Brawl Stars API access was denied. The site operator must check the token and allow this server's outgoing IP in the developer portal.", 502);
      case 404:
        throw new UpstreamError(path.endsWith("/battlelog")
          ? "No recent battle log is available for this player."
          : "No player was found for that tag. Copy the tag from your in-game profile and try again.", 404);
      case 429:
        throw new UpstreamError("The Brawl Stars API rate limit was reached. Please try again later.", 429);
      case 503:
        throw new UpstreamError("The Brawl Stars API is temporarily unavailable or under maintenance. Please try again later.", 503);
      default:
        throw new UpstreamError("The Brawl Stars API returned an unexpected error. Please try again later.", 502);
    }
  }
  try {
    return await response.json() as T;
  } catch {
    throw new UpstreamError("The Brawl Stars API returned an unreadable response. Please try again later.", 502);
  }
}

export async function GET(request: Request) {
  const input = new URL(request.url).searchParams.get("tag") ?? "";
  const tag = input.trim().toUpperCase().replace(/^#/, "");
  if (!/^[0289PYLQGRJCUV]{3,15}$/.test(tag)) {
    return Response.json({ error: "Enter a valid player tag, for example #2PP. Use the tag, not your player name." }, { status: 400, headers: responseHeaders });
  }
  const token = process.env.BRAWL_STARS_API_TOKEN?.trim();
  if (!token) {
    return Response.json({ error: "Live lookup is unavailable: the server's BRAWL_STARS_API_TOKEN is not configured." }, { status: 503, headers: responseHeaders });
  }
  const path = `/players/${encodeURIComponent(`#${tag}`)}`;
  const [profile, battlelog] = await Promise.allSettled([
    fetchOfficial<Player>(path, token),
    fetchOfficial<{ items: Battle[] }>(`${path}/battlelog`, token),
  ]);
  if (profile.status === "rejected") {
    const error: unknown = profile.reason;
    return Response.json({ error: error instanceof UpstreamError ? error.message : "Player lookup failed. Please try again." }, {
      status: error instanceof UpstreamError ? error.status : 502,
      headers: responseHeaders,
    });
  }
  if (!profile.value.tag || !Array.isArray(profile.value.brawlers)) {
    return Response.json({ error: "The Brawl Stars API returned an incomplete player profile." }, { status: 502, headers: responseHeaders });
  }
  const data: PlayerData = {
    player: profile.value,
    battles: battlelog.status === "fulfilled" ? battlelog.value.items ?? [] : [],
    battlelogWarning: battlelog.status === "rejected"
      ? `Profile loaded, but recent battles are unavailable. ${battlelog.reason instanceof UpstreamError ? battlelog.reason.message : "The battle log request failed."}`
      : null,
    fetchedAt: new Date().toISOString(),
  };
  return Response.json(data, { headers: responseHeaders });
}
