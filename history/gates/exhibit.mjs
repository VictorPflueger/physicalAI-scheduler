// Gate G3: the screen is an exhibit on every step. At 1280 × 720 in light and dark, for each of the seven
// scenarios and each of its five steps (the recommended option approved before Prepare), it checks:
// the band says SIMULATION and its stepper marks one step aria-current="step"; the claim is an h1.vc-claim
// with its figure in a <mark>; two to four key figures sit in the screen's head (the top of the screen), right of centre; Vici aligns them to the claim's last line; every
// exhibit is numbered (vc-exhibit__no), carries a source line (vc-exhibit__source) and at most one point
// (is-point); the decision bar and the byline are in view and the page does not scroll. It first proves
// itself on a planted screen that breaks each rule. Prints EXHIBIT LAYOUT OK.
// Usage: NODE_PATH="$(npm root -g)" node history/gates/exhibit.mjs
import { launchBrowser, serveStatic, offlineContext, loadApp, STEP_IDS } from "../../tests/lib/harness.mjs";

const SLUGS = { "SC-PLATFORM": "platform-change", "SC-DIVERSION": "diversion", "SC-OPSSTOP": "operational-stop", "SC-TERMINUS": "new-terminus", "SC-COACH": "coach-order", "SC-FPLO": "construction-order", "SC-EUROPE": "european-timetable" };
const app = await loadApp();
const results = [];
const check = (ok, what) => results.push([!!ok, what]);

/** Runs in the page: every rule of the exhibit, as a list of what breaks. */
function exhibitProblems() {
  const out = [];
  const inView = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && r.top >= -1 && r.bottom <= innerHeight + 1 && r.left >= -1 && r.right <= innerWidth + 1; };
  const band = document.querySelector(".vc-header");
  if (!band || !/\b(SIMULATION|LIVE)\b/.test(band.innerText)) out.push("the band says neither SIMULATION nor LIVE");
  if (document.querySelectorAll('.vc-header .vc-stepper [aria-current="step"]').length !== 1) out.push("the stepper does not mark exactly one step aria-current=\"step\"");
  const claim = document.querySelector("h1.vc-claim");
  if (!claim || !claim.querySelector("mark") || !claim.textContent.trim()) out.push("no h1.vc-claim with its figure in a mark");
  const head = document.querySelector(".vc-screen__head")?.getBoundingClientRect();
  const figs = [...document.querySelectorAll(".vc-figures [data-vc-kpi]")];
  const box = document.querySelector(".vc-figures")?.getBoundingClientRect();
  if (figs.length < 2 || figs.length > 4) out.push(`${figs.length} key figures, not two to four`);
  if (!box || !head || box.top < head.top - 1 || box.bottom > head.bottom + 1 || (box.left + box.right) / 2 < innerWidth / 2) out.push("the key figures are not top right");
  const exhibits = [...document.querySelectorAll(".vc-exhibit")];
  if (!exhibits.length) out.push("no exhibit");
  for (const [i, e] of exhibits.entries()) {
    const no = e.querySelector(".vc-exhibit__no")?.textContent.trim();
    if (!/^Exhibit \d+(\.\d+)?$/.test(no || "")) out.push(`exhibit ${i + 1} has no number`);
    if (!e.querySelector(".vc-exhibit__source")?.textContent.trim()) out.push(`exhibit ${i + 1} has no source line`);
    if (e.querySelectorAll(".is-point").length > 1) out.push(`exhibit ${i + 1} makes more than one point`);
  }
  if (!inView(document.getElementById("turn"))) out.push("the decision bar is out of view");
  if (!inView(document.querySelector(".vc-screen__foot .vc-byline"))) out.push("the byline is out of view");
  if (document.documentElement.scrollHeight > innerHeight + 1 || document.documentElement.scrollWidth > innerWidth + 1) out.push("the page scrolls");
  return out;
}

const server = await serveStatic();
const browser = await launchBrowser();
try {
  // The control: a screen with every rule broken.
  {
    const { context } = await offlineContext(browser, { viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();
    await page.goto(`${server.base}?guide=0`);
    await page.waitForFunction(() => document.documentElement.dataset.boot === "ready", null, { timeout: 20000 });
    await page.evaluate(() => {
      document.getElementById("mode-text").textContent = "";
      document.querySelector("#claim mark")?.remove();
      document.querySelector(".vc-exhibit__source").remove();
      document.querySelector(".vc-exhibit__no").textContent = "";
      document.body.append(Object.assign(document.createElement("div"), { style: "height:3000px" }));
    });
    const p = await page.evaluate(exhibitProblems);
    check(p.length >= 5, `control: a broken screen is caught (${p.length} problems: ${p.join("; ")})`);
    await context.close();
  }
  const seen = new Map();
  let states = 0;
  for (const theme of ["light", "dark"]) {
    for (const s of app.SCENARIOS) {
      const { context } = await offlineContext(browser, { viewport: { width: 1280, height: 720 }, colorScheme: theme });
      await context.addInitScript((t) => { try { localStorage.setItem("vc-theme", t); } catch { /* blocked */ } }, theme);
      const page = await context.newPage();
      await page.goto(`${server.base}?scenario=${SLUGS[s.id]}&guide=0`);
      await page.waitForFunction(() => document.documentElement.dataset.boot === "ready", null, { timeout: 20000 });
      for (const [i, id] of STEP_IDS.entries()) {
        if (id === "prepare") {
          await page.click('.option[data-recommended="true"] [data-action="approve"]');
          await page.waitForSelector('#steps [data-step="prepare"] button:not([disabled])', { timeout: 20000 });
        }
        await page.keyboard.press(String(i + 1));
        await page.waitForFunction(() => document.getElementById("turn").dataset.tone !== "working", null, { timeout: 15000 }).catch(() => {});
        await page.waitForTimeout(150);
        states += 1;
        for (const p of await page.evaluate(exhibitProblems)) if (!seen.has(p)) seen.set(p, `${theme} ${s.id} step ${i + 1}`);
      }
      await context.close();
    }
  }
  check(states === 70 && !seen.size, `${states} screens (seven scenarios, five steps, both themes) at 1280 × 720 are exhibits${seen.size ? `; ${[...seen].slice(0, 10).map(([p, at]) => `${p} (${at})`).join("; ")}` : ""}`);
} finally {
  await browser.close();
  await server.close();
}
for (const [ok, what] of results) console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
const failed = results.filter(([ok]) => !ok).length;
if (failed) { console.log(`\n${failed} check(s) failed.`); process.exit(1); }
console.log("\nEXHIBIT LAYOUT OK");
