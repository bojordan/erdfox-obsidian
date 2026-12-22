import test from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdtemp, mkdir, writeFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { runInNewContext } from "node:vm";
import { root, loadPalettes, loadUpstream, parsePalette, variables, swapVariables, swapClass, blend, defaults, className } from "../scripts/palettes.mjs";
import { generate, generatePreview } from "../scripts/build.mjs";
import { vendor } from "../scripts/sync.mjs";

const palettes = await loadPalettes();
const upstream = await loadUpstream();
const sageText = await readFile(path.join(root, "palettes", "erdfox-sage.json"), "utf8");

test("every listed Erdfox variant is vendored with its mode", () => {
  assert.equal(palettes.length, 17);
  assert.deepEqual(palettes.map(p => p.id), upstream.variants);
  assert.match(upstream.commit, /^[0-9a-f]{40}$/);
  for (const p of palettes) assert.equal(p.type, /-light(-soft)?$/.test(p.id) ? "light" : "dark", p.id);
});

test("parser rejects palettes that don't match schema 1", () => {
  const sage = JSON.parse(sageText);
  const broken = edit => JSON.stringify(edit(structuredClone(sage)));
  assert.throws(() => parsePalette(sageText, "desert"), /id is sage/);
  assert.throws(() => parsePalette(broken(p => { p.schema = 2; return p; }), "sage"), /unsupported schema/);
  assert.throws(() => parsePalette(broken(p => { delete p.syntax.tag; return p; }), "sage"), /syntax\.tag/);
  assert.throws(() => parsePalette(broken(p => { p.accent.base = "#83a88a80"; return p; }), "sage"), /accent\.base/);
  assert.throws(() => parsePalette(broken(p => { p.border = "red"; return p; }), "sage"), /border/);
});

for (const p of palettes) {
  test(`${p.id}: roles map onto Obsidian variables`, () => {
    const v = variables(p);
    assert.equal(v["--background-primary"], p.background.base);
    assert.equal(v["--background-secondary"], p.background.sunken);
    assert.equal(v["--text-normal"], p.foreground.base);
    assert.equal(v["--h1-color"], p.foreground.strong);
    assert.equal(v["--interactive-accent"], p.accent.base);
    assert.equal(v["--interactive-accent-hover"], p.accent.hover);
    assert.equal(v["--text-on-accent"], p.accent.foreground);
    assert.equal(v["--nav-item-background-active"], p.selection.onSunken);
    assert.equal(v["--text-selection"], p.selection.base);
    assert.equal(v["--color-blue"], p.hue.blue);
    assert.equal(v["--color-purple"], p.hue.magenta);
    assert.equal(v["--code-string"], p.syntax.string);
    assert.equal(v["--code-tag"], p.syntax.tag);
    assert.equal(v["--background-modifier-error"], blend(p.background.base, p.status.error, p.type === "light" ? 0.16 : 0.20));
    assert.equal(v["--table-border-color"], p.border);
    const chrome = p.type === "light" ? p.border : blend(p.border, p.background.sunken, 0.65);
    for (const key of ["--divider-color", "--tab-outline-color", "--titlebar-border-color"]) assert.equal(v[key], chrome, key);
    assert.ok(Object.keys(v).length >= 130);
    assert.ok(Object.values(v).every(value => typeof value === "string" && value.length > 0));
  });
}

test("stylesheet scopes every palette to its mode and offers it in Style Settings", async () => {
  const css = await generate();
  const settings = css.match(/\/\* @settings\n([\s\S]*?)\*\//)?.[1];
  assert.ok(settings, "Style Settings block");
  const [light, dark] = settings.split("  - id: erdfox-dark-palette");
  for (const p of palettes) {
    assert.ok((p.type === "light" ? light : dark).includes(`value: ${className(p.id)}\n`), p.id);
    assert.ok(!(p.type === "light" ? dark : light).includes(`value: ${className(p.id)}\n`), p.id);
    assert.ok(css.includes(`\nbody.theme-${p.type}.${className(p.id)} {\n`), p.id);
  }
  assert.match(css, new RegExp(`body\\.theme-light,\\nbody\\.theme-light\\.${className(defaults.light)} \\{`));
  assert.match(css, new RegExp(`body\\.theme-dark,\\nbody\\.theme-dark\\.${className(defaults.dark)} \\{`));
  assert.match(light, new RegExp(`default: ${className(defaults.light)}\\n`));
  assert.match(dark, new RegExp(`default: ${className(defaults.dark)}\\n`));
});

test("dark palettes default to lighter sidebars with and without Style Settings", async () => {
  const css = await generate();
  assert.match(css, new RegExp(`  - id: ${swapClass}\\n    title: [^\\n]+\\n    description: [^\\n]+\\n    type: class-toggle\\n    default: true\\n\\*/`));
  const swapSelector = `body.theme-dark:is(.${swapClass}, :not(.css-settings-manager))`;
  assert.ok(css.includes(`\n${swapSelector},\n${swapSelector}.${className(defaults.dark)} {\n`));
  for (const p of palettes) {
    const selector = `\n${swapSelector}.${className(p.id)} {\n`;
    if (p.type === "light") { assert.ok(!css.includes(selector), p.id); continue; }
    assert.ok(css.indexOf(selector) > css.lastIndexOf(`\nbody.theme-dark.${className(p.id)} {\n`), p.id);
    const v = swapVariables(p);
    assert.equal(v["--background-primary"], p.background.sunken, p.id);
    assert.equal(v["--background-secondary"], p.background.base, p.id);
    assert.equal(v["--ribbon-background"], p.background.base, p.id);
    assert.ok(!("--text-normal" in v) && !("--interactive-accent" in v) && !("--divider-color" in v), p.id);
  }
});

test("stylesheet is self-contained and licensed", async () => {
  const css = await generate();
  assert.equal((css.match(/@font-face/g) || []).length, 6);
  assert.doesNotMatch(css, /url\(["']?https?:|@import|[A-Z]:\\|\/Users\/|\/home\//i);
  assert.match(css, /Erdfox is derived from the Nordfox theme/);
  assert.match(css, /Copyright \(c\) 2021 James Simpson/);
  assert.match(css, /SIL OPEN FONT LICENSE Version 1\.1/);
  assert.ok(css.includes(upstream.commit));
});

test("preview offers every palette with its mode", async () => {
  const html = await generatePreview();
  for (const p of palettes) assert.ok(html.includes(`<option value="${p.id}" data-mode="${p.type}">${p.name}${p.id === defaults[p.type] ? " (default)" : ""}</option>`), p.id);
  assert.ok(html.includes(`apply(location.hash.slice(1) || "${defaults.dark}");`));
});

test("preview supports both sidebar layouts and preserves the toggle when switching palettes", async () => {
  const html = await generatePreview();
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  for (const off of [false, true]) {
    const listeners = {};
    const select = {
      options: palettes.map(p => ({ value: p.id, dataset: { mode: p.type } })),
      addEventListener: (event, handler) => { listeners.palette = handler; },
    };
    const swap = { addEventListener: (event, handler) => { listeners.swap = handler; } };
    const control = {}, state = {}, body = {};
    const elements = { "#palette": select, "#sidebar-swap": swap, "#sidebar-control": control, "#sidebar-state": state };
    runInNewContext(script, {
      document: { body, querySelector: selector => elements[selector] },
      location: { hash: "", search: off ? "?swap=off" : "" },
      URLSearchParams,
    });
    assert.equal(select.value, defaults.dark);
    assert.equal(swap.checked, !off);
    assert.equal(body.className.includes(swapClass), !off);
    assert.equal(control.hidden, false);
    assert.equal(state.textContent, `Lighter sidebar: ${off ? "OFF" : "ON (default)"}`);
    swap.checked = off;
    listeners.swap();
    assert.equal(body.className.includes(swapClass), off);
    assert.equal(state.textContent, `Lighter sidebar: ${off ? "ON (default)" : "OFF"}`);
    listeners.palette({ target: { value: defaults.light } });
    assert.equal(control.hidden, true);
    listeners.palette({ target: { value: defaults.dark } });
    assert.equal(control.hidden, false);
    assert.equal(body.className.includes(swapClass), off);
  }
});

test("sync vendors the listed palettes, drops unlisted ones and records the commit", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "erdfox-sync-"));
  try {
    const source = path.join(dir, "source"), target = path.join(dir, "target");
    await mkdir(source); await mkdir(target);
    await writeFile(path.join(source, "erdfox-sage.json"), sageText.replace(/\n/g, "\r\n"));
    await writeFile(path.join(source, "erdfox-desert.json"), sageText);
    await writeFile(path.join(target, "erdfox-retired.json"), "{}");
    await writeFile(path.join(target, "upstream.json"), JSON.stringify({ repository: "r", commit: "old", variants: ["sage"] }));
    const result = await vendor({ source, target, commit: "abc123" });
    assert.deepEqual(result, { copied: ["erdfox-sage.json"], removed: ["erdfox-retired.json"] });
    assert.deepEqual((await readdir(target)).sort(), ["erdfox-sage.json", "upstream.json"]);
    assert.equal(await readFile(path.join(target, "erdfox-sage.json"), "utf8"), sageText.replace(/\r\n/g, "\n"));
    assert.deepEqual(JSON.parse(await readFile(path.join(target, "upstream.json"), "utf8")), { repository: "r", commit: "abc123", variants: ["sage"] });
    await writeFile(path.join(target, "upstream.json"), JSON.stringify({ variants: ["desert"] }));
    await assert.rejects(vendor({ source, target, commit: "x" }), /id is sage/);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});

test("manifest and package versions agree", async () => {
  const manifest = JSON.parse(await readFile(path.join(root, "manifest.json"), "utf8"));
  const pkg = JSON.parse(await readFile(path.join(root, "package.json"), "utf8"));
  assert.equal(manifest.version, pkg.version);
  assert.match(manifest.version, /^\d+\.\d+\.\d+$/);
  for (const key of ["name", "author", "minAppVersion"]) assert.ok(manifest[key]);
  assert.equal(manifest.name, "Erdfox");
});
