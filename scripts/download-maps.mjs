import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

import { promisify } from "node:util";
const origin = "https://fankit.supercell.com";
const source = `${origin}/d/YvtsWV4pUQVm/game-assets`;
const category = "Maps & Banners";
const root = fileURLToPath(new URL("../public/fankit/maps/", import.meta.url));
const metadataSource = "https://api.brawlapi.com/v1/maps";
const headers = { "content-type": "application/json", origin, referer: source, "sec-fetch-site": "same-origin" };
const slug = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const normalize = (value) => value.toLowerCase().replace(/[^a-z0-9]/g, "");

async function json(url, options = {}) {
  const response = await fetch(new URL(url, origin), { ...options, headers: { ...headers, ...options.headers }, signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`${new URL(url, origin).pathname}: HTTP ${response.status}`);
  const body = await response.json();
  if (body.success === false) throw new Error(body.error || "FanKit request failed");
  return body;
}

function classification(title) {
  if (/^(arena_info|img_)/i.test(title)) return "arena-illustrations";
  if (/^(banner_bp_|bp_banner_|.*_bp_banner$|banner_brawlpass|banner_brawl_pass|banner_pb_|banner_train_skins)/i.test(title)) return "season-banners";
  if (/(modifier|banner_rmg_)/i.test(title)) return "modifier-banners";
  if (/^(banner_map_|banner_ghost_train|banner_deep sea|banner_castle|banner_candyland|banner_biodome|banner_retropolis|banner_robot_factory|banner_rumblejungle|banner_enchanted|banner_ranger_ranch|banner_circus|banner_cartoon|banner_frozen|banner_swampoflove|banner_madevil|Banner_JapanGarden)/i.test(title)) return "environment-banners";
  return "event-banners";
}

await mkdir(root, { recursive: true });
let previous;
try { previous = JSON.parse(await readFile(`${root}manifest.json`, "utf8")); }
catch (error) { if (error.code !== "ENOENT") throw error; }
const cached = new Map((previous?.assets || []).map((asset) => [asset.id, asset]));
const assets = new Map();
const searches = [];
let facets = [];
for (const order of ["NEWEST", "OLDEST"]) {
  for (let page = 1; ; page++) {
    const query = new URLSearchParams({ limit: "1000", page: String(page), order, "asset-type18": category });
    const result = await json(`/api/assets/search/324?${query}`);
    searches.push({ order, page, reportedTotal: result.total, returned: result.data.length });
    facets = result.facettes.find((facet) => facet.key === "asset-type18")?.items.map((item) => item.name) || [];
    for (const asset of result.data) assets.set(asset.id, asset);
    if (!result.hasMore) break;
  }
}
const csrf = await fetch(`${origin}/api/csrf-token`, { headers });
if (!csrf.ok) throw new Error(`Session initialization: HTTP ${csrf.status}`);
headers.cookie = csrf.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
headers["x-csrf-token"] = (await csrf.json()).token;

async function download(asset) {
  if (asset.download_status !== "Available") throw new Error(`Download status: ${asset.download_status}`);
  const kind = classification(asset.title);
  const path = `${kind}/${asset.id}--${slug(asset.title)}.${asset.ext}`;
  const destination = `${root}${path}`;
  const localPath = `/fankit/maps/${path}`;
  const existing = cached.get(asset.id);
  if (existing?.path === localPath) {
    try {
      const hash = createHash("sha256");
      let bytes = 0;
      for await (const chunk of createReadStream(destination)) { bytes += chunk.length; hash.update(chunk); }
      if (bytes === existing.bytes && hash.digest("hex") === existing.sha256) return existing;
    } catch (error) { if (error.code !== "ENOENT") throw error; }
  }
  await mkdir(`${root}${kind}`, { recursive: true });
  const exported = await json(`/api/asset/download/${asset.token}`, {
    method: "POST",
    body: JSON.stringify({ asset_ids: [asset.id], resize_presets: ["original"], export_format: "original" }),
  });
  const response = await fetch(new URL(exported.data.download_url, origin), { headers, signal: AbortSignal.timeout(120_000) });
  if (!response.ok || !response.body) throw new Error(`Original export: HTTP ${response.status}`);
  if (response.headers.get("content-type")?.includes("json")) throw new Error("Original export returned JSON instead of artwork");
  const hash = createHash("sha256");
  let bytes = 0;
  const meter = new Transform({ transform(chunk, encoding, callback) { bytes += chunk.length; hash.update(chunk); callback(null, chunk); } });
  try {
    await pipeline(Readable.fromWeb(response.body), meter, createWriteStream(`${destination}.part`));
    if (!bytes) throw new Error("Empty original");
    await rename(`${destination}.part`, destination);
  } catch (error) { await unlink(`${destination}.part`).catch(() => {}); throw error; }
  console.log(`${asset.id}: ${path} (${bytes} bytes)`);
  return { id: asset.id, title: asset.title, category, kind, source, path: localPath, format: asset.ext, width: asset.width, height: asset.height, browserRenderable: /^(png|jpe?g|webp|gif|avif)$/i.test(asset.ext), bytes, sha256: hash.digest("hex") };
}

const downloaded = [];
const unavailable = [];
const queue = [...assets.values()];
let next = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  while (next < queue.length) {
    const asset = queue[next++];
    try { downloaded.push(await download(asset)); }
    catch (error) { unavailable.push({ id: asset.id, title: asset.title, error: error.message }); console.error(`${asset.id}: ${error.message}`); }
  }
}));
downloaded.sort((a, b) => a.id - b.id);

// Preserve the PSD original and render only its embedded merged image for browsers.
// ImageMagick is required for FanKit's Photoshop originals.
for (const asset of downloaded) {
  asset.renderPath = asset.browserRenderable ? asset.path : null;
  if (asset.format !== "psd") continue;
  const previewPath = `previews/${asset.id}.png`;
  await mkdir(`${root}previews`, { recursive: true });
  await promisify(execFile)("magick", [`${root}${asset.path.replace("/fankit/maps/", "")}[0]`, "-strip", `${root}${previewPath}`]);
  const previewBytes = await readFile(`${root}${previewPath}`);
  asset.renderPath = `/fankit/maps/${previewPath}`;
  asset.preview = { path: asset.renderPath, derivedFrom: asset.path, transformation: "ImageMagick: embedded merged PSD image [0], metadata stripped; no redrawing", bytes: previewBytes.length, sha256: createHash("sha256").update(previewBytes).digest("hex") };
}

// FanKit contains environment/event banners, not event-ID-specific tactical layouts.
// Public BrawlAPI is used ONLY for ID/name/environment metadata; no CDN images are fetched.
const metadataResponse = await fetch(metadataSource, { signal: AbortSignal.timeout(60_000) });
if (!metadataResponse.ok) throw new Error(`BrawlAPI map metadata: HTTP ${metadataResponse.status}`);
const mapMetadata = (await metadataResponse.json()).list;
// Hashes are the dataset's environment identifiers, not inferred map-name matches.
// Numbered FanKit banners were visually identified from the original artwork.
// Unidentified numbered banners deliberately remain unassigned.
const environmentTitles = {
  event_canyon_banner: ["banner_map_5", "Original depicts the desert canyon environment."],
  event_stormvalley_banner: ["banner_map_2.png", "Original depicts the bush-filled desert Showdown valley."],
  event_gemmine_banner: ["banner_map_4", "Original depicts the purple-crystal gem mine."],
  event_arcade_banner: ["banner_map_15", "Original depicts the green arcade controller environment."],
  event_mortuary_banner: ["banner_map_12", "Original depicts the purple mortuary graveyard."],
  event_mortuary_showdown_banner: ["banner_map_13", "Original depicts the green mortuary Showdown graveyard."],
  event_brawlball_banner: ["banner_map_16", "Original depicts the soccer stadium environment."],
  event_tropical_banner: ["banner_map_10", "Original depicts the tropical island beach environment."],
  event_brawlywood_banner: ["banner_map_27", "Original explicitly displays the Brawlywood sign."],
  event_hub_banner: ["banner_hub", "Exact named FanKit environment banner."],
  event_swamp_banner: ["banner_swampoflove", "Named Swamp of Love environment banner."],
  event_ghosttrain_banner: ["banner_ghost_train", "Exact named FanKit environment banner; PSD preview derived locally."],
  event_airhockey_banner: ["banner_event_airhockey", "Exact named FanKit event environment banner."],
  event_madevil_banner: ["banner_madevil", "Exact named FanKit environment banner."],
};
const byTitle = new Map(downloaded.filter((asset) => asset.renderPath).map((asset) => [normalize(asset.title), asset.id]));
const environmentMappings = Object.entries(environmentTitles).flatMap(([hash, [title, evidence]]) => {
  const assetId = byTitle.get(normalize(title));
  return assetId ? [{ hash, assetId, title, evidence }] : [];
});
const environmentAssets = new Map(environmentMappings.map((mapping) => [mapping.hash, mapping.assetId]));
const maps = mapMetadata.map((map) => ({
  id: map.id, title: map.name, mode: map.gameMode.name, environment: map.environment.name, environmentHash: map.environment.hash,
  assetId: environmentAssets.get(map.environment.hash) ?? null,
}));
const manifest = {
  source, category, generatedAt: new Date().toISOString(),
  provenance: {
    artwork: "Supercell FanKit original exports; never substituted with CDN map renders.",
    previews: "Browser previews for Photoshop originals are derived locally from the embedded merged image; the unmodified originals are also retained with independent checksums.",
    metadataSource, metadataUse: "Official event ID, map name, mode and environment association only; BrawlAPI artwork is not downloaded.",
    limitation: "The FanKit category provides environment/event/season banners and arena illustrations, not named tactical map layouts. Environment artwork is decorative and must not be presented as the exact map layout. Unmatched maps have no image.",
    fanContentPolicy: "https://supercell.com/en/fan-content-policy/",
  },
  catalog: { searches, availableCategories: facets, enumerated: assets.size, reportedTotal: Math.max(...searches.map((search) => search.reportedTotal)), unexposedEntries: Math.max(0, Math.max(...searches.map((search) => search.reportedTotal)) - assets.size) },
  totals: { originals: downloaded.length, bytes: downloaded.reduce((sum, asset) => sum + asset.bytes, 0), metadataMaps: maps.length, matchedMaps: maps.filter((map) => map.assetId !== null).length, unavailable: unavailable.length },
  assets: downloaded, environmentMappings, maps, unavailable,
};
await writeFile(`${root}manifest.json`, `${JSON.stringify(manifest, null, 2)}\n`);
// Keep original provenance/checksums out of the client bundle.
await writeFile(`${root}catalog.json`, `${JSON.stringify({
  assets: downloaded.map(({ id, title, renderPath }) => ({ id, title, renderPath })),
  maps: maps.map(({ id, title, mode, assetId }) => ({ id, title, mode, assetId })),
})}\n`);
console.log(JSON.stringify(manifest.totals));
if (unavailable.length) process.exitCode = 1;
