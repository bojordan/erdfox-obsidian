import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// The palettes Light and Dark use until another is chosen in Style Settings.
export const defaults = { light: "limestone-light", dark: "desert-muted" };

// Erdfox palette schema 1, written by erdfox-vscode's build/generate.mjs.
export const schema = {
  background: ["sunken", "base", "raised", "overlay"],
  border: null,
  foreground: ["strong", "base", "muted", "faint"],
  selection: ["base", "strong", "onSunken"],
  accent: ["base", "hover", "foreground"],
  hue: ["red", "orange", "yellow", "green", "cyan", "blue", "magenta", "pink"],
  status: ["error", "warning", "info", "success"],
  syntax: ["comment", "keyword", "operator", "function", "string", "number", "constant", "type", "property", "parameter", "variable", "builtin", "regexp", "tag"],
};

export const rgb = hex => {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) throw new Error(`Invalid hex color: ${hex}`);
  return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
};
const hex = channels => "#" + channels.map(c => Math.round(Math.max(0, Math.min(255, c))).toString(16).padStart(2, "0")).join("");
export const blend = (a, b, fraction) => {
  const end = rgb(b);
  return hex(rgb(a).map((value, i) => value + (end[i] - value) * fraction));
};
export function hsl(color) {
  const [r, g, b] = rgb(color).map(c => c / 255);
  const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min;
  const l = (max + min) / 2;
  const s = delta === 0 ? 0 : delta / (1 - Math.abs(2 * l - 1));
  const h = delta === 0 ? 0 : 60 * (max === r ? ((g - b) / delta + 6) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4);
  return [h.toFixed(8), `${(s * 100).toFixed(8)}%`, `${(l * 100).toFixed(8)}%`];
}

/** Validates an Erdfox palette file against schema 1 and returns it. */
export function parsePalette(text, expectedId) {
  const palette = JSON.parse(text.replace(/^\uFEFF/, ""));
  const where = `erdfox-${expectedId}`;
  if (palette.schema !== 1) throw new Error(`${where}: unsupported schema ${palette.schema}`);
  if (palette.id !== expectedId) throw new Error(`${where}: id is ${palette.id}`);
  if (typeof palette.name !== "string" || !/^Erdfox [A-Za-z ]+$/.test(palette.name)) throw new Error(`${where}: invalid name`);
  if (!["dark", "light"].includes(palette.type)) throw new Error(`${where}: type must be dark or light`);
  const color = (value, role) => {
    if (typeof value !== "string" || !/^#[0-9a-f]{6}$/.test(value)) throw new Error(`${where}: ${role} must be a #rrggbb color`);
  };
  for (const [group, roles] of Object.entries(schema)) {
    if (!roles) { color(palette[group], group); continue; }
    if (typeof palette[group] !== "object" || palette[group] === null) throw new Error(`${where}: missing ${group}`);
    for (const role of roles) color(palette[group][role], `${group}.${role}`);
  }
  return palette;
}

export async function loadUpstream() {
  return JSON.parse((await readFile(path.join(root, "palettes", "upstream.json"), "utf8")).replace(/^\uFEFF/, ""));
}

export async function loadPalettes() {
  const { variants } = await loadUpstream();
  return Promise.all(variants.map(async id => parsePalette(await readFile(path.join(root, "palettes", `erdfox-${id}.json`), "utf8"), id)));
}

// Style Settings toggles this class on <body>; each palette's id already says light or dark.
export const className = id => `erdfox-${id}`;
export const label = palette => palette.name.replace(/^Erdfox /, "");

// Class for the "lighter sidebar, darker document" option of the dark palettes.
export const swapClass = "erdfox-dark-swap";

/** The palette with document and sidebar backgrounds exchanged, and the selection colors with them. */
export function swapped(palette) {
  const { background: b, selection: s } = palette;
  // chromeBackground keeps the workspace dividers at the unswapped palette's muted color.
  return { ...palette, chromeBackground: b.sunken, background: { ...b, base: b.sunken, sunken: b.base }, selection: { ...s, base: s.onSunken, onSunken: s.base } };
}

/** Only the variables that change when the palette's backgrounds are swapped. */
export function swapVariables(palette) {
  const normal = variables(palette);
  return Object.fromEntries(Object.entries(variables(swapped(palette))).filter(([key, value]) => normal[key] !== value));
}

/** Maps an Erdfox palette onto Obsidian's CSS variables. */
export function variables({ type, background: b, border, foreground: f, selection: s, accent: a, hue, status, syntax: x, chromeBackground = b.sunken }) {
  const light = type === "light";
  const v = {};
  const set = (value, keys) => {
    for (const key of keys.split(" ")) v[`--${key}`] = value;
  };
  set(b.base, "background-primary background-primary-alt tab-background-active modal-background search-result-background code-background");
  set(b.sunken, "background-secondary background-secondary-alt tab-container-background titlebar-background titlebar-background-focused ribbon-background ribbon-background-collapsed status-bar-background modal-sidebar-background");
  set(b.raised, "background-modifier-form-field interactive-normal menu-background table-header-background");
  set(b.overlay, "background-modifier-hover background-modifier-active-hover interactive-hover nav-item-background-hover code-bracket-background");
  set(border, "background-modifier-border background-modifier-border-hover menu-border-color modal-border-color tab-divider-color tab-outline-color titlebar-border-color status-bar-border-color nav-indentation-guide-color hr-color table-border-color table-header-border-color checkbox-border-color code-border-color");
  // Workspace chrome (pane dividers, tab/title/status bar outlines) uses a softer line in dark
  // palettes: the border blended 65% toward the sidebar background. Content borders keep `border`.
  set(light ? border : blend(border, chromeBackground, 0.65), "divider-color tab-divider-color tab-outline-color titlebar-border-color status-bar-border-color");
  set(f.base, "text-normal caret-color nav-item-color-active nav-item-color-selected nav-item-color-hover tab-text-color-active tab-text-color-focused-active tab-text-color-focused-active-current titlebar-text-color-focused nav-heading-color nav-heading-color-hover icon-color-hover icon-color-focused inline-title-color graph-text");
  set(f.muted, "text-muted nav-item-color tab-text-color tab-text-color-focused titlebar-text-color status-bar-text-color nav-heading-color-collapsed nav-heading-color-collapsed-hover nav-collapse-icon-color icon-color blockquote-color");
  set(f.faint, "text-faint input-placeholder-color nav-collapse-icon-color-collapsed heading-formatting");
  set(a.base, "text-accent text-accent-hover color-accent interactive-accent background-modifier-border-focus link-color link-color-hover link-external-color link-external-color-hover link-unresolved-color checkbox-color checkbox-color-hover icon-color-active nav-item-color-highlighted tab-text-color-focused-highlighted graph-node-focused tag-color tag-color-hover tag-border-color tag-border-color-hover");
  set(a.hover, "interactive-accent-hover color-accent-1 color-accent-2");
  set(a.foreground, "text-on-accent text-on-accent-inverted checkbox-marker-color");
  set(s.base, "text-selection table-selection tag-background tag-background-hover");
  set(s.onSunken, "nav-item-background-active nav-item-background-selected");
  set(s.strong, "text-highlight-bg");
  set(f.base, "erdfox-selection-foreground");
  set(status.error, "text-error");
  set(status.success, "text-success");
  set(status.warning, "text-warning");
  for (const role of ["error", "success", "warning"]) set(blend(b.base, status[role], light ? 0.16 : 0.20), `background-modifier-${role}`);
  set(f.base, "code-normal");
  for (const [target, role] of Object.entries({ "code-comment": "comment", "code-function": "function", "code-keyword": "keyword", "code-operator": "operator", "code-property": "property", "code-string": "string", "code-tag": "tag", "code-value": "number", "erdfox-syntax-variable": "variable", "erdfox-syntax-regexp": "regexp" })) {
    set(x[role], target);
  }
  set(f.muted, "code-punctuation");
  set(status.error, "code-important");
  for (let i = 1; i <= 6; i++) set(f.strong, `h${i}-color`);
  const scale = { "00": b.base, "05": b.sunken, "10": b.raised, "20": b.raised, "25": b.overlay, "30": border, "35": border, "40": f.faint, "50": f.faint, "60": f.muted, "70": f.muted, "100": f.base };
  for (const [step, value] of Object.entries(scale)) set(value, `color-base-${step}`);
  for (const [target, source] of Object.entries({ red: "red", orange: "orange", yellow: "yellow", green: "green", cyan: "cyan", blue: "blue", purple: "magenta", pink: "pink" })) {
    set(hue[source], `color-${target}`);
    set(rgb(hue[source]).join(", "), `color-${target}-rgb`);
  }
  const [h, sat, l] = hsl(a.base);
  set(h, "accent-h"); set(sat, "accent-s"); set(l, "accent-l");
  set(`${h}, ${sat}, ${l}`, "color-accent-hsl interactive-accent-hsl");
  for (const role of ["success", "error"]) set(rgb(v[`--background-modifier-${role}`]).join(", "), `background-modifier-${role}-rgb`);
  set(rgb(s.strong).join(", "), "text-highlight-bg-rgb");
  set("1px", "hr-thickness");
  set("1", "link-unresolved-opacity");
  set("normal", "callout-blend-mode");
  return v;
}
