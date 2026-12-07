// Gate G5: no auto-advance. Runs the showcase's still case at the full 30 seconds a step: on each of the
// five steps, left alone, the step, the stepper, the claim and the bar stay as they were and no Play,
// countdown or filling bar shows. A shorter IDLE_MS is refused, so the gate always waits the full time.
// Usage: NODE_PATH="$(npm root -g)" node history/gates/idle.mjs
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const r = spawnSync(process.execPath, [path.join(root, "tests", "showcase.mjs"), "still"], { cwd: root, encoding: "utf8", env: { ...process.env, IDLE_MS: "30000" }, maxBuffer: 64 * 1024 * 1024 });
const out = `${r.stdout || ""}${r.stderr || ""}`;
process.stdout.write(out);
const waited = (out.match(/left alone 30 s on (spot|check|calculate|propose|prepare)/g) || []).length;
if (r.status === 0 && /STILL OK/.test(out) && waited === 5) console.log("\nIDLE GATE OK");
else { console.log(`\nIDLE GATE FAILED (exit ${r.status}, ${waited} of 5 steps waited 30 s)`); process.exit(1); }
