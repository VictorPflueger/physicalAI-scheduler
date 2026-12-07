// Gate G12: keyboard, reflow and target size. In Chromium:
//   keyboard   the platform change from Spot to Done by keyboard alone: Tab reaches the decision bar's
//              button and every focused control shows a visible focus ring; Enter presses Next, approves
//              option A and both drafts; the guide closes on Escape; nothing needs a pointer
//   reflow     at 320 × 640 and 375 × 812 every step scrolls only down, never sideways, and every
//              visible button and field is at least 24 × 24 px (WCAG 2.5.8)
//   motion     with reduced motion, no animation runs longer than 1 ms after a step change or a decision;
//              a spinner is the exception Vici makes on purpose (it turns slowly, to show work goes on)
// Each part first proves itself on a planted page. Prints A11Y OK.
// Usage: NODE_PATH="$(npm root -g)" node history/gates/a11y.mjs
import { launchBrowser, serveStatic, offlineContext, STEP_IDS } from "../../tests/lib/harness.mjs";

const results = [];
/** Runs in the page: visible buttons and fields smaller than 24 × 24 px (WCAG 2.2 target size, minimum). */
function smallTargets() {
  return [...document.querySelectorAll("button, input, select, textarea, [role=button]")].filter((e) => {
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height || e.closest("dialog:not([open]), [hidden], .vc-visually-hidden")) return false;
    return r.width < 24 || r.height < 24;
  }).map((e) => `${e.id || e.className || e.tagName} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`);
}
const check = (ok, what) => results.push([!!ok, what]);
const server = await serveStatic();
const browser = await launchBrowser();
const ready = (page) => page.waitForFunction(() => document.documentElement.dataset.boot === "ready", null, { timeout: 20000 });
/** The focused element and whether it shows a ring: an outline, or a box shadow, of at least 1 px. */
const focusNow = (page) => page.evaluate(() => {
  const e = document.activeElement;
  if (!e || e === document.body) return { id: null, ring: false };
  const cs = getComputedStyle(e);
  const ring = (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) >= 1) || (cs.boxShadow && cs.boxShadow !== "none");
  return { id: e.id || e.textContent.trim().slice(0, 30) || e.tagName, ring, inTurn: !!e.closest("#turn") };
});
/** Tabs until the decision bar's button has the focus; every stop on the way must show its ring. */
async function tabToTurn(page, max = 60) {
  const stops = [];
  for (let i = 0; i < max; i++) {
    await page.keyboard.press("Tab");
    const f = await focusNow(page);
    stops.push(f);
    if (f.inTurn) return { ok: true, stops };
  }
  return { ok: false, stops };
}
try {
  // keyboard
  {
    const { context } = await offlineContext(browser, { viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();
    await page.goto(server.base);
    await ready(page);
    const guideOpen = await page.evaluate(() => document.getElementById("guide").open);
    await page.keyboard.press("Escape");
    const closed = !(await page.evaluate(() => document.getElementById("guide").open));
    check(guideOpen && closed, "the guide opens on start and closes on Escape");
    // The control: a button with its focus ring taken away is caught.
    await page.evaluate(() => { const b = document.getElementById("scenario-button"); b.style.setProperty("outline", "none", "important"); b.style.setProperty("box-shadow", "none", "important"); });
    await page.focus("#scenario-button");
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    const planted = await focusNow(page);
    check(planted.id === "scenario-button" && !planted.ring, "control: a control without its focus ring is caught");
    await page.reload();
    await ready(page);
    const bad = new Set();
    const pressTurn = async (want) => {
      const t = await tabToTurn(page);
      for (const s of t.stops) if (s.id && !s.ring) bad.add(s.id);
      const label = await page.evaluate(() => document.activeElement.textContent.trim());
      if (!t.ok || !want.test(label)) return `${label || "nothing"} (wanted ${want})`;
      await page.keyboard.press("Enter");
      await page.waitForTimeout(250);
      return null;
    };
    const misses = [];
    for (const step of STEP_IDS.slice(1, 4)) misses.push(await pressTurn(new RegExp(`Next: ${step[0].toUpperCase()}${step.slice(1)}`)));
    misses.push(await pressTurn(/Approve option A/));
    await page.waitForSelector('#steps [data-step="prepare"] button:not([disabled])', { timeout: 20000 });
    misses.push(await pressTurn(/Next: Prepare/));
    await page.waitForSelector("#turn-actions #approve-drafts", { timeout: 20000 });
    misses.push(await pressTurn(/Approve both drafts/));
    const done = await page.waitForFunction(() => document.getElementById("turn").dataset.tone === "done", null, { timeout: 15000 }).then(() => true, () => false);
    check(misses.every((m) => !m) && done, `by keyboard alone: Next to Check, Calculate and Propose, Approve option A, Next: Prepare, Approve both drafts, Done${misses.filter(Boolean).length ? `; missed ${misses.filter(Boolean).join("; ")}` : ""}`);
    check(!bad.size, `every control Tab reached showed a visible focus ring${bad.size ? `; without: ${[...bad].join(", ")}` : ""}`);
    await context.close();
  }
  // reflow
  {
    const { context } = await offlineContext(browser, { viewport: { width: 320, height: 640 } });
    const page = await context.newPage();
    await page.goto(`${server.base}?guide=0`);
    await ready(page);
    await page.evaluate(() => document.body.append(Object.assign(document.createElement("div"), { id: "wide-plant", style: "width:900px;height:4px" })));
    const planted = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
    await page.evaluate(() => document.getElementById("wide-plant").remove());
    check(planted, "control: a planted element wider than the window is caught");
    await page.evaluate(() => document.body.append(Object.assign(document.createElement("button"), { id: "tiny-plant", textContent: "x", style: "width:12px;height:12px;padding:0" })));
    const tiny = await page.evaluate(smallTargets);
    await page.evaluate(() => document.getElementById("tiny-plant").remove());
    check(tiny.some((t) => t.startsWith("tiny-plant")), "control: a planted 12 px button is caught");
    await context.close();
    for (const [w, h] of [[320, 640], [375, 812]]) {
      const ctx = await offlineContext(browser, { viewport: { width: w, height: h } });
      const p = await ctx.context.newPage();
      await p.goto(`${server.base}?guide=0`);
      await ready(p);
      const wide = [];
      const small = new Set();
      for (const [i, id] of STEP_IDS.entries()) {
        if (id === "prepare") {
          await p.click('.option[data-recommended="true"] [data-action="approve"]');
          await p.waitForSelector('#steps [data-step="prepare"] button:not([disabled])', { timeout: 20000 });
        }
        await p.keyboard.press(String(i + 1));
        await p.waitForTimeout(200);
        const m = await p.evaluate(() => ({ over: document.documentElement.scrollWidth - innerWidth, culprits: [...document.querySelectorAll("body *")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.right > innerWidth + 1 && !e.closest("dialog:not([open]), .vc-tooltip, [hidden]"); }).slice(0, 3).map((e) => e.id || e.className || e.tagName) }));
        if (m.over > 1) wide.push(`${id}: ${m.over} px (${m.culprits.join(", ")})`);
        for (const t of await p.evaluate(smallTargets)) small.add(`${id}: ${t}`);
      }
      check(!small.size, `${w} × ${h}: every button and field on every step is at least 24 × 24 px (WCAG 2.5.8)${small.size ? `; ${[...small].slice(0, 5).join("; ")}` : ""}`);
      check(!wide.length, `${w} × ${h}: every step reflows without sideways scrolling${wide.length ? `; ${wide.join("; ")}` : ""}`);
      await ctx.context.close();
    }
  }
  // motion
  {
    const { context } = await offlineContext(browser, { viewport: { width: 1280, height: 720 }, reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.goto(`${server.base}?guide=0`);
    await ready(page);
    const long = [];
    const control = await page.evaluate(() => { const d = document.createElement("div"); document.body.append(d); const a = d.animate([{ opacity: 0 }, { opacity: 1 }], 800); const n = document.getAnimations().filter((x) => x.playState === "running" && (x.effect?.getComputedTiming().duration || 0) > 1).length; a.cancel(); d.remove(); return n; });
    check(control >= 1, "control: a planted running animation is caught");
    for (const [i, id] of STEP_IDS.slice(0, 4).entries()) {
      await page.keyboard.press(String(i + 1));
      await page.waitForTimeout(30);
      const running = await page.evaluate(() => document.getAnimations().filter((x) => x.playState === "running" && (x.effect?.getComputedTiming().duration || 0) > 1 && x.animationName !== "vc-spin").map((x) => `${x.animationName || x.transitionProperty || "animation"} on ${x.effect?.target?.id || x.effect?.target?.className || "?"}`));
      if (running.length) long.push(`${id}: ${running.slice(0, 3).join(", ")}`);
    }
    await page.click('.option[data-recommended="true"] [data-action="approve"]');
    await page.waitForTimeout(30);
    const afterDecision = await page.evaluate(() => document.getAnimations().filter((x) => x.playState === "running" && (x.effect?.getComputedTiming().duration || 0) > 1 && x.animationName !== "vc-spin").map((x) => `${x.animationName || x.transitionProperty || "animation"} on ${x.effect?.target?.id || x.effect?.target?.className || "?"}`));
    if (afterDecision.length) long.push(`the decision: ${afterDecision.slice(0, 3).join(", ")}`);
    check(!long.length, `with reduced motion no animation runs on a step change or a decision${long.length ? `; ${long.join("; ")}` : ""}`);
    await context.close();
  }
} catch (e) {
  check(false, `stopped: ${String(e.message || e).split("\n")[0]}`);
} finally {
  await browser.close();
  await server.close();
}
for (const [ok, what] of results) console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
const failed = results.filter(([ok]) => !ok).length;
if (failed) { console.log(`\n${failed} check(s) failed.`); process.exit(1); }
console.log("\nA11Y OK");
