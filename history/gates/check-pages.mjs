// Gate G2: Vici's check-page.mjs, from the ViciDesign checkout at the pin, passes every HTML page of the
// site (every .html outside vici/, tests/, tools/ and .git). It first runs on a planted copy of index.html
// with a Play button and a countdown, which must fail. Prints ALL PAGES OK.
// Usage: node history/gates/check-pages.mjs
import { readdirSync, statSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from "node:fs";
import { spawnSync } from "node:child_process";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const script = path.resolve(root, "..", "ViciDesign", "integrations", "claude", "skills", "vici", "scripts", "check-page.mjs");
const SKIP = new Set(["vici", "tests", "tools", ".git", "node_modules", "history"]);
const walk = (rel = "") => readdirSync(path.join(root, rel)).flatMap((f) => {
  const r = path.join(rel, f);
  if (statSync(path.join(root, r)).isDirectory()) return SKIP.has(f) ? [] : walk(r);
  return f.endsWith(".html") ? [r] : [];
});
const run = (file) => spawnSync(process.execPath, [script, file], { cwd: root, encoding: "utf8" });
const results = [];
const check = (ok, what) => results.push([!!ok, what]);
// The control: a planted page beside the real one, so its relative links still resolve.
const tmp = mkdtempSync(path.join(os.tmpdir(), "tt-page-"));
const planted = path.join(root, "__planted_check_page__.html");
try {
  const html = readFileSync(path.join(root, "index.html"), "utf8").replace("</main>", '<button type="button" id="play">Play</button><p>Next in 10 s</p></main>');
  writeFileSync(planted, html);
  const r = run(planted);
  check(r.status !== 0 && !/PAGE OK/.test(r.stdout), "control: a copy of the page with Play and a countdown fails check-page");
} finally {
  rmSync(planted, { force: true });
  rmSync(tmp, { recursive: true, force: true });
}
const pages = walk();
for (const p of pages) {
  const r = run(p);
  const bad = (r.stdout || "").split("\n").filter((l) => /^✗|FAIL/.test(l.trim()));
  check(r.status === 0 && /PAGE OK/.test(r.stdout), `${p}: check-page prints PAGE OK${bad.length ? `; ${bad.join(" | ")}` : ""}`);
}
check(pages.length >= 1, `${pages.length} page(s) checked: ${pages.join(", ")}`);
for (const [ok, what] of results) console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
const failed = results.filter(([ok]) => !ok).length;
if (failed) { console.log(`\n${failed} check(s) failed.`); process.exit(1); }
console.log("\nALL PAGES OK");
