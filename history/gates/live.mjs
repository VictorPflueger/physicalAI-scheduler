// Gate G17: merged and live. The branch's pull request is merged into main; GitHub Pages' latest build
// is of the merge commit (or a later commit of main that contains it) and built; the "live site"
// workflow ran on that commit and succeeded (it opens the published page and runs the platform change
// to Done there, tests/live_site.mjs). Reads everything through the GitHub API. Prints LIVE OK.
// Usage: node history/gates/live.mjs [branch]
import { execFileSync } from "node:child_process";

const REPO = "VictorPflueger/physicalAI-scheduler";
const branch = process.argv[2] || execFileSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { encoding: "utf8" }).trim();
const api = (p) => JSON.parse(execFileSync("gh", ["api", p], { encoding: "utf8", maxBuffer: 32 * 1024 * 1024 }));
const results = [];
const check = (ok, what) => results.push([!!ok, what]);
const pr = api(`repos/${REPO}/pulls?state=closed&head=${REPO.split("/")[0]}:${branch}&per_page=10`).filter((p) => p.merged_at).sort((a, b) => b.number - a.number)[0];
check(!!pr, `the pull request for ${branch} is merged${pr ? ` (#${pr.number}, ${pr.merge_commit_sha.slice(0, 7)})` : ""}`);
if (pr) {
  const merge = pr.merge_commit_sha;
  // The Pages API is closed to this sandbox's proxy, so the build is read from Pages' own workflow run:
  // the latest "pages build and deployment" run on main.
  const pages = api(`repos/${REPO}/actions/runs?branch=main&per_page=50`).workflow_runs.filter((r) => /pages build and deployment/i.test(r.name))[0];
  const build = { commit: pages?.head_sha, status: pages ? (pages.status === "completed" ? (pages.conclusion === "success" ? "built" : pages.conclusion) : pages.status) : "none" };
  const contains = !!build.commit && (build.commit === merge || api(`repos/${REPO}/compare/${merge}...${build.commit}`).status === "ahead");
  check(build.status === "built" && contains, `Pages built ${build.commit?.slice(0, 7)} (${build.status}), which holds the merge`);
  const runs = api(`repos/${REPO}/actions/runs?head_sha=${build.commit}&per_page=50`).workflow_runs.filter((r) => /live site/i.test(r.name));
  const ok = runs.find((r) => r.status === "completed" && r.conclusion === "success");
  check(!!ok, `the live-site workflow passed on ${build.commit?.slice(0, 7)}${runs.length ? ` (${runs.map((r) => `${r.status}/${r.conclusion}`).join(", ")})` : " (no run yet)"}`);
}
for (const [ok, what] of results) console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
if (results.some(([ok]) => !ok)) process.exit(1);
console.log("\nLIVE OK");
