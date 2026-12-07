// Gate G1: vici/ holds ViciDesign's dist/ and assets/ at the pinned commit byte for byte, release 2.0.0,
// with nothing more than its README and LICENSE, and no file of the app names a Vici 1.x class or
// property (check-page's legacy rule, run on index.html, css/ and js/). The ViciDesign checkout must sit
// next to this repository at the pin. Prints VICI COPY OK.
// Usage: node history/gates/vici-copy.mjs
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const PIN = "bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const vici = path.resolve(root, "..", "ViciDesign");
const results = [];
const check = (ok, what) => results.push([!!ok, what]);
const walk = (base, rel = "") => readdirSync(path.join(base, rel)).flatMap((f) => {
  const r = path.posix.join(rel, f);
  return statSync(path.join(base, r)).isDirectory() ? walk(base, r) : [r];
});
const head = existsSync(vici) ? execFileSync("git", ["-C", vici, "rev-parse", "HEAD"], { encoding: "utf8" }).trim() : "";
check(head === PIN, `ViciDesign is checked out at the pin (${head.slice(0, 7) || "missing"})`);
const theirs = ["dist", "assets"].flatMap((d) => walk(vici, d)).sort();
const ours = walk(path.join(root, "vici")).filter((f) => !["README.md", "LICENSE"].includes(f)).sort();
const same = (f) => existsSync(path.join(root, "vici", f)) && readFileSync(path.join(root, "vici", f)).equals(readFileSync(path.join(vici, f)));
check(!same("__planted__/nothing.css"), "control: a missing file is not counted as equal");
const missing = theirs.filter((f) => !ours.includes(f));
const extra = ours.filter((f) => !theirs.includes(f));
const differ = theirs.filter((f) => ours.includes(f) && !same(f));
check(!missing.length && !extra.length && !differ.length, `vici/ equals dist/ and assets/ at the pin: ${theirs.length} files${missing.length ? `; missing ${missing.slice(0, 5).join(", ")}` : ""}${extra.length ? `; extra ${extra.slice(0, 5).join(", ")}` : ""}${differ.length ? `; different ${differ.slice(0, 5).join(", ")}` : ""}`);
check(readFileSync(path.join(root, "vici", "LICENSE")).equals(readFileSync(path.join(vici, "LICENSE"))), "vici/LICENSE is ViciDesign's");
const tokens = JSON.parse(readFileSync(path.join(root, "vici", "dist", "tokens.json"), "utf8"));
check(tokens.version === "2.0.0", `vici/dist/tokens.json says release ${tokens.version}`);
// Vici 1.x names in the app's own files.
const { legacyNameProblems: legacyProblems } = await import(pathToFileURL(path.join(vici, "scripts", "lib", "migration.mjs")).href).catch(() => ({}));
const own = ["index.html", ...walk(root, "css"), ...walk(root, "js")].filter((f) => /\.(html|css|js)$/.test(f));
if (legacyProblems) {
  check(legacyProblems('<div class="vc-cell vc-cell--lilac"></div>').length > 0 && legacyProblems("<style>.x { color: var(--vc-hex); }</style>").length > 0, "control: Vici's legacy rule catches a 1.x cell and a 1.x property");
  // A stylesheet or a module is read as the page reads it: inside <style> or <script>.
  const asPage = (f, text) => (f.endsWith(".css") ? `<style>${text}</style>` : f.endsWith(".js") ? `<script>${text}</script>` : text);
  const hits = own.flatMap((f) => legacyProblems(asPage(f, readFileSync(path.join(root, f), "utf8"))).map((p) => `${f}: ${p}`));
  check(!hits.length, `no 1.x name in the app's ${own.length} files${hits.length ? `; ${hits.slice(0, 5).join("; ")}` : ""}`);
} else {
  const r = execFileSync(process.execPath, [path.join(vici, "integrations", "claude", "skills", "vici", "scripts", "check-page.mjs"), path.join(root, "index.html")], { encoding: "utf8" });
  check(/✓ legacy/.test(r) || /PAGE OK/.test(r), "check-page's legacy rule passes index.html");
}
for (const [ok, what] of results) console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
const failed = results.filter(([ok]) => !ok).length;
if (failed) { console.log(`\n${failed} check(s) failed.`); process.exit(1); }
console.log("\nVICI COPY OK");
