// Gate G13: the screenshots for the pull request. Without --verify it takes them: the first screen (guide
// closed) and the decision (Propose, option A waiting) at 1920 × 1080, 1280 × 720 and 375 × 812, in light
// and dark, into history/screenshots/3.0.0/. With --verify it checks that all twelve are there, are PNGs
// of the right size and are newer than index.html, css/app.css and js/. Prints SCREENSHOTS OK.
// Usage: NODE_PATH="$(npm root -g)" node history/gates/screens.mjs [--verify]
import { existsSync, mkdirSync, readFileSync, statSync, readdirSync } from "node:fs";
import path from "node:path";
import { APP_ROOT, launchBrowser, serveStatic, offlineContext } from "../../tests/lib/harness.mjs";

const OUT = path.join(APP_ROOT, "history", "screenshots", "3.0.0");
const SIZES = [[1920, 1080], [1280, 720], [375, 812]];
const SHOTS = [["first-screen", "guide=0"], ["decision", "step=propose&guide=0"]];
const name = (shot, w, h, theme) => `${shot}-${w}x${h}-${theme}.png`;
const all = SIZES.flatMap(([w, h]) => ["light", "dark"].flatMap((t) => SHOTS.map(([s]) => [name(s, w, h, t), w, h])));

if (!process.argv.includes("--verify")) {
  mkdirSync(OUT, { recursive: true });
  const server = await serveStatic();
  const browser = await launchBrowser();
  try {
    for (const [w, h] of SIZES) for (const theme of ["light", "dark"]) for (const [shot, query] of SHOTS) {
      const { context } = await offlineContext(browser, { viewport: { width: w, height: h }, colorScheme: theme, deviceScaleFactor: 1 });
      await context.addInitScript((t) => { try { localStorage.setItem("vc-theme", t); } catch { /* blocked */ } }, theme);
      const page = await context.newPage();
      await page.goto(`${server.base}?${query}`);
      await page.waitForFunction(() => document.documentElement.dataset.boot === "ready", null, { timeout: 20000 });
      await page.waitForTimeout(900);
      await page.screenshot({ path: path.join(OUT, name(shot, w, h, theme)) });
      await context.close();
    }
  } finally {
    await browser.close();
    await server.close();
  }
}

const results = [];
const check = (ok, what) => results.push([!!ok, what]);
const size = (file) => { const b = readFileSync(file); return b.slice(1, 4).toString() === "PNG" ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null; };
const newest = Math.max(...["index.html", "css/app.css", ...readdirSync(path.join(APP_ROOT, "js")).map((f) => `js/${f}`)].map((f) => statSync(path.join(APP_ROOT, f)).mtimeMs));
const problems = [];
for (const [file, w, h] of all) {
  const f = path.join(OUT, file);
  if (!existsSync(f)) { problems.push(`${file} is missing`); continue; }
  const s = size(f);
  if (!s || s[0] !== w || s[1] !== h) problems.push(`${file} is ${s ? s.join(" × ") : "not a PNG"}, not ${w} × ${h}`);
  if (statSync(f).mtimeMs < newest) problems.push(`${file} is older than the page`);
}
check(!problems.length, `${all.length} screenshots in history/screenshots/3.0.0, each a PNG of its size and newer than the page${problems.length ? `; ${problems.slice(0, 6).join("; ")}` : ""}`);
for (const [ok, what] of results) console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
if (results.some(([ok]) => !ok)) process.exit(1);
console.log("\nSCREENSHOTS OK");
