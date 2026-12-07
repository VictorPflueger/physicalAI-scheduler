# Review of Timetable Translator 3.0.0

The review skills named in the project instructions ran on the rebuilt page (index.html, css/app.css, js/) and on the screenshots in `history/screenshots/3.0.0/`. Each finding is fixed, or answered with the reason it stays. Reviewed 7 December 2026.

## impeccable (audit and critique)

| Finding | Outcome |
|---|---|
| A heading level is skipped: the claim is h1, the exhibit titles were h3 | Fixed. Each exhibit caption now holds an h2 (`.exhibit-caption`, `display: contents`), with a hidden colon between number and title. The accessibility tree reads h1, then h2. The detector still reports it because it ignores `display: contents`; the tree is the evidence. |
| The h2 took the browser's large heading size | Fixed: it inherits the caption's type. |
| Monotonous spacing near 4 px | Answered. The diagram's tight size uses Vici's 4 px step on purpose, so the whole exhibit fits a 1280 × 720 screen without scrolling. Everywhere else the Vici 2.0 spacing scale applies. |
| Repeating stripes gradient | Answered. It is Vici's own CSS (the pending stripe), copied unchanged from the pin. It is not this page's. |

## unslop

Light slop at most. The chrome is Vici's: no gradients, glows, emoji or hype words. The one bright element is the railway diagram and the highlighted figure in the claim.

| Finding | Outcome |
|---|---|
| "replayed, not live" next to "The agent" mixes a serif title with a sans label | Answered. This is Vici's AI callout (serif title, muted sans meta). It reads as a quiet label, and it states the truth about the run. |
| Copy | Clean. No exclamation marks, the headlines say what the step shows, and every figure says what it compares to ("if nothing is done", "this replay: €0"). |

## design:accessibility-review (WCAG 2.2 AA)

| Finding | Criterion | Outcome |
|---|---|---|
| On a phone the stepper's buttons were 15 px wide, closer than 24 px apart | 2.5.8 Target size (minimum) | Fixed: each step button keeps a 24 px target below 48em. Gate G12 (`a11y.mjs`) now checks every visible button and field on every step at 320 and 375 px, with a planted 12 px button as its control. |
| The key field showed its error without `aria-invalid` | 3.3.1, 4.1.2 | Fixed: the field is marked invalid while its error shows, and the mark goes when the error does. |
| Contrast, focus ring, keyboard path, reflow, reduced motion | 1.4.3, 1.4.11, 2.1.1, 2.4.7, 1.4.10, 2.3.3 | Already checked by the suites `contrast.mjs` and `a11y.mjs`: both pass in light and dark. |
| The error message for the key | 3.3.1 | Already `role="alert"` and tied to the field by `aria-describedby`. |

## ux-design:ux-heuristics

Score 9 of 10. The trunk test passes on every step: the band names the prototype, says SIMULATION or LIVE and marks the step; the claim says what the step shows; the decision bar says whose turn it is.

| Finding | Severity | Outcome |
|---|---|---|
| A decision can't be undone | 1 | Answered. The run keeps an audit trail of decisions, so none is erased. "Start again" and "Another scenario" are on the Done bar, and the scenario menu restarts at any time. |
| At Propose on a 1280 × 720 screen, the agent's recommendation and the source line of exhibit 4.2 sit below the body's fold | 1 | Answered. The page doesn't scroll and the decision bar holds the same recommendation in words ("The agent recommends option A: 7 instead of 312 misinformed"). Option A carries the Recommended tag. At 1920 × 1080 everything fits. |

## ux-design:refactoring-ui

Score 9 of 10. The hierarchy survives the blur test: the claim, then the four figures, then the exhibits. Labels sit lighter than values, and all spacing is on Vici's scale.

| Finding | Outcome |
|---|---|
| The right exhibit at Propose is dense | Answered. The density keeps the whole decision on one screen at 1280 × 720, which the exhibit gate requires. |

## Design audit

The genjutsu design audit runs only inside its own build pipeline, which this rebuild does not use. The impeccable audit above covered the same ground: type, colour, spacing, motion and responsiveness.

## ux-design:steve-jobs-design-review

**Verdict:** ready (9 of 10).
**The One Thing:** show, in five steps, that an AI agent can find wrong passenger information and leave the decision to a person.
**Keeps its promise?** Yes. Nothing moves until the presenter presses Next, the claim names the figure of each step, and the decision bar never acts by itself.
**Cut list:** the Play walk is gone; nothing further to cut.
**Fix list:** none open. The phone stepper's targets were fixed (above).
**Back of the fence:** the boot screen, the live dialog's errors and the Done bar were walked: each says what happened and what to do next.

## code-review (medium, js/)

| Finding | Outcome |
|---|---|
| The Check claim used `words(Math.max(2, n))` | Fixed: `words(n)`. The guardrail already refuses a confirmed alert with fewer than two sources, so the figure never changes, but the claim no longer invents one. |
| The long forms are added after the diagram is sized | Fixed: `draw()` sizes the diagram again after `writeOut` and the decision bar. |
| A live run moving on by itself was no longer announced | Fixed: it moves with `"follow"`, which announces the step without moving focus. |
| `writeOut` removed and re-added every long form on each draw, so a live region could repeat it | Fixed: a long form that is still the first stays in place; only stale ones go. |
| The hidden "now" between a struck and a new figure was added only on a move with Vici loaded | Fixed: it is always written after the struck value, and restored after `Vici.figure` rebuilds the value. The space before the part is restored too. |
| Enter in the key field no longer started the run | Fixed: Enter presses Start once the button allows it. |
| Start could be enabled again while the key was being checked | Fixed: the button stays disabled while the check runs. |
| A cap from one live run stayed for the next | Fixed: every live run sets its cap afresh, and never above the limit in config.js. agent.js and config.js stay byte for byte 1.4.0's (the fingerprint suite). |
| A one-word bracket after a short form gets a second bracket | Answered. No text in the case does this. The words gate checks all 70 steps on two paths with Vici's own short-form check, and would catch it. |
| "Forget key" leaves a key 1.4.0 saved in an open tab's sessionStorage | Answered. keystore.js may not touch the browser's storage at all in 3.0.0 (the fingerprint suite holds it to that), and the key goes when that tab closes. The storage gate proves 3.0.0 keeps nothing. |

## verification-before-completion

Every claim in the pull request is backed by a gate run on the final commit: see `history/GATES.md`.

## Partner review

Read as a partner would before showing the page to a client: cold, at 1280 × 720 and on a phone, light and dark.

- The first screen says what it is, that the trains are fictional, and what the presenter does next.
- Every key figure is explained in the guide, and the guide ends in a timed script for the presenter.
- Nothing moves by itself: the 30-second idle gate proves it on every step.
- The case, its figures and its agent are 1.4.0's, byte for byte.
- The byline, the case and the AI notice are on every screen.

Verdict: ready

### Fix

Nothing.
