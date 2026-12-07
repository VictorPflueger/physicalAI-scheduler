// The presenter's shell on Vici 2.0's screen: the run's steps in the band (by click, the arrow keys, a
// clicker's PageDown and PageUp, 1 to 5, Home and ?step=), the key figures top right, the mode tag, the
// decision bar that asks for every interaction in words with its one primary action, the scenario menu,
// the decision clock and Vici's live-run dialog with the key in memory. Nothing here moves the page on by
// itself: every step forward is a person's click, key or clicker. It knows nothing about railways: the
// case comes in through the options.
//
// The page's markup holds the fixed words; this module wires it. It expects #steps (li[data-step] with a
// .vc-step__button), tiles marked data-vc-kpi, #turn with #turn-title, #turn-text and #turn-actions,
// #announce, #mode-tag, #scenario-button and #scenario-menu, #start and the #live-dialog.

import { getKey, setKey, forgetKey, looksLikeKey, checkKey, maskKey } from "./claude.js";
import { eurCents } from "./format.js";

/** m:ss (or h:mm:ss) for the decision clock. */
function clock(ms) {
  const total = Math.max(0, Math.floor((ms || 0) / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

const $ = (id) => document.getElementById(id);

/**
 * options: { steps: [{ id, label }], onStep(id, how), onStart(mode, settings), onCase(slug),
 *            onForward(), onBack(), estimate(modelId) }. Without onForward the right arrow shows the
 *            next step, without onBack the left arrow the one before. estimate returns the euros a live
 *            run of the current scenario would cost on that model, or null.
 */
export function createShell(o) {
  const ids = o.steps.map((s) => s.id);
  const items = new Map([...document.querySelectorAll("#steps [data-step]")].map((li) => [li.dataset.step, li]));
  let current = ids[0];
  let reached = ids[ids.length - 1];

  // ---- steps -------------------------------------------------------------------------------------
  for (const [id, li] of items) li.querySelector("button").addEventListener("click", () => go(id, "click"));

  /** Shows a step: stepper state, the address, and the caller's view. */
  function go(id, how = "code") {
    if (!ids.includes(id) || ids.indexOf(id) > ids.indexOf(reached)) return false;
    current = id;
    const at = ids.indexOf(id);
    for (const [sid, li] of items) {
      const k = ids.indexOf(sid);
      li.classList.toggle("vc-step--done", k < at);
      li.classList.toggle("vc-step--current", k === at);
      if (k === at) li.setAttribute("aria-current", "step"); else li.removeAttribute("aria-current");
      li.querySelector("button").disabled = k > ids.indexOf(reached);
    }
    setParam("step", id === ids[0] ? null : id);
    o.onStep(id, how);
    return true;
  }

  /** In a live run the agent decides how far the steps go; a replay opens them all. */
  function setReached(id) {
    reached = id;
    for (const [sid, li] of items) li.querySelector("button").disabled = ids.indexOf(sid) > ids.indexOf(reached);
  }

  const step = (delta) => go(ids[Math.max(0, Math.min(ids.length - 1, ids.indexOf(current) + delta))], "key");

  document.addEventListener("keydown", (e) => {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest?.("input, textarea, select, [contenteditable], dialog[open], .vc-menu")) return;
    if (document.querySelector("dialog[open]")) return;
    const n = Number(e.key);
    if (e.key === "ArrowRight" || e.key === "PageDown") (o.onForward ? o.onForward() : step(1));
    else if (e.key === "ArrowLeft" || e.key === "PageUp") (o.onBack ? o.onBack() : step(-1));
    else if (e.key === "Home") go(ids[0], "key");
    else if (Number.isInteger(n) && n >= 1 && n <= ids.length) go(ids[n - 1], "key");
    else return;
    e.preventDefault();
  });

  /** A step that waits for a person: its marker carries the highlighter. */
  function setWaits(id) {
    for (const [sid, li] of items) li.dataset.waits = String(sid === id);
  }

  // ---- the decision bar ---------------------------------------------------------------------------
  let shownTurn = "";
  // The one primary action draws the eye once (vc-attention): at once where the page waits for a decision,
  // after six seconds without a click or a key where Next is all that is left. It never presses anything.
  let quiet = 0;
  const QUIET_MS = 6000;
  const mark = () => {
    const tone = $("turn").dataset.tone;
    const first = $("turn-actions").querySelector("button:not(.vc-button--secondary)");
    if (first && (tone === "decide" || tone === "move")) first.classList.add("vc-attention");
  };
  const rest = () => {
    clearTimeout(quiet);
    if ($("turn").dataset.tone === "move" && !$("turn-actions").querySelector(".vc-attention")) quiet = setTimeout(mark, QUIET_MS);
  };
  for (const type of ["keydown", "pointerdown"]) document.addEventListener(type, rest, true);
  /**
   * Fills the decision bar: what happens or what to do next, in words, and the actions for it.
   * tone: "move" or "decide" (the person's turn), "working" (the agent's) or "done". lead: the bar's
   * title ("Your turn", "Claude is working", "Done"). actions: [{ id, label, icon, kind: "primary" |
   * "secondary" | "ghost" | "danger", onClick }]; the first primary one is the bar's one filled action.
   */
  function setMove({ tone = "move", lead = "Your turn", text = "", actions = [] } = {}) {
    const key = JSON.stringify([tone, lead, text, actions.map((a) => [a.id, a.label, a.kind])]);
    if (key === shownTurn) return;
    shownTurn = key;
    const box = $("turn");
    const hadFocus = box.contains(document.activeElement) && !$("start").contains(document.activeElement);
    box.dataset.tone = tone;
    $("turn-title").textContent = lead.replace(/\.$/, "");
    $("turn-text").textContent = text;
    $("turn-actions").replaceChildren(...actions.map((a) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = `vc-button${a.kind && a.kind !== "primary" ? ` vc-button--${a.kind}` : ""}`;
      if (a.id) b.id = a.id;
      if (a.icon) {
        const i = document.createElement("span");
        i.className = `vc-icon vc-icon--${a.icon}`;
        i.setAttribute("aria-hidden", "true");
        b.append(i);
      }
      b.append(a.label);
      b.addEventListener("click", a.onClick);
      return b;
    }));
    if (hadFocus) $("turn-actions").querySelector("button")?.focus({ preventScroll: true });
    clearTimeout(quiet);
    if (tone === "decide") mark();
    else rest();
  }

  // ---- the case menu ------------------------------------------------------------------------------
  const menuButton = $("scenario-button");
  const menu = $("scenario-menu");
  const closeMenu = () => { menu.hidden = true; menuButton.setAttribute("aria-expanded", "false"); };
  const openMenu = () => {
    menu.hidden = false;
    menuButton.setAttribute("aria-expanded", "true");
    (menu.querySelector('[aria-checked="true"]') || menu.querySelector("button"))?.focus();
  };
  menuButton.addEventListener("click", () => (menu.hidden ? openMenu() : closeMenu()));
  menu.addEventListener("keydown", (e) => {
    const all = [...menu.querySelectorAll("button")];
    const i = all.indexOf(document.activeElement);
    if (e.key === "ArrowDown") all[(i + 1) % all.length].focus();
    else if (e.key === "ArrowUp") all[(i - 1 + all.length) % all.length].focus();
    else if (e.key === "Escape") { closeMenu(); menuButton.focus(); } else return;
    e.preventDefault();
  });
  document.addEventListener("pointerdown", (e) => { if (!menu.hidden && !e.target.closest(".scenario")) closeMenu(); });

  /** Fills the case menu: [{ slug, title, hint }], the current one checked. */
  function setCases(list, slug) {
    menu.replaceChildren(...list.map((c) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "vc-menu__item";
      b.setAttribute("role", "menuitemradio");
      b.setAttribute("aria-checked", String(c.slug === slug));
      const t = document.createElement("span");
      t.textContent = c.title;
      const h = document.createElement("span");
      h.className = "menu-hint";
      h.textContent = c.hint;
      b.append(t, h);
      b.addEventListener("click", () => { closeMenu(); menuButton.focus(); o.onCase(c.slug); });
      return b;
    }));
    $("scenario-name").textContent = list.find((c) => c.slug === slug)?.short || "";
  }

  // ---- key figures ------------------------------------------------------------------------------
  /**
   * Sets the tile marked data-vc-kpi="name": its value, note and tone. A decision that moves a figure
   * passes the old value in was: it stays in view struck through (Vici's vc-stat__was), and the new value
   * takes the highlighter through Vici.figure, once, when the figure moves. part: the part of the data a
   * figure rests on, in its value ("8 on 1 of 4 channels").
   */
  function setKpi(name, { label, value, was, part, note, tone } = {}) {
    const tile = document.querySelector(`[data-vc-kpi="${name}"]`);
    if (!tile) return;
    if (label !== undefined) tile.querySelector(".vc-stat__label").textContent = label;
    if (value !== undefined) {
      const el = tile.querySelector(".kpi-value");
      const state = JSON.stringify([value, was || "", part || ""]);
      if (el.dataset.state !== state) {
        const moved = !!was && el.dataset.was !== was;
        const kids = [];
        if (was) {
          const old = document.createElement("s");
          old.className = "vc-stat__was";
          old.textContent = was;
          // Read aloud as "312 now 7"; on screen the struck value stands before the new one.
          const now = document.createElement("span");
          now.className = "vc-visually-hidden";
          now.textContent = " now ";
          kids.push(old, now);
        }
        kids.push(value);
        if (part) {
          const p = document.createElement("span");
          p.className = "vc-stat__unit kpi-part";
          p.textContent = part;
          // A real space, so the figure reads "8 on 1 of 4 channels" aloud and when copied.
          kids.push(" ", p);
        }
        el.replaceChildren(...kids);
        el.dataset.state = state;
        if (was) el.dataset.was = was; else delete el.dataset.was;
        if (!was) tile.removeAttribute("data-vc-changed");
        // The decision moved it: the highlighter draws across the new value (Vici.figure keeps the struck
        // old value and the unit).
        if (moved && window.Vici?.figure) {
          // Vici.figure keeps only the struck value and the units, so the spoken "now" and the space before
          // the part go back in after it.
          window.Vici.figure(tile, value);
          const struck = el.querySelector(".vc-stat__was");
          if (struck && !struck.nextSibling?.classList?.contains("vc-visually-hidden")) {
            const now = document.createElement("span");
            now.className = "vc-visually-hidden";
            now.textContent = " now ";
            struck.after(now);
          }
          const partEl = el.querySelector(".kpi-part");
          if (partEl && partEl.previousSibling?.nodeType !== 3) partEl.before(" ");
        }
      }
    }
    if (note !== undefined) tile.querySelector(".kpi-note").textContent = note;
    if (tone !== undefined) { if (tone) tile.dataset.tone = tone; else delete tile.dataset.tone; }
  }

  /** The decision clock: runs from start() to stop(); onTick gets the elapsed time as m:ss. */
  function createClock(onTick) {
    let t0 = null, t1 = null, timer = null;
    const tick = () => onTick(clock((t1 ?? performance.now()) - (t0 ?? performance.now())), t0 !== null && t1 === null);
    return {
      start() { if (t0 !== null) return; t0 = performance.now(); t1 = null; timer = setInterval(tick, 500); tick(); },
      stop() { if (t0 === null || t1 !== null) return; t1 = performance.now(); clearInterval(timer); tick(); },
      reset() { clearInterval(timer); t0 = t1 = null; tick(); },
      running: () => t0 !== null && t1 === null,
      elapsedMs: () => (t0 === null ? 0 : (t1 ?? performance.now()) - t0)
    };
  }

  // ---- mode, notices -------------------------------------------------------------------------------
  const replayTip = $("tip-mode")?.textContent || "";
  function setMode(mode) {
    $("mode-tag").dataset.mode = mode;
    $("mode-text").textContent = mode === "live" ? "LIVE" : "SIMULATION";
    document.documentElement.dataset.mode = mode;
    const tip = $("tip-mode");
    if (tip) tip.textContent = mode === "live" ? "Claude runs live on your key and calls the same tools; the engine still computes every figure. You are interacting with an AI system." : replayTip;
  }
  function announce(text) {
    const a = $("announce");
    a.textContent = "";
    setTimeout(() => { a.textContent = text; }, 30);
  }

  // ---- Run it live: Vici's live-run dialog, the key in memory ---------------------------------------
  const dialog = $("live-dialog");
  const keyInput = $("key-input");
  const keyError = $("key-error");
  const keyShow = $("key-show");
  const ack = $("live-ack");
  const cap = $("live-cap");
  const startButton = $("start-live");
  const model = () => dialog.querySelector('input[name="live-model"]:checked')?.value;
  const fail = (text) => { keyError.textContent = text; keyError.hidden = false; keyInput.setAttribute("aria-invalid", "true"); keyInput.focus(); };
  const SHAPE = "That doesn't look like an Anthropic API key, which starts with sk-ant-.";
  let checking = false;
  const ready = () => {
    const typed = keyInput.value.trim();
    startButton.disabled = checking || !ack.checked || !(typed ? looksLikeKey(typed) : getKey());
    // A key of the wrong shape is refused as it is typed, before any request.
    const wrong = typed.length >= 6 && !looksLikeKey(typed);
    if (wrong) { keyError.textContent = SHAPE; keyError.hidden = false; }
    else if (keyError.textContent === SHAPE) keyError.hidden = true;
    if (keyError.hidden) keyInput.removeAttribute("aria-invalid"); else keyInput.setAttribute("aria-invalid", "true");
  };
  const showKeyState = () => {
    const key = getKey();
    $("key-current").hidden = !key;
    $("key-masked").textContent = key ? maskKey(key) : "";
    ready();
  };
  const showEstimate = () => {
    const eur = o.estimate?.(model());
    $("live-cap-out").textContent = eurCents(Number(cap.value));
    const est = dialog.querySelector('.vc-live__estimate [data-fig="estimate"]');
    if (est) est.textContent = eur === null || eur === undefined ? "…" : eurCents(eur);
  };
  $("start").addEventListener("click", () => {
    keyError.hidden = true; keyInput.removeAttribute("aria-invalid");
    keyInput.value = "";
    keyInput.type = "password";
    keyShow.setAttribute("aria-pressed", "false");
    keyShow.setAttribute("aria-label", "Show key");
    ack.checked = false;
    showKeyState();
    showEstimate();
    dialog.showModal();
    keyInput.focus();
  });
  keyShow.addEventListener("click", () => {
    const show = keyInput.type === "password";
    keyInput.type = show ? "text" : "password";
    keyShow.setAttribute("aria-pressed", String(show));
    keyShow.setAttribute("aria-label", show ? "Hide key" : "Show key");
  });
  $("key-forget").addEventListener("click", () => { forgetKey(); showKeyState(); keyInput.focus(); });
  for (const el of [keyInput, ack]) el.addEventListener("input", ready);
  // Enter in the key field starts the run, as a form would, once the button allows it.
  keyInput.addEventListener("keydown", (e) => { if (e.key === "Enter" && !startButton.disabled) { e.preventDefault(); startButton.click(); } });
  ack.addEventListener("change", ready);
  cap.addEventListener("input", showEstimate);
  dialog.addEventListener("change", (e) => { if (e.target.name === "live-model") showEstimate(); });
  // Vici's live dialog refuses to work inside another page's frame.
  const framed = (() => { try { return window.top !== window.self; } catch { return true; } })();
  startButton.addEventListener("click", async () => {
    if (framed) return fail("Open the Timetable Translator in its own tab to run it live.");
    const typed = keyInput.value.trim();
    const key = typed || getKey();
    if (!key) return fail("Paste your Anthropic key first. It starts with sk-ant-.");
    if (!looksLikeKey(key)) return fail(SHAPE);
    checking = true;
    startButton.disabled = true;
    const checked = await checkKey(key).finally(() => { checking = false; });
    ready();
    if (!checked.ok) return fail(checked.error);
    setKey(key);
    keyInput.value = "";
    dialog.close();
    o.onStart("live", { model: model(), capEur: Number(cap.value) });
  });

  return { go, setReached, current: () => current, setCases, setKpi, createClock, setMode, setMove, announce, openCases: openMenu, closeCases: closeMenu, setWaits, menuOpen: () => !menu.hidden };
}

/** Reads or writes one address parameter without reloading the page. */
export function getParam(name) {
  return new URL(location.href).searchParams.get(name);
}
export function setParam(name, value) {
  const u = new URL(location.href);
  if (value === null || value === undefined) u.searchParams.delete(name); else u.searchParams.set(name, value);
  history.replaceState(null, "", u);
}
