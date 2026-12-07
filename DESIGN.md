---
name: Timetable Translator
version: 3.0.0
system: Vici 2.0 (VictorPflueger/ViciDesign at bc5a0e6, copied whole into vici/)
---

# Timetable Translator: the design

The page is one exhibit on Vici 2.0's screen (`vc-screen`), read from top to bottom in the order a partner
explains it: what this is, what it found, the evidence, what the agent does, what you decide. It is drawn
from what ships, not from intentions; `css/app.css` and `index.html` are the source.

## The screen

| Part | Vici | What it holds here |
|---|---|---|
| Band | `vc-header` | The clock icon and the name, SIMULATION or LIVE in a tag with its tooltip, the five steps in a `vc-stepper` (the current one `aria-current="step"`), the scenario menu, How it works and the theme toggle, in one row |
| Claim | `vc-claim` with a `mark` | The step's point in one sentence, its figure highlighted: "Option A leaves 7 of 312 misinformed." Under it one sentence says what the prototype does and that the trains are fictional |
| Key figures | `vc-figures`, `vc-stat` | Four, top right: Misinformed passengers, First passenger acts in, Detection to decision, and what a live run would cost. A decision strikes the old value through and highlights the new one (`Vici.figure`) |
| Exhibit n.1 | `vc-exhibit`, panel "The railway, as the agent reads it" | The three-column diagram: the source and the sensors, the AI translator and your decision, what passengers are told on each channel; the impact line under it; a source line |
| Exhibit n.2 | `vc-exhibit`, panel "What the agent does, and what you decide" | The step's story: the lead, the readings, the count, the three options next to doing nothing, the drafts and the decision log; the agent's words in a `vc-callout--ai`; a source line |
| Decision bar | `vc-turn`, `role="region"` "Your turn" | What comes next in words and the one primary action: "Next: Check", "Approve option A", "Approve both drafts" |
| Foot | `vc-screen__foot` | The byline, then "Fictional trains on real lines; nothing is published.", Run it live and the AI tag beside it |

Exhibits are numbered by step and panel (Exhibit 4.1, Exhibit 4.2). Until the decision, Exhibit n.1's
title names the gap between the source and the channels; from Propose on, what passengers are told. At
Propose and Prepare the story takes the wider column (5 to 7) so every option, doing nothing included,
shows in full above the bar at 1280 × 720.

## Nothing moves on by itself

There is no Play, no countdown and no filling bar. Each step stays until a person presses the bar's
button, a step in the band, an arrow key, PageUp or PageDown, 1 to 5 or a clicker. The bar's primary
button draws the eye once with `vc-attention`: at once where the page waits for a decision, after six
seconds without a click or a key where Next is all that is left. `tests/showcase.mjs still` leaves each
step alone for 30 seconds and checks that nothing changed.

## Colour

Ink and grey draw everything, with hairlines and square corners; nothing is round. The highlighter marks
the one point of a step: the value that contradicts the source until the decision, the figure that moved
after it. Info with the sparkle marks the AI: the translator, the agent's words, its recommendation, its
drafts. Danger, warning and success mark a channel that contradicts the source, one whose passengers are
told but whose data is still behind, and one re-published from the source, each with its own word and
icon, so colour never carries meaning alone. Every colour is a Vici semantic token and switches with the
theme; `tests/contrast.mjs` holds every visible text at WCAG AA in both.

## Type

Vici's display face for the claim, the key figures and the values in the diagram; its text face for
everything else; its mono face for sensor times and the key field. Sizes come from Vici's scale only
(`--vc-font-size-xs` to `7xl`), and the root size grows a little on a 1920 projector.

## The diagram's sizes

`js/diagram.js` steps the diagram down while the exhibit outgrows the screen's body, so the impact line
stays in view on a laptop without the page scrolling: tall, mid, short, and tight. Tight, at a decision
on a 1280 × 720 screen, keeps each card's name, value and status and drops what earlier steps showed:
icons, the change note, the sensors' readings (their tag still says they confirm the source), the time of
the snapshot and, after an approval, the struck old value, which the claim states. A status there is its
icon, with its words kept for a screen reader. On a phone the body flows as a page and the diagram stays
tall.

## The page icon

Vici 2.0's clock icon, the icon of Timetable Translator's card on Victor's website. The band shows it at
its size, the loading screen at `vc-icon--xl`, and `favicon.svg` draws the same path in cream on Vici's
square merlot tile, its stroke heavier so it reads at 16 px.

## Live runs

Run it live opens Vici's live-run dialog (`vc-live`): the key, which stays in one variable in memory and
never in storage, the model, a cost cap up to €3, the estimate and an acknowledgement; the start button
waits for the key and the acknowledgement, and the AI tag stands beside it. During a live run the band
says LIVE, Run it live steps aside, and the bar offers Stop the live run and Back to the simulation. Only
`vc-theme` and `vc-guide` are kept in the browser.
