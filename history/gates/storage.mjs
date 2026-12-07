// Gate G9: nothing is kept. After a full simulation (every step, the decision, both drafts) and a live run
// against a stand-in for Anthropic's API, the browser holds only vc-theme and Vici's vc-guide note: no
// key in local or session storage, IndexedDB, the Cache API or a cookie. The stores are read in the same
// context, then the page is reloaded and must ask for the key again (it lived in memory only). Vici's
// storedKeyProblems() judges them; it first proves it catches a planted session key.
// Usage: NODE_PATH="$(npm root -g)" node history/gates/storage.mjs
import path from "node:path";
import { pathToFileURL } from "node:url";
import { viciDir, launchBrowser, serveStatic, CORS, MOCK_KEY } from "../../tests/lib/harness.mjs";
import { createFakeClaude } from "../../tests/lib/fake-claude.mjs";

const dir = viciDir();
if (!dir) { console.log("FAIL  no ViciDesign checkout next to this repository"); process.exit(1); }
const { storedKeyProblems } = await import(pathToFileURL(path.join(dir, "scripts", "lib", "storage.mjs")).href);
const PREFIX = "timetable";
const results = [];
const check = (ok, what) => results.push([!!ok, what]);
check(storedKeyProblems({ local: ["vc-theme"], session: ["vc-guide:/x", "tt-key"] }, { prefix: PREFIX }).length === 1, "control: a planted session key (tt-key) is caught and vc-theme and vc-guide pass");

const server = await serveStatic();
const browser = await launchBrowser();
const stores = (page) => page.evaluate(async () => ({
  local: Object.keys(localStorage), session: Object.keys(sessionStorage),
  databases: (await (indexedDB.databases?.() || Promise.resolve([]))).map((d) => d.name),
  caches: "caches" in self ? await caches.keys() : [], cookie: document.cookie,
  values: [...Object.keys(localStorage).map((k) => localStorage.getItem(k)), ...Object.keys(sessionStorage).map((k) => sessionStorage.getItem(k))]
}));
try {
  const usage = { input_tokens: 600, cache_creation_input_tokens: 0, cache_read_input_tokens: 9000, output_tokens: 420 };
  const fake = createFakeClaude([
    { usage, stop: "tool_use", blocks: [{ type: "text", text: "Lead received. I read the operations log first." }, { type: "tool_use", id: "toolu_s1", name: "ops_list_changes", input: { train: "ICE 618" } }] },
    { usage, stop: "end_turn", blocks: [{ type: "text", text: "The operations log moved ICE 618 to platform 7 at 07:21." }] }
  ]);
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  await context.route(/^https?:\/\/(?!127\.0\.0\.1)/, async (route) => {
    const req = route.request();
    const u = new URL(req.url());
    if (u.host !== "api.anthropic.com") return route.abort("blockedbyclient");
    if (req.method() === "OPTIONS") return route.fulfill({ status: 204, headers: { ...CORS, "access-control-allow-headers": "*", "access-control-allow-methods": "GET,POST" } });
    if (u.pathname === "/v1/models") return route.fulfill({ status: 200, headers: { ...CORS, "content-type": "application/json" }, body: JSON.stringify({ data: [{ id: "claude-sonnet-5-5" }] }) });
    const out = fake.handle(req.postData() || "{}", req.headers());
    return route.fulfill({ status: out.status, headers: { ...CORS, ...out.headers }, body: out.body }).catch(() => {});
  });
  const page = await context.newPage();
  await page.goto(server.base);
  await page.waitForFunction(() => document.documentElement.dataset.boot === "ready", null, { timeout: 20000 });
  await page.keyboard.press("Escape");
  await page.click("[data-vc-theme-toggle]");
  for (const k of ["2", "3", "4"]) { await page.keyboard.press(k); await page.waitForTimeout(120); }
  await page.click('.option[data-recommended="true"] [data-action="approve"]');
  await page.waitForSelector('#steps [data-step="prepare"] button:not([disabled])', { timeout: 20000 });
  await page.keyboard.press("5");
  await page.waitForSelector("#turn-actions #approve-drafts", { timeout: 20000 });
  await page.click("#turn-actions #approve-drafts");
  await page.waitForFunction(() => document.getElementById("turn").dataset.tone === "done", null, { timeout: 20000 });
  await page.click("#start");
  await page.waitForSelector("#live-dialog[open]");
  await page.fill("#key-input", MOCK_KEY);
  await page.check("#live-ack");
  await page.click("#start-live");
  // The simulation already ended on "Done": first wait for the live run to start, then for it to end.
  await page.waitForFunction(() => /\bLIVE\b/.test(document.querySelector(".vc-header").innerText), null, { timeout: 15000 });
  await page.waitForFunction(() => /stopped|Done/.test(document.getElementById("turn-title").textContent + document.getElementById("turn-text").textContent), null, { timeout: 30000 });
  const after = await stores(page);
  const p = storedKeyProblems(after, { prefix: PREFIX });
  check(fake.requests.length >= 2, `the live run reached the stand-in (${fake.requests.length} model calls)`);
  check(!p.length, `after a full simulation and a live run only the allowed keys persist (local: ${after.local.join(", ") || "none"}; session: ${after.session.join(", ") || "none"})${p.length ? `; ${p.join("; ")}` : ""}`);
  check(!after.values.some((v) => (v || "").includes("sk-ant-")), "no stored value holds the key");
  await page.reload();
  await page.waitForFunction(() => document.documentElement.dataset.boot === "ready", null, { timeout: 20000 });
  await page.click("#start");
  await page.waitForSelector("#live-dialog[open]");
  const asks = await page.evaluate(() => ({ known: !document.getElementById("key-current").hidden, disabled: document.getElementById("start-live").disabled }));
  check(!asks.known && asks.disabled, `after a reload the page asks for the key again: it lived in memory only (${JSON.stringify(asks)})`);
  await context.close();
} catch (e) {
  check(false, `the run stopped: ${String(e.message || e).split("\n")[0]}`);
} finally {
  await browser.close();
  await server.close();
}
for (const [ok, what] of results) console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
const failed = results.filter(([ok]) => !ok).length;
if (failed) { console.log(`\n${failed} check(s) failed.`); process.exit(1); }
console.log("\nSTORAGE OK");
