#!/usr/bin/env node
/**
 * Theme gate, run by `npm run lint` (and therefore CI).
 *
 * 1. WCAG AA contrast. Reads the real :root tokens out of
 *    apps/web/src/index.css - not a copy - so it checks what ships, and fails if
 *    any text/background pair the theme defines drops below 4.5:1. The previous
 *    pink primary was 3.0:1 as text and nobody noticed; this is what notices.
 *
 * 2. Retired colours. Fails if the off-palette hexes the retheme removed come
 *    back into a component.
 *
 * No dependencies: node built-ins only.
 */
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const repo = fileURLToPath(new URL("..", import.meta.url));
// Optional path argument, so the gate itself can be tested against a bad theme.
const cssPath = process.argv[2] ?? join(repo, "apps/web/src/index.css");
const css = readFileSync(cssPath, "utf8");

// --- tokens ---------------------------------------------------------------
const root = css.match(/:root\s*\{([\s\S]*?)\n\}/);
if (!root) {
  console.error("check-contrast: no :root block found in index.css");
  process.exit(1);
}

const tokens = {};
for (const [, name, h, s, l] of root[1].matchAll(
  /--([\w-]+):\s*([\d.]+)\s+([\d.]+)%\s+([\d.]+)%/g,
)) {
  tokens[name] = [Number(h), Number(s), Number(l)];
}

function hslToRgb([h, s, l]) {
  s /= 100;
  l /= 100;
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0), f(8), f(4)];
}

function luminance(rgb) {
  const [r, g, b] = rgb.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const color = (name) => {
  if (!tokens[name]) throw new Error(`token --${name} not found in :root`);
  return hslToRgb(tokens[name]);
};

// [text, background, why]
const PAIRS = [
  ["foreground", "background", "body text on the page"],
  ["foreground", "card", "body text on a card"],
  ["foreground", "secondary", "body text on a blush wash"],
  ["muted-foreground", "background", "secondary text on the page"],
  ["muted-foreground", "card", "secondary text on a card"],
  ["muted-foreground", "muted", "secondary text on a muted surface"],
  ["primary", "background", "rose links and icons on the page"],
  ["primary", "card", "rose links and icons on a card"],
  ["primary", "secondary", "rose text on blush (soft buttons, glows behind glass)"],
  ["primary", "accent", "ghost buttons on hover"],
  ["secondary-foreground", "secondary", "soft button and badge labels"],
  ["accent-foreground", "accent", "menu item on hover"],
  ["primary-foreground", "primary", "white on a solid rose fill"],
  ["primary-warm", "background", "gradient headings, warm end"],
  ["primary-foreground", "primary-warm", "white on the rose gradient (chat header)"],
  ["cta-foreground", "cta", "orange CTA label"],
  ["cta-foreground", "cta-hover", "orange CTA label on hover"],
  ["success-foreground", "success", "success button label"],
  ["destructive-foreground", "destructive", "destructive button label"],
];

const AA = 4.5;
let failed = 0;

console.log("Contrast (WCAG AA, 4.5:1 for normal text)\n");
const report = (label, ratio, why) => {
  const ok = ratio >= AA;
  if (!ok) failed++;
  console.log(`  ${ok ? "pass" : "FAIL"}  ${ratio.toFixed(2).padStart(5)}:1  ${label.padEnd(44)} ${why}`);
};

for (const [fg, bg, why] of PAIRS) {
  report(`${fg} on ${bg}`, contrast(color(fg), color(bg)), why);
}

// --- retired colours ------------------------------------------------------
const RETIRED = new RegExp(
  [
    // Off-palette hexes the retheme removed.
    "#(4A6FA5|3A5A87|FF6B98|E85C87|FF9166|E57A53|47B881|3A9268)\\b",
    // A pink/rose written as a raw HSL inside an arbitrary Tailwind value, e.g.
    // shadow-[..._hsl(340_80%_55%/0.9)]. These are how the old theme leaked past
    // the tokens; use hsl(var(--primary)) or a token instead.
    "hsl\\(3[2-5]\\d_\\d+%_\\d+%",
  ].join("|"),
  "i",
);
// Dead pre-restructure copies nothing imports; see the retheme notes.
const SKIP = [/[\\/]components[\\/]home[\\/]/, /[\\/]components[\\/]forms[\\/]newsletter-form\.tsx$/];

function* tsxFiles(dir) {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) yield* tsxFiles(path);
    else if (path.endsWith(".tsx")) yield path;
  }
}

const strays = [];
for (const file of tsxFiles(join(repo, "apps/web/src"))) {
  if (SKIP.some((re) => re.test(file))) continue;
  readFileSync(file, "utf8")
    .split("\n")
    .forEach((line, i) => {
      if (RETIRED.test(line)) strays.push(`${relative(repo, file)}:${i + 1}: ${line.trim().slice(0, 100)}`);
    });
}

console.log(`\nRetired colours: ${strays.length === 0 ? "none" : strays.length}`);
for (const s of strays) console.log(`  FAIL  ${s}`);

if (failed || strays.length) {
  console.error(
    `\ncheck-contrast: ${failed} contrast failure(s), ${strays.length} retired colour(s). ` +
      "Use a theme token instead of a hex, and keep every pair at 4.5:1 or above.",
  );
  process.exit(1);
}
console.log("\ncheck-contrast: ok");
