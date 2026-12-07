// Gate G10: every short form and unfamiliar name is written out on each step of each scenario where it
// first appears, and the glossary (js/glossary.js) lists it; no record id of the data shows on any step.
// Walks the page in Chromium: each of the seven scenarios, each of its five steps, on the recommended
// path and on doing nothing, and runs Vici's shortFormProblems(html, glossary) on the screen's markup
// (the claim, the key figures, both exhibits and the decision bar) and recordIdProblems on its text.
// First proves both checks can fail on planted markup. Prints WORDS OK.
// Usage: NODE_PATH="$(npm root -g)" node history/gates/words.mjs
import path from "node:path";
import { pathToFileURL } from "node:url";
import { APP_ROOT, viciDir, launchBrowser, serveStatic, offlineContext, loadApp, STEP_IDS } from "../../tests/lib/harness.mjs";

const dir = viciDir();
if (!dir) { console.log("FAIL  no ViciDesign checkout next to this repository"); process.exit(1); }
const { shortFormProblems } = await import(pathToFileURL(path.join(dir, "scripts", "lib", "shortforms.mjs")).href);
const { recordIdProblems } = await import(pathToFileURL(path.join(dir, "scripts", "lib", "ids.mjs")).href);
const { GLOSSARY } = await import(pathToFileURL(path.join(APP_ROOT, "js", "glossary.js")).href);
const app = await loadApp();
const W = globalThis.WORLD;
const ids = new Set([...W.trains, ...W.points, ...W.changes, ...W.observations, ...(W.connections || [])].map((x) => x?.id).filter(Boolean));
for (const s of app.SCENARIOS) ids.add(s.id);

const results = [];
const check = (ok, what) => results.push([!!ok, what]);
const glossary = GLOSSARY.map((g) => ({ term: g.term, forms: g.forms || [] }));
check(shortFormProblems("<p>ICE 618 leaves.</p>", glossary).length > 0 && !shortFormProblems("<p>ICE (Intercity Express) 618 leaves.</p>", glossary).length, "control: a short form not written out is caught; written out and listed, it passes");
check(shortFormProblems("<p>TCMS (train control and management system) logs.</p>", [{ term: "ICE" }]).length > 0, "control: a short form missing from the glossary is caught");
check(recordIdProblems("<p>The log says OPS-05.</p>", ids).length > 0, "control: a record id on a step is caught");
check(GLOSSARY.every((g) => g.term && g.long && g.source), `the glossary gives each of its ${GLOSSARY.length} entries a long form and a source`);

const SLUGS = { "SC-PLATFORM": "platform-change", "SC-DIVERSION": "diversion", "SC-OPSSTOP": "operational-stop", "SC-TERMINUS": "new-terminus", "SC-COACH": "coach-order", "SC-FPLO": "construction-order", "SC-EUROPE": "european-timetable" };
const server = await serveStatic();
const browser = await launchBrowser();
const found = new Map();
let states = 0;
try {
  for (const s of app.SCENARIOS) {
    for (const choice of ["recommended", "baseline"]) {
      const { context } = await offlineContext(browser, { viewport: { width: 1280, height: 720 } });
      const page = await context.newPage();
      await page.goto(`${server.base}?scenario=${SLUGS[s.id]}&guide=0`);
      await page.waitForFunction(() => document.documentElement.dataset.boot === "ready", null, { timeout: 20000 });
      for (const [i, id] of STEP_IDS.entries()) {
        if (id === "prepare") {
          await page.click(choice === "recommended" ? '.option[data-recommended="true"] [data-action="approve"]' : '.option[data-option="baseline"] [data-action="approve"]');
          const ok = await page.waitForSelector('#steps [data-step="prepare"] button:not([disabled])', { timeout: 20000 }).then(() => true, () => false);
          if (!ok) { found.set(`step 5 never opened after ${choice === "recommended" ? "the recommended option" : "accepting the risk"}`, `${s.id} ${choice}`); break; }
        }
        await page.keyboard.press(String(i + 1));
        await page.waitForFunction(() => document.getElementById("turn").dataset.tone !== "working", null, { timeout: 15000 }).catch(() => {});
        await page.waitForTimeout(150);
        const html = await page.evaluate(() => document.querySelector("main").outerHTML.replace(/<!--[\s\S]*?-->/g, ""));
        const text = await page.evaluate(() => document.querySelector("main").innerText);
        states += 1;
        const where = `${s.id} ${choice}, step ${i + 1}`;
        for (const p of shortFormProblems(html, glossary)) if (!found.has(p)) found.set(p, where);
        for (const p of recordIdProblems(text, ids)) if (!found.has(p)) found.set(p, where);
      }
      await context.close();
    }
  }
} finally {
  await browser.close();
  await server.close();
}
check(states === 70 && !found.size, `${states} steps of seven scenarios on two paths: every short form written out where it first appears and listed, no record id${found.size ? `; ${[...found].slice(0, 12).map(([p, at]) => `${p} (${at})`).join("; ")}${found.size > 12 ? `; and ${found.size - 12} more` : ""}` : ""}`);

for (const [ok, what] of results) console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
const failed = results.filter(([ok]) => !ok).length;
if (failed) { console.log(`\n${failed} check(s) failed.`); process.exit(1); }
console.log("\nWORDS OK");
