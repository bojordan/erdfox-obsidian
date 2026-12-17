// Vendors the Erdfox palettes listed in palettes/upstream.json from a local erdfox-vscode clone
// and records the commit they came from. Usage: npm run sync -- [--from <erdfox-vscode clone>]
import { readFile, writeFile, readdir, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { root, parsePalette } from "./palettes.mjs";

/**
 * Copies each listed palette from `source` into `target`, validating it, removes vendored
 * palettes that are no longer listed, and records `commit` in `target`/upstream.json.
 */
export async function vendor({ source, target, commit }) {
  const upstreamFile = path.join(target, "upstream.json");
  const upstream = JSON.parse(await readFile(upstreamFile, "utf8"));
  const files = upstream.variants.map(id => `erdfox-${id}.json`);
  for (const [i, id] of upstream.variants.entries()) {
    const text = await readFile(path.join(source, files[i]), "utf8");
    parsePalette(text, id);
    await writeFile(path.join(target, files[i]), text.replace(/\r\n/g, "\n"));
  }
  const stale = (await readdir(target)).filter(file => /^erdfox-.*\.json$/.test(file) && !files.includes(file));
  for (const file of stale) await rm(path.join(target, file));
  await writeFile(upstreamFile, JSON.stringify({ ...upstream, commit }, null, 2) + "\n");
  return { copied: files, removed: stale };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.join(root, "scripts", "sync.mjs")) {
  const at = process.argv.indexOf("--from");
  const clone = path.resolve(at > 0 ? process.argv[at + 1] : path.join(root, "..", "erdfox-vscode"));
  const git = (...args) => execFileSync("git", ["-C", clone, ...args], { encoding: "utf8" }).trim();
  // The recorded commit must be the one the files came from.
  if (git("status", "--porcelain", "--", "palettes")) throw new Error(`${clone}: palettes/ has uncommitted changes; commit them first.`);
  const commit = git("rev-parse", "HEAD");
  const { copied, removed } = await vendor({ source: path.join(clone, "palettes"), target: path.join(root, "palettes"), commit });
  console.log(`Vendored ${copied.length} palettes from ${commit}${removed.length ? `; removed ${removed.join(", ")}` : ""}.`);
  if (!git("branch", "--remotes", "--contains", commit)) console.warn(`Warning: ${commit} is not on any remote branch of ${clone} yet; push it before publishing.`);
}
