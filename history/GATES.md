# Gates: Timetable Translator 3.0.0, rebuilt as a Vici 2.0 exhibit

OWNS: index.html, favicon.svg, css/**, js/**, tests/**, history/**, README.md, DESIGN.md, DEMO_SCRIPT.md, vici/**, .github/**

Scope: The Timetable Translator (VictorPflueger/physicalAI-scheduler) runs on Vici 2.0 from ViciDesign bc5a0e6, laid out as an exhibit, with no auto-advance, the same case and figures, its tests on 2.0 and green, its docs at 3.0.0, merged and live.

Run from the repository root with ViciDesign checked out at bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235 in ../ViciDesign, Node 22 and Playwright on NODE_PATH.

- [ ] G1: vici/ holds ViciDesign bc5a0e6's dist/ and assets/ byte for byte, release 2.0.0, and nothing of 1.x
  CHECK: node history/gates/vici-copy.mjs
  EXPECT: VICI COPY OK
  EVIDENCE: pending

- [ ] G2: Vici's check-page.mjs passes index.html, every HTML file of the site (legacy names, guide, byline, writing, AI notice, exhibits, counts, unknowns, short forms, panels, no auto-advance, storage, policy, live dialog, report)
  CHECK: node history/gates/check-pages.mjs
  EXPECT: ALL PAGES OK
  EVIDENCE: pending

- [ ] G3: at 1280 x 720 in light and dark, every step of every scenario shows the band (SIMULATION, stepper with aria-current="step"), the claim h1 with its figure in a mark, two to four key figures top right, numbered exhibits each with one point at most and a source line, the decision bar and the byline in view
  CHECK: node history/gates/exhibit.mjs
  EXPECT: EXHIBIT LAYOUT OK
  EVIDENCE: pending

- [ ] G4: the guide opens on start, explains every key figure and ends in a timed presenter's script; Vici's browser test ends on GUIDE BEHAVIOUR OK
  CHECK: node tests/run-all.mjs guide
  EXPECT: GUIDE BEHAVIOUR OK
  EVIDENCE: pending

- [ ] G5: no auto-advance: on each of the five steps, 30 s without input leave the step, the stepper and the bar unchanged, and no countdown, Play or Pause shows
  CHECK: node history/gates/idle.mjs
  EXPECT: IDLE GATE OK
  EVIDENCE: pending

- [ ] G6: the page icon (favicon, band, loading screen) is the card's clock, drawn in Vici 2.0's square clock, and the website's card still names clock
  CHECK: node tests/run-all.mjs page-icon
  EXPECT: ALL SUITES PASSED
  EVIDENCE: pending

- [ ] G7: the case is unchanged: 1.4.0's engine, tools, agent, sensors, data and scripts byte for byte where Vici allows, and 1.4.0's figures on all 49 decision paths
  CHECK: node tests/run-all.mjs fingerprint world engine unit figures
  EXPECT: ALL SUITES PASSED
  EVIDENCE: pending

- [ ] G8: the whole suite on Vici 2.0 passes with no suite skipped
  CHECK: node tests/run-all.mjs --require-vici
  EXPECT: ALL SUITES PASSED
  EVIDENCE: pending

- [ ] G9: nothing is kept: after a full simulation and a live run against the stand-in, the browser holds only vc-theme and Vici's vc-guide note, the key lives in memory only, and a planted sessionStorage key is caught
  CHECK: node history/gates/storage.mjs
  EXPECT: STORAGE OK
  EVIDENCE: pending

- [ ] G10: every short form and unfamiliar name is written out on each step of each scenario where it first appears, and the glossary lists it; no record id shows on any step
  CHECK: node history/gates/words.mjs
  EXPECT: WORDS OK
  EVIDENCE: pending

- [ ] G11: README, DESIGN.md and DEMO_SCRIPT.md describe 3.0.0 as the page now works (no Play, no countdown, Run it live), and js/config.js says 3.0.0
  CHECK: node history/gates/docs.mjs
  EXPECT: DOCS OK
  EVIDENCE: pending

- [ ] G12: keyboard and reflow: every step and decision works by keyboard alone with visible focus, the page reflows at 320 px without sideways scrolling, and reduced motion draws no animation
  CHECK: node history/gates/a11y.mjs
  EXPECT: A11Y OK
  EVIDENCE: pending

- [ ] G13: screenshots of the first screen and the decision at 1920 x 1080, 1280 x 720 and 375 px, light and dark, are in history/screenshots/3.0.0 and attached to the pull request
  CHECK: node history/gates/screens.mjs --verify
  EXPECT: SCREENSHOTS OK
  EVIDENCE: pending

- [ ] G14: the review skills from the project instructions ran (impeccable audit and critique, unslop, accessibility review, ux-heuristics, refactoring-ui, design-audit, steve-jobs review, verification-before-completion, code-review) and their findings are fixed or answered in history/REVIEW-3.0.0.md
  EVIDENCE: pending

- [ ] G15: the partner review in history/REVIEW-3.0.0.md has verdict ready with nothing on its fix list
  CHECK: node history/gates/partner.mjs
  EXPECT: PARTNER READY
  EVIDENCE: pending

- [ ] G16: every CI check on the pull request's head commit is green
  CHECK: node history/gates/ci.mjs
  EXPECT: CI GREEN
  EVIDENCE: pending

- [ ] G17: merged to main, GitHub Pages built the merged commit and the live-site workflow passed on it
  CHECK: node history/gates/live.mjs
  EXPECT: LIVE OK
  EVIDENCE: pending
