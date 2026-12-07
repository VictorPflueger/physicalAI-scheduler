// Gate G15: the partner review in history/REVIEW-3.0.0.md ends in the verdict "ready" with nothing on
// its fix list. The file must have a "## Partner review" section with a line "Verdict: ready" and a
// "### Fix" list that says "Nothing." (or has no items). Prints PARTNER READY.
// Usage: node history/gates/partner.mjs
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const file = path.join(root, "history", "REVIEW-3.0.0.md");
/** The partner section's verdict and its open fixes. */
function judge(text) {
  const sec = (text.split(/^## Partner review\s*$/m)[1] || "").split(/^## /m)[0];
  const verdict = (sec.match(/^Verdict:\s*\**([a-z ]+?)\**\s*$/mi) || [])[1]?.trim().toLowerCase() || null;
  const fix = (sec.split(/^### Fix\s*$/m)[1] || "").split(/^### /m)[0];
  const open = fix.split("\n").filter((l) => /^\s*[-*\d]+[.)]?\s+\S/.test(l));
  return { found: !!sec.trim(), verdict, open, nothing: /^\s*Nothing\.?\s*$/m.test(fix) || (!!fix.trim() && !open.length) };
}
const results = [];
const check = (ok, what) => results.push([!!ok, what]);
const planted = judge("## Partner review\nVerdict: ready\n### Fix\n- The claim is too long.\n### Keep\n- x\n");
check(planted.open.length === 1, "control: a fix still on the list is caught");
const j = existsSync(file) ? judge(readFileSync(file, "utf8")) : { found: false };
check(j.found, "history/REVIEW-3.0.0.md has a partner review");
check(j.verdict === "ready", `its verdict is ready (${j.verdict})`);
check(j.nothing && !j.open?.length, `nothing is left on its fix list${j.open?.length ? `: ${j.open.join(" | ")}` : ""}`);
for (const [ok, what] of results) console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
if (results.some(([ok]) => !ok)) process.exit(1);
console.log("\nPARTNER READY");
