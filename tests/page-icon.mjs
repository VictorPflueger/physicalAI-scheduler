// The page icon: a prototype's mark is the icon its card shows on Victor's website. Vici 2.0 draws no
// hexagon, so the favicon is that icon on Vici's square merlot tile, and the page shows the icon itself.
//   favicon   favicon.svg is exactly the tile drawn for small sizes (byte for byte), with the icon's
//             own path from vici/dist/vici-icons.svg;
//   page      the band's brand and the loading screen (at vc-icon--xl) show the icon with Vici's
//             classes, hidden from screen readers, and no 1.x cell or logo is left;
//   website   when a checkout of the website (VictorPflueger/VIP) sits next to this repository, its
//             data/prototypes.js still gives this prototype the same icon and kind. Without one,
//             that part is skipped and says so. If the card changes, the page icon changes with it.
// The values are in tests/lib/prototype.mjs.
// Usage: node tests/page-icon.mjs
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { APP_ROOT } from "./lib/harness.mjs";
import { NAME, PAGE_ICON } from "./lib/prototype.mjs";

const results = [];
const check = (ok, what) => results.push([ok, what]);
const read = (f) => readFileSync(path.join(APP_ROOT, f), "utf8");

// favicon.svg, byte for byte.
const favicon = read("favicon.svg");
check(favicon === PAGE_ICON.favicon, `favicon.svg is exactly the ${PAGE_ICON.tone} with the ${PAGE_ICON.icon} icon${favicon === PAGE_ICON.favicon ? "" : ` (${favicon.length} bytes, expected ${PAGE_ICON.favicon.length})`}`);
const html = read("index.html");
check(/<link rel="icon" href="favicon\.svg" type="image\/svg\+xml">/.test(html), "index.html names favicon.svg as the page's icon");

// The icon's own drawing in Vici's sprite: the favicon draws the same path.
const sprite = read("vici/dist/vici-icons.svg");
const symbol = (sprite.match(new RegExp(`<symbol id="vc-${PAGE_ICON.icon}"[\\s\\S]*?</symbol>`)) || [""])[0];
const drawn = [...symbol.matchAll(/\sd="([^"]+)"/g)].map((m) => m[1].replace(/\s+/g, " ").trim()).join(" ");
const inFavicon = (favicon.match(/transform="translate[^"]*"[^>]*/) ? favicon.match(/<path d="([^"]+)"[^>]*transform=/) || [] : [])[1] || "";
const norm = (d) => d.replace(/([A-Za-z])/g, " $1 ").replace(/\s+/g, " ").trim();
check(!!symbol && norm(inFavicon) === norm(drawn), `favicon.svg draws Vici's own ${PAGE_ICON.icon} icon (sprite: "${drawn}", favicon: "${inFavicon}")`);
check(/<path d="M0 0H120V120H0Z" fill="#250010"\/>/.test(favicon) && !/polygon|circle|ellipse|rx=/.test(favicon), "favicon.svg is a square merlot tile, nothing round and no hexagon");

/** The page's icons in a stretch of markup: [{ classes, hidden }]. */
function icons(markup) {
  return [...markup.matchAll(/<span\b([^>]*)><\/span>/g)]
    .map((m) => ({ classes: ((m[1].match(/\bclass="([^"]*)"/) || [])[1] || "").split(/\s+/).filter(Boolean), hidden: /\baria-hidden="true"/.test(m[1]) }))
    .filter((i) => i.classes.includes("vc-icon"));
}
const section = (re) => (html.match(re) || [])[0] || "";
const brand = section(/<span class="vc-header__brand">[\s\S]*?<\/span>[^<]*<\/span>/);
const boot = section(/<div id="boot"[\s\S]*?<\/noscript>/);
const bootBrand = section(/<p class="boot-brand">[\s\S]*?<\/p>/);
const want = (i, extra = []) => i.hidden && i.classes.includes(`vc-icon--${PAGE_ICON.icon}`) && extra.every((x) => i.classes.includes(x))
  && i.classes.every((x) => ["vc-icon", `vc-icon--${PAGE_ICON.icon}`, ...extra].includes(x));
const inBrand = icons(brand);
check(inBrand.length === 1 && want(inBrand[0]), `the band's brand shows vc-icon--${PAGE_ICON.icon}, hidden from screen readers (${JSON.stringify(inBrand)})`);
check(brand.replace(/<[^>]+>/g, "").trim() === NAME, `the band's brand names "${NAME}" beside the icon`);
const inBoot = icons(bootBrand);
check(boot.includes(bootBrand) && inBoot.length === 1 && want(inBoot[0], ["vc-icon--xl"]) && bootBrand.includes(NAME), `the loading screen shows the icon at vc-icon--xl next to the name (${JSON.stringify(inBoot)})`);
check(!/class="brand-mark"|vc-cell/.test(html), "no 1.x cell or former logo (vc-cell, brand-mark) is left on the page");

// The website's card, when its checkout sits next to this repository.
const site = ["VIP", "vip"].map((d) => path.resolve(APP_ROOT, "..", d, "data", "prototypes.js")).find((f) => existsSync(f));
let skipped = null;
if (site) {
  const context = { window: {} };
  vm.runInNewContext(readFileSync(site, "utf8"), context, { filename: site });
  const card = (context.window.PROTOTYPES || []).find((p) => p.name === NAME);
  const kind = (card?.kind || "prototype").trim().toLowerCase();
  check(!!card, `the website lists ${NAME} (${path.relative(APP_ROOT, site)})`);
  check(card?.icon === PAGE_ICON.icon, `the website's card shows the icon "${PAGE_ICON.icon}" (it shows "${card?.icon}")`);
  check(kind === PAGE_ICON.kind, `the website's card is a ${PAGE_ICON.kind} (it is a ${kind})`);
} else {
  skipped = "no checkout of the website (VIP) next to this repository: its card was not compared";
}

for (const [ok, what] of results) console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
if (skipped) console.log(`SKIP  ${skipped}`);
const failed = results.filter(([ok]) => !ok).length;
if (failed) {
  console.error(`\n${failed} page-icon check(s) failed.`);
  process.exit(1);
}
console.log(`\nThe page icon matches ${NAME}'s card${skipped ? " (the website itself not compared)" : " on the website"}.`);
