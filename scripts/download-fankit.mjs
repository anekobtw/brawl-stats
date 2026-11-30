import { createHash } from "node:crypto";
import { mkdir, rename, unlink, writeFile } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

// Only the official art displayed by the dashboard, not the entire FanKit.
const origin = "https://fankit.supercell.com";
const source = `${origin}/d/YvtsWV4pUQVm/game-assets`;
const root = fileURLToPath(new URL("../public/fankit/", import.meta.url));
const portraits = [
  { brawler: "Shelly", brawlerId: 16000000, assetId: 104697 },
  { brawler: "Colt", brawlerId: 16000001, assetId: 90356 },
  { brawler: "Jessie", brawlerId: 16000003, assetId: 48346 },
  { brawler: "Spike", brawlerId: 16000005, assetId: 48350 },
  { brawler: "Barley", brawlerId: 16000006, assetId: 48338 },
  { brawler: "Piper", brawlerId: 16000009, assetId: 48368 },
  { brawler: "Crow", brawlerId: 16000012, assetId: 48348 },
  { brawler: "Leon", brawlerId: 16000013, assetId: 48353 },
];
const headers = {
  "content-type": "application/json",
  origin,
  referer: source,
  "sec-fetch-site": "same-origin",
};

async function json(url, options = {}) {
  const response = await fetch(new URL(url, origin), {
    ...options,
    headers: { ...headers, ...options.headers },
    signal: AbortSignal.timeout(60_000),
  });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  const body = await response.json();
  if (body.success === false) throw new Error(`${url}: ${body.error}`);
  return body;
}

async function enumerate(category, extra = {}) {
  const assets = [];
  for (let page = 1; ; page++) {
    const query = new URLSearchParams({
      limit: "1000", page: String(page), order: "NEWEST",
      "asset-type18": category, ...extra,
    });
    const result = await json(`/api/assets/search/324?${query}`);
    assets.push(...result.data);
    if (!result.hasMore) return assets;
  }
}

function slug(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

const csrf = await fetch(`${origin}/api/csrf-token`, { headers });
if (!csrf.ok) throw new Error(`Session initialization: HTTP ${csrf.status}`);
headers.cookie = csrf.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
headers["x-csrf-token"] = (await csrf.json()).token;
const [portraitAssets, spikeAssets] = await Promise.all([
  enumerate("Brawler Portraits"),
  enumerate("Skins", { brawler59: "Spike" }),
]);
const selected = [
  ...portraits.map((portrait) => ({ ...portrait, category: "Brawler Portraits", candidates: portraitAssets })),
  { brawler: "Spike", assetId: 58835, category: "Skins", candidates: spikeAssets },
];
const manifest = { source, downloadedAt: new Date().toISOString(), brawlers: {}, spikeModel: "", assets: [] };
for (const selection of selected) {
  const asset = selection.candidates.find((candidate) => candidate.id === selection.assetId);
  if (!asset) throw new Error(`Required official asset ${selection.assetId} was not enumerated`);
  const directory = `${slug(selection.category)}/${slug(selection.brawler)}`;
  const filename = `${asset.id}--${asset.title.replace(/[^a-zA-Z0-9._-]+/g, "-")}.${asset.ext}`;
  const path = `${directory}/${filename}`;
  const destination = `${root}${path}`;
  await mkdir(`${root}${directory}`, { recursive: true });
  const exported = await json(`/api/asset/download/${asset.token}`, {
    method: "POST",
    body: JSON.stringify({ asset_ids: [asset.id], resize_presets: ["original"], export_format: "original" }),
  });
  const response = await fetch(new URL(exported.data.download_url, origin), {
    headers, signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok || !response.body) throw new Error(`${asset.title}: HTTP ${response.status}`);
  if (response.headers.get("content-type")?.includes("json")) throw new Error(`${asset.title}: export returned JSON, not original art`);
  const hash = createHash("sha256");
  let bytes = 0;
  const meter = new Transform({ transform(chunk, encoding, callback) {
    bytes += chunk.length;
    hash.update(chunk);
    callback(null, chunk);
  } });
  try {
    await pipeline(Readable.fromWeb(response.body), meter, createWriteStream(`${destination}.part`));
    if (!bytes) throw new Error(`${asset.title}: empty original`);
    await rename(`${destination}.part`, destination);
  } catch (error) {
    await unlink(`${destination}.part`).catch(() => {});
    throw error;
  }
  const localUrl = `/fankit/${path}`;
  if (selection.brawlerId) manifest.brawlers[selection.brawlerId] = localUrl;
  else manifest.spikeModel = localUrl;
  manifest.assets.push({ id: asset.id, title: asset.title, category: selection.category, brawler: selection.brawler, path: localUrl, bytes, sha256: hash.digest("hex") });
  console.log(`${asset.id}: ${path} (${bytes} bytes)`);
}
await writeFile(`${root}manifest.json`, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`Downloaded ${manifest.assets.length} originals, ${manifest.assets.reduce((sum, asset) => sum + asset.bytes, 0)} bytes.`);
