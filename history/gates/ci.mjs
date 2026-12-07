// Gate G16: every CI check on the pull request's head commit has completed green. Reads the open or
// merged pull request for this branch through the GitHub API (gh api), then the head commit's check
// runs; none may be pending, failed, cancelled or skipped by error. Prints CI GREEN.
// Usage: node history/gates/ci.mjs [branch]
import { execFileSync } from "node:child_process";

const REPO = "VictorPflueger/physicalAI-scheduler";
const branch = process.argv[2] || execFileSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { encoding: "utf8" }).trim();
const api = (p) => JSON.parse(execFileSync("gh", ["api", p], { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 }));
const pulls = api(`repos/${REPO}/pulls?state=all&head=${REPO.split("/")[0]}:${branch}&per_page=10`);
const pr = pulls.sort((a, b) => b.number - a.number)[0];
if (!pr) { console.log(`FAIL  no pull request for ${branch}`); process.exit(1); }
const sha = pr.head.sha;
const runs = api(`repos/${REPO}/commits/${sha}/check-runs?per_page=100`).check_runs;
const bad = runs.filter((r) => r.status !== "completed" || !["success", "neutral", "skipped"].includes(r.conclusion));
console.log(`PR #${pr.number} head ${sha.slice(0, 7)}: ${runs.length} check runs`);
for (const r of runs) console.log(`  ${r.conclusion || r.status}  ${r.name}`);
if (!runs.length || bad.length || !runs.some((r) => r.conclusion === "success")) { console.log(`FAIL  ${runs.length ? `${bad.length} not green` : "no check runs yet"}`); process.exit(1); }
console.log("\nCI GREEN");
