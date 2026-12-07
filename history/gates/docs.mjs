// Gate G11: README.md, DESIGN.md and DEMO_SCRIPT.md describe 3.0.0 as the page now works, and
// js/config.js says 3.0.0. No doc tells a presenter to use Play, Pause, Replay, Space to pause, a
// countdown or Start agent, or names "Detection → decision"; README and DESIGN name Run it live. Then the
// repository's own doc suites (tests/docs.mjs, tests/figures.mjs docs) must pass. Prints DOCS OK.
// Usage: node history/gates/docs.mjs
import { readFileSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const read = (f) => readFileSync(path.join(root, f), "utf8");
const results = [];
const check = (ok, what) => results.push([!!ok, what]);
// What 3.0.0 no longer has. The README's History line may say Play was dropped.
const STALE = /\b(?:Play|Pause|Replay)\b|press Space|Space pauses|countdown|Start agent|Detection → decision|plays by itself/;
const stale = (text) => text.split("\n").filter((l) => !/dropped Play|no Play|without Play|There is no Play/.test(l) && STALE.test(l));
check(stale("Closing the guide starts Play.").length === 1 && !stale("Version 3.0.0 dropped Play.").length, "control: an instruction to use Play is caught, the History line passes");
const version = (read("js/config.js").match(/\bversion:\s*"([^"]+)"/) || [])[1];
check(version === "3.0.0", `js/config.js says ${version}`);
for (const f of ["README.md", "DESIGN.md", "DEMO_SCRIPT.md"]) {
  check(existsSync(path.join(root, f)), `${f} exists`);
  if (!existsSync(path.join(root, f))) continue;
  const s = stale(read(f));
  check(!s.length, `${f} names nothing 3.0.0 dropped${s.length ? `: ${s.map((l) => l.slice(0, 90)).join(" | ")}` : ""}`);
}
check(/Version 3\.0\.0/.test(read("README.md")) && /Run it live/.test(read("README.md")) && /version: 3\.0\.0/.test(read("DESIGN.md")) && /Run it live/.test(read("DESIGN.md")), "README.md and DESIGN.md name 3.0.0 and Run it live");
for (const [file, args, token] of [["tests/docs.mjs", [], "DOCS OK"], ["tests/figures.mjs", ["docs"], "DOCS MATCH"], ["tests/lean.mjs", [], "LEAN OK"]]) {
  const r = spawnSync(process.execPath, [path.join(root, file), ...args], { cwd: root, encoding: "utf8" });
  check(r.status === 0 && (r.stdout || "").includes(token), `${file} ${args.join(" ")} prints ${token}`);
}
for (const [ok, what] of results) console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
const failed = results.filter(([ok]) => !ok).length;
if (failed) { console.log(`\n${failed} check(s) failed.`); process.exit(1); }
console.log("\nDOCS OK");
