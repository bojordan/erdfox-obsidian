// Captures screenshots/<id>.png (1024x576) of preview.html for every palette with a headless
// Chromium browser, and copies the default dark palette to screenshot.png.
// Also captures the default dark palette with the sidebar toggle off.
// Set BROWSER to the browser executable if Edge or Chrome isn't found.
import { execFileSync } from "node:child_process";
import { existsSync, statSync, rmSync } from "node:fs";
import { copyFile, mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { root, loadUpstream, defaults } from "./palettes.mjs";

const candidates = [
  process.env.BROWSER,
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/microsoft-edge",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
];
const browser = candidates.find(file => file && existsSync(file));
if (!browser) throw new Error("No Edge or Chrome found; set BROWSER to a Chromium-based browser.");

const { variants } = await loadUpstream();
const captures = [
  ...variants.map(id => ({ id, file: id, search: "" })),
  { id: defaults.dark, file: `${defaults.dark}-swap-off`, search: "?swap=off" },
];
const page = pathToFileURL(path.join(root, "preview.html")).href;
// Edge's launcher can exit before the headless browser writes the file, so wait for it to settle.
const written = async file => {
  let size = -1;
  for (let i = 0; i < 100; i++) {
    await new Promise(resolve => setTimeout(resolve, 200));
    const now = existsSync(file) ? statSync(file).size : -1;
    if (now > 0 && now === size) return true;
    size = now;
  }
  return false;
};
const profiles = await mkdtemp(path.join(tmpdir(), "erdfox-screenshots-"));
await mkdir(path.join(root, "screenshots"), { recursive: true });
try {
  for (const { id, file, search } of captures) {
    const out = path.join(root, "screenshots", `${file}.png`);
    // A fresh profile per capture: the browser can hold the previous one's lock for a moment after exiting.
    const profile = path.join(profiles, file);
    rmSync(out, { force: true });
    execFileSync(browser, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", `--user-data-dir=${profile}`, "--window-size=1024,576", "--virtual-time-budget=2000", `--screenshot=${out}`, `${page}${search}#${id}`], { stdio: "ignore" });
    if (!await written(out)) throw new Error(`No screenshot written for ${file}`);
    console.log(`screenshots/${file}.png`);
  }
  await copyFile(path.join(root, "screenshots", `${defaults.dark}.png`), path.join(root, "screenshot.png"));
} finally {
  await rm(profiles, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }).catch(error => console.warn(`Could not remove ${profiles}: ${error.message}`));
}
