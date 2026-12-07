// Starts the Timetable Translator. It plays the default scenario, the platform change at Köln Hbf,
// through the simulation player to the point where a person decides, and shows its five steps as Vici
// exhibits. Nothing moves on by itself: the decision bar says in words what comes next and holds the one
// action, and a click on Next or a step, an arrow key, a clicker or ?step= moves the story. Where a person
// decides, the bar asks for the decision. Run it live starts the same steps with Claude on the visitor's
// own key; a replay and a live run fill the same run digest (js/run.js), so every step looks the same.

import { bus, newRunId } from "./events.js";
import { getModel } from "./world.js";
import { createSimulationPlayer } from "./simulation.js";
import { createLiveAgent } from "./agent.js";
import { MODELS, DEFAULT_MODEL, AGENT } from "./config.js";
import { digest, diagramAt, STEP_IDS } from "./run.js";
import { STEPS, story, keyFigures, guideFigures, aiLine, capital } from "./story.js";
import { renderStory, renderKpis, renderClaim } from "./view.js";
import { createDiagram } from "./diagram.js";
import { createShell, getParam, setParam } from "./shell.js";
import { playHeadless, estimateCost } from "./estimate.js";
import { forgetKey } from "./claude.js";
import { eurCents } from "./format.js";
import { writeOut } from "./glossary.js";

const $ = (id) => document.getElementById(id);
const modelOf = (id) => MODELS.find((m) => m.id === id) || MODELS.find((m) => m.id === DEFAULT_MODEL) || MODELS[0];
const DEFAULT = modelOf(DEFAULT_MODEL);
// The scenarios' links (?scenario=diversion), and names in plain words where the data has German terms.
const SLUGS = { "SC-PLATFORM": "platform-change", "SC-DIVERSION": "diversion", "SC-OPSSTOP": "operational-stop", "SC-TERMINUS": "new-terminus", "SC-COACH": "coach-order", "SC-FPLO": "construction-order", "SC-EUROPE": "european-timetable" };
const SHORT = { "SC-OPSSTOP": "Operational stop" };
const HINTS = {
  "SC-PLATFORM": "A platform change the channels missed",
  "SC-DIVERSION": "Two diverted trains, stops they will not make",
  "SC-OPSSTOP": "A stop where the doors stay shut",
  "SC-TERMINUS": "The train ends early, the app says otherwise",
  "SC-COACH": "First class at the other end of the platform",
  "SC-FPLO": "Track works make two trains late and break a connection",
  "SC-EUROPE": "A Belgian change the European timetable lacks"
};

const S = { scenario: null, mode: "simulation", model: DEFAULT, runId: null, events: [], r: null, view: null, step: 0, follow: false, busy: false, estimates: new Map(), started: false };
let shell, diagram, clock, model, guide, player, agent;

async function start() {
  for (const name of ["WORLD", "SCENARIOS", "REFERENCE_CASES", "SIM_RUNS"]) {
    if (!globalThis[name]) throw new Error(`A data file did not load (${name}). Deploy data/ next to index.html and reload.`);
  }
  model = getModel();
  guide = $("guide");
  diagram = createDiagram();
  $("diagram").append(diagram.element);
  addEventListener("resize", () => diagram.fit());
  player = createSimulationPlayer({ getSpeed: () => Infinity });
  agent = createLiveAgent({ onKeyRejected: () => forgetKey() });

  shell = createShell({
    steps: STEPS,
    onStep(id, how) {
      S.step = STEP_IDS.indexOf(id);
      if (S.mode === "live") S.follow = S.step >= (S.r?.reached ?? 0);
      draw();
      $("story").scrollTop = 0;
      document.querySelector(".vc-screen__body")?.scrollTo?.({ top: 0 });
      const st = S.view?.steps[S.step];
      if (st && how !== "code") shell.announce(`Step ${S.step + 1} of 5, ${st.label}: ${st.title}.${st.waits ? ` Your turn: ${st.turn?.text || ""}` : ""}`);
      if (how === "click" || how === "key") $("claim").focus({ preventScroll: true });
    },
    onForward: () => go(S.step + 1),
    onBack: () => go(S.step - 1),
    onStart: (mode, settings) => (mode === "live" ? startLive(settings) : openCase(S.scenario)),
    onCase: (slug) => openCase(findScenario(slug)),
    estimate: (modelId) => {
      const est = S.estimates.get(S.scenario?.id);
      return est ? estimateCost(est.events, S.scenario, modelId).eur : null;
    }
  });

  // Detection to decision: from the lead on screen to your approval, measured on this page.
  clock = shell.createClock((text, running) => shell.setKpi("Detection to decision", {
    value: text,
    note: running ? "running since the lead" : S.r?.decision ? "stopped at your decision" : "starts with the lead",
    tone: S.r?.decision && !running ? "decided" : ""
  }));

  // The guide opens by itself in a new tab. Closing it puts the lead on screen and starts the clock; the
  // story waits on its first step until the person moves on.
  guide.addEventListener("vc:guideclose", () => {
    begin();
    if (document.activeElement === document.body) $("claim").focus({ preventScroll: true });
  });

  shell.setCases(scenarioList().map((s) => ({ slug: SLUGS[s.id], title: s.title, short: SHORT[s.id] || s.short, hint: HINTS[s.id] || "" })), SLUGS[defaultScenario().id]);
  const first = findScenario(getParam("scenario"));
  const at = STEP_IDS.indexOf(getParam("step"));
  $("boot-status").textContent = "Building the agent's run…";
  // The guide's figures come from a headless run of the default scenario. It runs first: a headless run
  // takes the event bus for itself while it plays, and after a linked scenario had opened it left the bus
  // without a run, so that scenario ignored the person's decision (2.0.0 did this on ?scenario= links).
  fillGuide(await estimateFor(defaultScenario()));
  await openCase(first, { at: at >= 0 ? at : null, boot: true });
  document.documentElement.dataset.boot = "ready";
  $("boot").dataset.state = "done";
  setTimeout(() => $("boot")?.remove(), 400);
  if (!guide.open) begin();
}

/** The lead is on screen: the clock starts. */
function begin() {
  if (S.started) return;
  S.started = true;
  if (S.mode !== "live" && !S.r?.decision) clock.start();
  draw();
}

// ---- scenarios ------------------------------------------------------------------------------------------

function scenarioList() {
  const all = globalThis.SCENARIOS || [];
  return [...all.filter((s) => s.start_here), ...all.filter((s) => !s.start_here)];
}
const defaultScenario = () => scenarioList()[0];
const findScenario = (slugOrId) => scenarioList().find((s) => SLUGS[s.id] === slugOrId || s.id === slugOrId) || defaultScenario();

/** The scenario's estimated live cost, from a headless run of its script (once per scenario). */
async function estimateFor(scenario) {
  if (S.estimates.has(scenario.id)) return S.estimates.get(scenario.id);
  const events = await playHeadless(scenario);
  const e = { events, cost: estimateCost(events, scenario, DEFAULT.id) };
  S.estimates.set(scenario.id, e);
  return e;
}

/**
 * Opens a scenario in the simulation: its run plays at once, through the real tools and engine, up to
 * the point where a person decides, and the page shows its first step (or the step a link asked for).
 */
async function openCase(scenario, { at = null, boot = false } = {}) {
  stopRun();
  S.busy = true;
  S.scenario = scenario;
  S.mode = "simulation";
  S.model = DEFAULT;
  shell.setMode("simulation");
  $("scenario-name").textContent = SHORT[scenario.id] || scenario.short;
  if (!boot) draw();
  const est = await estimateFor(scenario);
  for (const el of document.querySelectorAll('.vc-live [data-fig="estimate"]')) el.textContent = eurCents(est.cost.eur);
  S.events = [];
  S.runId = newRunId();
  const rested = new Promise((resolve) => {
    const off = bus.onAny((ev) => {
      if (ev.run_id !== S.runId) return;
      S.events.push(ev);
      if (S.busy && ((ev.type === "state_change" && ev.payload.state === "awaiting_approval") || ev.type === "run_end")) resolve();
      if (!S.busy) schedule();
    });
    S.stopListening = off;
  });
  bus.beginRun({ run_id: S.runId, mode: "simulation" });
  bus.emit("run_start", { run_id: S.runId, mode: "simulation", entry: "scenario", scenario_id: scenario.id, title: scenario.title, seed: scenario.seed, sim_source: "authored" });
  player.play(globalThis.SIM_RUNS[scenario.id], { scenario: scenario.id });
  await rested;
  S.busy = false;
  clock.reset();
  if (S.started) clock.start();
  setParam("scenario", scenario.id === defaultScenario().id ? null : SLUGS[scenario.id]);
  S.step = 0;
  draw();
  shell.go(STEP_IDS[at ?? 0], "code");
  if (!boot) shell.announce(`${scenario.title}. Step 1 of 5: Spot.`);
}

/** Ends whatever runs now: the replay's player or a live agent. */
function stopRun() {
  if (player.isActive()) player.abort("Another scenario was opened.");
  if (agent.isActive()) agent.abort("Back to the simulation.");
  S.stopListening?.();
  S.stopListening = null;
  bus.endRun();
}

/** Shows step i, if it is ready. */
function go(i) {
  if (!S.view || i < 0 || i >= STEP_IDS.length || !S.view.steps[i].ready) return;
  shell.go(STEP_IDS[i], "key");
}

// ---- drawing --------------------------------------------------------------------------------------------

function schedule() {
  if (S.frame) return;
  S.frame = requestAnimationFrame(() => { S.frame = 0; draw(); });
}

function draw() {
  if (!S.scenario || !S.events.length) { shell.setMove(moveFor()); return; }
  const r = digest(S.events);
  S.r = r;
  S.view = story(r, { scenario: S.scenario, mode: S.mode });
  const v = S.view;
  const last = v.steps.reduce((k, s, i) => (s.ready ? i : k), 0);
  shell.setReached(STEP_IDS[last]);
  // A live run moves on as the agent does, unless the presenter looks back at an earlier step.
  if (S.mode === "live" && S.follow && S.step < r.reached) { shell.go(STEP_IDS[r.reached], "follow"); return; }
  if (!v.steps[S.step].ready) S.step = last;
  if (r.decision && clock.running()) clock.stop();
  shell.setKpi("Detection to decision", { note: clock.running() ? "running since the lead" : r.decision ? "stopped at your decision" : "starts with the lead", tone: r.decision && !clock.running() ? "decided" : "" });
  const train = S.scenario.train_id;
  const t = model.trains.get(train);
  const at = diagramAt(r, model, train, S.step);
  renderClaim(v, S.step, { scenario: S.scenario, train: t, alert: r.alert, mode: S.mode });
  renderStory(r, v, S.step, { scenario: S.scenario, model, mode: S.mode, handlers: { decide, decideDraft } });
  diagram.render({ ...at, ai: S.mode === "live" && !r.end && S.step === r.reached ? liveDoing(r) : aiLine(r, S.step) });
  const est = S.estimates.get(S.scenario.id);
  renderKpis(keyFigures(r, { mode: S.mode, estimate: est ? est.cost.eur : null, model: S.model.label }), shell.setKpi);
  const waiting = v.steps.findIndex((s) => s.waits);
  shell.setWaits(waiting >= 0 ? STEP_IDS[waiting] : null);
  shell.setMove(moveFor());
  // Every short form and unfamiliar name written out where it first appears on this step.
  writeOut(document.querySelector("main"));
  // The long forms and the move add text, so the diagram is sized again for what is now on screen.
  diagram.fit();
}

// ---- the decision bar: what comes next, and whose turn it is ----------------------------------------------

/** The story is over: the last step shown, the run ended, nothing left for a person to do. */
const finished = () => !!S.view && S.mode !== "live" && S.step === STEP_IDS.length - 1 && !!S.r?.end && !S.view.steps[S.step].waits;

function moveFor() {
  if (S.mode === "live") return liveMove();
  if (S.busy || !S.view) return { tone: "working", lead: "Loading", text: `${S.scenario?.title || "The scenario"}: the agent's run is being built.`, actions: [] };
  const v = S.view;
  const at = S.step;
  const st = v.steps[at];
  const next = v.steps[at + 1];
  if (st.waits) return turnMove(st);
  if (finished() || (!next && S.r.end)) return done();
  if (next && !next.ready) return { tone: "working", lead: "The agent is drafting", text: "The drafts follow your decision in a moment.", actions: [] };
  if (!next) return done();
  return { tone: "move", lead: "Your turn", text: next.next, actions: [{ id: "next", label: `Next: ${next.label}`, icon: "chevron-right", onClick: () => go(at + 1) }] };
}

/** Where the page waits for a person: the decision, or the drafts. */
function turnMove(st) {
  const a = st.turn?.action;
  if (!a) return { tone: "decide", lead: "Your turn", text: st.turn?.text || "", actions: [] };
  const onClick = a.id === "approve" ? () => decide(a.option, "approved") : approveAll;
  return { tone: "decide", lead: "Your turn", text: st.turn.text, actions: [{ id: a.id, label: a.label, icon: "check", onClick }] };
}

function done() {
  const elapsed = S.r?.decision ? clockText() : null;
  return {
    tone: "done", lead: "Done",
    text: `${elapsed ? `From the lead to your decision in ${elapsed}. ` : ""}Nothing was published. Start this scenario again, or choose another.`,
    actions: [
      { id: "cases", label: "Another scenario", icon: "chevron-down", onClick: () => shell.openCases() },
      { id: "again", label: "Start again", icon: "refresh", kind: "secondary", onClick: () => openCase(S.scenario) }
    ]
  };
}
const clockText = () => document.querySelector('[data-vc-kpi="Detection to decision"] .kpi-value')?.textContent;

// ---- decisions ------------------------------------------------------------------------------------------

function decide(optionId, decision) {
  const r = S.r;
  if (!r?.options || r.decision || r.end) return;
  if (S.mode === "live" && !agent.isActive()) return;
  const opt = r.options.options.find((o) => o.id === optionId);
  bus.emit("option_decision", { options_seq: r.options.options_seq, option_id: optionId, option_label: opt ? opt.title : "Do nothing", decision, by: "user" });
  if (decision === "approved") clock.stop();
  shell.announce(decision === "rejected" ? `You rejected option ${opt?.letter}.` : optionId === "baseline" ? "You accepted the risk." : `You approved option ${opt?.letter}. The agent drafts what it needs.`);
}

function decideDraft(id, decision) {
  const d = S.r?.drafts.find((x) => x.action_id === id);
  if (!d || d.status !== "pending") return;
  bus.emit("action_decision", { action_id: id, decision, by: "user" });
}

function approveAll() {
  for (const d of S.r?.drafts || []) if (d.status === "pending") decideDraft(d.action_id, "approved");
  shell.announce("You approved every draft. Nothing was published.");
}

// ---- a live run on the visitor's key ----------------------------------------------------------------------

/** settings: { model, capEur } from the live-run dialog. */
const BUDGET_LIMIT = AGENT.budgetEur;
function startLive({ model: modelId, capEur } = {}) {
  if (agent.isActive()) return;
  stopRun();
  const scenario = S.scenario;
  S.model = modelOf(modelId);
  // The dialog's cap is this run's limit, set afresh for every run so an earlier cap never lingers; it never
  // goes above the safety limit in config.js.
  AGENT.budgetEur = Number.isFinite(capEur) && capEur > 0 ? Math.min(capEur, BUDGET_LIMIT) : BUDGET_LIMIT;
  S.mode = "live";
  S.events = [];
  S.r = null;
  S.view = null;
  S.follow = true;
  S.step = 0;
  S.started = true;
  S.runId = newRunId();
  S.stopListening = bus.onAny((ev) => { if (ev.run_id === S.runId) { S.events.push(ev); schedule(); } });
  bus.beginRun({ run_id: S.runId, mode: "live" });
  bus.emit("run_start", { run_id: S.runId, mode: "live", entry: "scenario", scenario_id: scenario.id, title: scenario.title, seed: scenario.seed, model: S.model.id, model_label: S.model.label });
  shell.setMode("live");
  clock.reset();
  clock.start();
  shell.go(STEP_IDS[0], "code");
  shell.announce("The live run started. You are interacting with an AI system.");
  agent.run({ entry: "scenario", scenario, modelId: S.model.id });
}

/** What Claude is doing now, for the translator's card: the call in flight, else the step. */
function liveDoing(r) {
  const busy = [...r.calls].reverse().find((c) => !c.done);
  const DOING = { sim_sync: "Calculating who would act on it", phys_observe: "Reading the sensors", kfp_get_published: "Reading what passengers are told", ops_get_passengers: "Counting today's passengers", ops_get_timetable: "Reading the operational timetable", ops_list_changes: "Reading the operations log", ops_find_alternatives: "Looking for other connections", ops_get_overview: "Reading every train in the window" };
  return (busy && DOING[busy.name]) || capital(STEPS[r.reached].doing);
}

function liveMove() {
  const r = S.r;
  const v = S.view;
  const back = { id: "back", label: "Back to the simulation", icon: "refresh", kind: "secondary", onClick: () => openCase(S.scenario) };
  const stop = { id: "stop", label: "Stop the live run", icon: "stop", kind: "secondary", onClick: () => agent.abort("You stopped the live run.") };
  if (!r || !v) return { tone: "working", lead: "Claude is starting", text: "It reads the lead first.", actions: [stop] };
  if (r.end) {
    const ok = r.end.status === "done" || r.end.status === "no_findings";
    return { tone: "done", lead: ok ? "Done" : "The live run stopped", text: ok ? "Nothing was published." : `${r.end.reason || "It ended early."} Run it live starts it again.`, actions: [back] };
  }
  const waiting = v.steps.findIndex((s) => s.waits);
  if (waiting >= 0 && waiting === S.step) return turnMove(v.steps[waiting]);
  if (waiting >= 0) return { tone: "decide", lead: "Your turn", text: `Claude waits for your ${waiting === 3 ? "decision" : "approval"} in step ${waiting + 1}.`, actions: [{ id: "go", label: `Go to step ${waiting + 1}`, icon: "chevron-right", onClick: () => go(waiting) }] };
  const now = STEPS[r.reached];
  return { tone: "working", lead: "Claude is working", text: `Step ${r.reached + 1}, ${now.label}: ${now.doing}.`, actions: now.index === S.step ? [stop] : [{ id: "go", label: `Go to step ${r.reached + 1}`, icon: "chevron-right", onClick: () => go(r.reached) }, stop] };
}

// ---- the guide's figures ----------------------------------------------------------------------------------

/** Writes the default scenario's figures into the guide, which tells its story. */
function fillGuide(est) {
  const r = digest(est.events);
  const figs = guideFigures(r, { model, scenario: defaultScenario(), estimate: est.cost.eur });
  const minutes = [...guide.querySelectorAll(".vc-guide__path .vc-guide__time")].map((t) => parseFloat(t.textContent));
  figs["decision-min"] = `${minutes.slice(0, 4).reduce((a, b) => a + b, 0)} min`;
  figs.model = DEFAULT.label;
  figs["max-calls"] = String(AGENT.maxSteps);
  for (const el of document.querySelectorAll("#guide [data-fig], .vc-live [data-fig='max-calls']")) {
    if (figs[el.dataset.fig] !== undefined && figs[el.dataset.fig] !== "") el.textContent = figs[el.dataset.fig];
  }
}

// ---- go ---------------------------------------------------------------------------------------------

start().catch((err) => {
  console.error("[Timetable Translator] start-up failed:", err);
  $("boot").dataset.state = "failed";
  $("boot-status").textContent = "The Timetable Translator could not start.";
  $("boot-detail").textContent = String(err?.message || err);
  $("boot-detail").hidden = false;
});
