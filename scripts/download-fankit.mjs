import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdir, readFile, readdir, rename, unlink, writeFile } from "node:fs/promises";
import { loadEnvFile } from "node:process";
import { Readable, Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

const origin = "https://fankit.supercell.com";
const source = `${origin}/d/YvtsWV4pUQVm/game-assets`;
const root = fileURLToPath(new URL("../public/", import.meta.url));
const rosterSource = "https://api.brawlstars.com/v1/brawlers";
const preservedPortraits = new Map([
  ["shelly", 104697], ["colt", 90356], ["jessie", 48346], ["spike", 48350],
  ["barley", 48338], ["piper", 48368], ["crow", 48348], ["leon", 48353],
]);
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
  if (!response.ok) throw new Error(`${new URL(url, origin).pathname}: HTTP ${response.status}`);
  const body = await response.json();
  if (body.success === false) throw new Error(body.error || "FanKit request failed");
  return body;
}

async function enumerate(category, extra = {}) {
  const assets = new Map();
  const searches = [];
  const brawlerNames = new Set();
  for (const order of ["NEWEST", "OLDEST"]) {
    for (let page = 1; ; page++) {
      const query = new URLSearchParams({
        limit: "1000", page: String(page), order,
        "asset-type18": category, ...extra,
      });
      const result = await json(`/api/assets/search/324?${query}`);
      searches.push({ order, page, reportedTotal: result.total, returned: result.data.length });
      for (const asset of result.data) assets.set(asset.id, asset);
      for (const item of result.facettes.find((facet) => facet.key === "brawler59")?.items || []) brawlerNames.add(item.name);
      if (!result.hasMore) break;
    }
  }
  const values = [...assets.values()];
  return {
    assets: values,
    brawlerNames: [...brawlerNames],
    catalog: {
      searches,
      reportedTotal: Math.max(...searches.map((search) => search.reportedTotal)),
      enumerated: values.length,
      nonFileEntries: values.filter((asset) => !asset.is_image).map(({ id, title, object_type }) => ({ id, title, objectType: object_type })),
      // A search count is not proof that an original is publicly accessible.
      unexposedEntries: Math.max(0, Math.max(...searches.map((search) => search.reportedTotal)) - values.length),
    },
  };
}

function slug(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function key(value) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

try {
  loadEnvFile(fileURLToPath(new URL("../.env", import.meta.url)));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const token = process.env.BRAWL_STARS_API_TOKEN?.trim();
if (!token) throw new Error("BRAWL_STARS_API_TOKEN is required to map the official roster");
const rosterResponse = await fetch(rosterSource, {
  headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(60_000),
});
if (!rosterResponse.ok) throw new Error(`Official roster: HTTP ${rosterResponse.status}`);
const roster = (await rosterResponse.json()).items.map(({ id, name }) => ({ id, name }));
const iconMapping = JSON.parse(await readFile(`${root}icon-id-map.json`, "utf8"));
const iconIds = new Map(Object.entries(iconMapping.icons));
const csrf = await fetch(`${origin}/api/csrf-token`, { headers });
if (!csrf.ok) throw new Error(`Session initialization: HTTP ${csrf.status}`);
headers.cookie = csrf.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
headers["x-csrf-token"] = (await csrf.json()).token;
const [portraits, icons, spike] = await Promise.all([
  enumerate("Brawler Portraits"), enumerate("Player Icons"), enumerate("Skins", { brawler59: "Spike" }),
]);
const manifest = {
  source, downloadedAt: new Date().toISOString(), rosterSource,
  iconIdSource: { url: iconMapping.source, sha256: iconMapping.sha256, rule: iconMapping.rule },
  brawlers: {}, playerIcons: {}, spikeModel: "", roster,
  catalogs: { "Brawler Portraits": portraits.catalog, "Player Icons": icons.catalog },
  unavailable: [], unmappedBrawlers: [], unmappedPlayerIconAssets: [], assets: [],
};
const rosterNames = [...roster, ...portraits.brawlerNames.map((name) => ({ name }))].map((brawler) => ({ ...brawler, key: key(brawler.name) }))
  .sort((a, b) => b.key.length - a.key.length);
function portraitName(asset) {
  const title = key(asset.title.replace(/^(BS_)?Portrait_/i, "").replace(/_portrait$/i, ""));
  if (title === "ruff") return "RUFFS";
  return rosterNames.find((brawler) => title.includes(brawler.key))?.name || asset.title;
}
let previous;
try {
  previous = JSON.parse(await readFile(`${root}manifest.json`, "utf8"));
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const cached = new Map((previous?.assets || []).map((asset) => [asset.id, asset]));
const downloadedIconFilenames = new Set([...cached.values()]
  .filter((asset) => asset.category === "Player Icons" && typeof asset.id === "number")
  .map((asset) => asset.path.split("/").at(-1)));
const localIcons = [...new Set([
  ...(await readdir(`${root}player-icons`)).filter((filename) => !downloadedIconFilenames.has(filename)),
  ...[...cached.values()].filter((asset) => asset.category === "Player Icons" && asset.source === "user-supplied FanKit archive")
    .map((asset) => asset.id.slice("archive:".length)),
])];
const importedIconKeys = new Set(localIcons.filter((filename) => /\.(png|webp|jpe?g)$/i.test(filename)).map(localIconKey));
const selected = [
  ...portraits.assets.filter((asset) => asset.is_image).map((asset) => ({ asset, category: "Brawler Portraits", brawler: portraitName(asset) })),
  ...icons.assets.filter((asset) => asset.is_image && asset.id !== 95477
    && !importedIconKeys.has(localIconKey(`${asset.title}.${asset.ext}`))
    && (process.argv.includes("--download-player-icons") || cached.has(asset.id))).map((asset) => {
    const name = key(asset.title.replace(/^(player|profile)[ _]icon[ _]/i, ""));
    const brawler = rosterNames.find((entry) => name.startsWith(entry.key))?.name || null;
    return { asset, category: "Player Icons", brawler };
  }),
];
const spikeAsset = spike.assets.find((asset) => asset.id === 58835);
if (!spikeAsset) throw new Error("Required Spike illustration 58835 was not enumerated");
selected.push({ asset: spikeAsset, category: "Skins", brawler: "Spike" });

async function download(selection) {
  const { asset, category, brawler } = selection;
  if (asset.download_status !== "Available") throw new Error(`Download status: ${asset.download_status}`);
  const directory = category === "Player Icons" || category === "Brawler Portraits"
    ? slug(category) : `${slug(category)}/${slug(brawler || asset.title)}`;
  const filename = category === "Brawler Portraits" || category === "Player Icons"
    ? (cached.get(asset.id)?.path.split("/").at(-1) || (category === "Brawler Portraits"
      ? `${asset.title.replace(/[/\\]/g, "-")}.${asset.ext}`
      : `${asset.id}--${asset.title.replace(/[^a-zA-Z0-9._-]+/g, "-")}.${asset.ext}`))
    : `${asset.id}--${asset.title.replace(/[^a-zA-Z0-9._-]+/g, "-")}.${asset.ext}`;
  const path = `${directory}/${filename}`;
  const destination = `${root}${path}`;
  const localUrl = `/${path}`;
  const existing = cached.get(asset.id);
  if (existing?.path === localUrl) {
    try {
      const hash = createHash("sha256");
      let bytes = 0;
      for await (const chunk of createReadStream(destination)) {
        bytes += chunk.length;
        hash.update(chunk);
      }
      if (bytes === existing.bytes && hash.digest("hex") === existing.sha256) {
        return { ...existing, category, brawler };
      }
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  await mkdir(`${root}${directory}`, { recursive: true });
  const exported = await json(`/api/asset/download/${asset.token}`, {
    method: "POST",
    body: JSON.stringify({ asset_ids: [asset.id], resize_presets: ["original"], export_format: "original" }),
  });
  const response = await fetch(new URL(exported.data.download_url, origin), {
    headers, signal: AbortSignal.timeout(120_000),
  });
  if (!response.ok || !response.body) throw new Error(`Original export: HTTP ${response.status}`);
  if (response.headers.get("content-type")?.includes("json")) throw new Error("Original export returned JSON, not artwork");
  const hash = createHash("sha256");
  let bytes = 0;
  const meter = new Transform({ transform(chunk, encoding, callback) {
    bytes += chunk.length;
    hash.update(chunk);
    callback(null, chunk);
  } });
  try {
    await pipeline(Readable.fromWeb(response.body), meter, createWriteStream(`${destination}.part`));
    if (!bytes) throw new Error("Empty original");
    await rename(`${destination}.part`, destination);
  } catch (error) {
    await unlink(`${destination}.part`).catch(() => {});
    throw error;
  }
  console.log(`${asset.id}: ${path} (${bytes} bytes)`);
  return { id: asset.id, title: asset.title, category, brawler, path: localUrl, bytes, sha256: hash.digest("hex") };
}

let next = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  while (next < selected.length) {
    const selection = selected[next++];
    try {
      manifest.assets.push(await download(selection));
    } catch (error) {
      manifest.unavailable.push({ id: selection.asset.id, title: selection.asset.title, category: selection.category, reason: error.message });
      console.error(`${selection.asset.id}: ${error.message}`);
    }
  }
}));
manifest.assets.sort((a, b) => a.id - b.id);
for (const brawler of roster) {
  const candidates = manifest.assets.filter((asset) => asset.category === "Brawler Portraits" && key(asset.brawler) === key(brawler.name));
  const preferred = preservedPortraits.get(key(brawler.name));
  const exactTitle = candidates.filter((asset) => key(asset.title.replace(/^(BS_)?Portrait_/i, "")) === key(brawler.name));
  const portrait = candidates.find((asset) => asset.id === preferred)
    || exactTitle.at(-1) || candidates.at(-1);
  if (portrait) manifest.brawlers[brawler.id] = portrait.path;
  else manifest.unmappedBrawlers.push(brawler);
}
// Preserve archive identities even when byte-identical artwork shares a file.
function localIconKey(filename) {
  return filename.toLowerCase().replace(/\.(png|webp|jpe?g)$/i, "")
    .replace(/ \(\d+\)$/, "").replace(/^profile_icon_/, "player_icon_").replace(/\s+/g, "_");
}
async function importedAsset(filename, category, brawler, path) {
  const hash = createHash("sha256");
  let bytes = 0;
  for await (const chunk of createReadStream(`${root}${path}`)) {
    bytes += chunk.length;
    hash.update(chunk);
  }
  return { id: `archive:${filename}`, title: filename.replace(/\.[^.]+$/, ""), category, brawler, path: `/${path}`, bytes, sha256: hash.digest("hex"), source: "user-supplied FanKit archive" };
}
for (const filename of localIcons.sort((a, b) => {
  // Process duplicate variants first so the unsuffixed original wins the ID lookup.
  return Number(/ \(\d+\)\./.test(b)) - Number(/ \(\d+\)\./.test(a)) || a.localeCompare(b);
})) {
  if (!/\.(png|webp|jpe?g)$/i.test(filename)) continue;
  const name = key(localIconKey(filename).replace(/^player_icon_/, ""));
  const brawler = rosterNames.find((entry) => name.startsWith(entry.key))?.name || null;
  const path = cached.get(`archive:${filename}`)?.path.replace(/^\//, "") || `player-icons/${filename}`;
  const asset = await importedAsset(filename, "Player Icons", brawler, path);
  asset.sourceAssetIds = icons.assets.filter((entry) => localIconKey(`${entry.title}.${entry.ext}`) === localIconKey(filename)).map((entry) => entry.id);
  manifest.assets.push(asset);
}
const kazeAsset = await importedAsset("kaze_default_001.png", "Skins", "Kaze", "skins/kaze/kaze_default_001.png");
kazeAsset.sourceAssetIds = [95477];
manifest.assets.push(kazeAsset);
manifest.importedArchive = {
  filename: "Assets 2026-11-30.zip",
  sha256: "8196ea2a74b679ea8bc5a9f51a5a16b70b47f47bbcb3048edc187d68d1d9e41d",
  files: localIcons.filter((filename) => /\.(png|webp|jpe?g)$/i.test(filename)).length + 1,
  bytes: manifest.assets.filter((asset) => asset.source === "user-supplied FanKit archive").reduce((sum, asset) => sum + asset.bytes, 0),
};
for (const asset of manifest.assets.filter((entry) => entry.category === "Player Icons")) {
  const id = iconIds.get(localIconKey(`${asset.title}.png`));
  if (id !== undefined) {
    asset.playerIconIds = [id];
    manifest.playerIcons[id] = asset.path;
  } else {
    manifest.unmappedPlayerIconAssets.push({ id: asset.id, title: asset.title });
  }
}
const localSourceIds = new Set(manifest.assets.flatMap((asset) =>
  typeof asset.id === "number" ? [asset.id] : asset.sourceAssetIds || []));
manifest.catalogs["Player Icons"].locallyRepresented = icons.assets.filter((asset) => localSourceIds.has(asset.id)).length;
manifest.catalogs["Player Icons"].missingOriginals = icons.assets.filter((asset) => !localSourceIds.has(asset.id)).map(({ id, title }) => ({ id, title }));
manifest.catalogs["Player Icons"].misclassifiedIllustrations = [{ id: 95477, title: "kaze_default_001", actualCategory: "Skins" }];
manifest.spikeModel = manifest.assets.find((asset) => asset.id === 58835)?.path || "";
manifest.totals = {
  files: new Set(manifest.assets.map((asset) => asset.path)).size,
  bytes: [...new Map(manifest.assets.map((asset) => [asset.path, asset.bytes])).values()].reduce((sum, bytes) => sum + bytes, 0),
  mappedBrawlers: Object.keys(manifest.brawlers).length,
  mappedPlayerIcons: Object.keys(manifest.playerIcons).length,
  categories: Object.fromEntries(["Brawler Portraits", "Player Icons", "Skins"].map((category) =>
    [category, new Set(manifest.assets.filter((asset) => asset.category === category).map((asset) => asset.path)).size])),
};
await writeFile(`${root}manifest.json`, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(JSON.stringify({ ...manifest.totals, unavailable: manifest.unavailable, unmappedBrawlers: manifest.unmappedBrawlers, unmappedPlayerIconAssets: manifest.unmappedPlayerIconAssets.length }));
if (manifest.unavailable.length) process.exitCode = 1;
