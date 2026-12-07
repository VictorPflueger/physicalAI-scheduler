# Gates: Timetable Translator 3.0.0, rebuilt as a Vici 2.0 exhibit

OWNS: index.html, favicon.svg, css/**, js/**, tests/**, history/**, README.md, DESIGN.md, DEMO_SCRIPT.md, vici/**, .github/**

Scope: The Timetable Translator (VictorPflueger/physicalAI-scheduler) runs on Vici 2.0 from ViciDesign bc5a0e6, laid out as an exhibit, with no auto-advance, the same case and figures, its tests on 2.0 and green, its docs at 3.0.0, merged and live.

Run from the repository root with ViciDesign checked out at bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235 in ../ViciDesign, Node 22 and Playwright on NODE_PATH.

- [x] G1: vici/ holds ViciDesign bc5a0e6's dist/ and assets/ byte for byte, release 2.0.0, and nothing of 1.x
  CHECK: node history/gates/vici-copy.mjs
  EXPECT: VICI COPY OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=4696c4e7417758ab1f74898986174cb8d2f0c579c239735881342ed9589bbf7c; exit=0; EXPECT=matched; output-sha256=ffd75b799598d6a36fd42e112ab29280b1d3f025a60eda034df509019532377b; output-bytes=373; shell=/bin/sh; cwd=/home/user/physicalAI-scheduler; path=627fb65ec0b3/16 entries

- [x] G2: Vici's check-page.mjs passes index.html, every HTML file of the site (legacy names, guide, byline, writing, AI notice, exhibits, counts, unknowns, short forms, panels, no auto-advance, storage, policy, live dialog, report)
  CHECK: node history/gates/check-pages.mjs
  EXPECT: ALL PAGES OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=a610d50f1f9ae966c15b5bc63dea672f441755fe3218b78f52525be9f614fe32; exit=0; EXPECT=matched; output-sha256=b35c0972518f393bf320597c201c391b08a9d73dd05257fe1d10afa798c330e6; output-bytes=171; shell=/bin/sh; cwd=/home/user/physicalAI-scheduler; path=627fb65ec0b3/16 entries

- [x] G3: at 1280 x 720 in light and dark, every step of every scenario shows the band (SIMULATION, stepper with aria-current="step"), the claim h1 with its figure in a mark, two to four key figures top right, numbered exhibits each with one point at most and a source line, the decision bar and the byline in view
  CHECK: node history/gates/exhibit.mjs
  EXPECT: EXHIBIT LAYOUT OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=073a7cded50578a807675c2c1e5f572b326b8f921e22ca3940a505e780f0b641; exit=0; EXPECT=matched; output-sha256=c17afe297e14e1500e32b5742cd395beb1a14bb8e3536ec459a57bb0204e79d2; output-bytes=319; shell=/bin/sh; cwd=/home/user/physicalAI-scheduler; path=627fb65ec0b3/16 entries

- [x] G4: the guide opens on start, explains every key figure and ends in a timed presenter's script; Vici's browser test ends on GUIDE BEHAVIOUR OK
  CHECK: node tests/run-all.mjs guide
  EXPECT: CHOSEN SUITES PASSED (guide)
  EVIDENCE: automatic-evidence=v1; definition-sha256=1e72097a3ccb6c70d252b7c320ed685c6f71c5f143810e0414ba4372f8d3a9d6; exit=0; EXPECT=matched; output-sha256=bf2e5b6166b57f8980ba8c16d7cd4d9c6f6bec2f1d094bb8758dd1741e00f316; output-bytes=1647; shell=/bin/sh; cwd=/home/user/physicalAI-scheduler; path=627fb65ec0b3/16 entries

- [x] G5: no auto-advance: on each of the five steps, 30 s without input leave the step, the stepper and the bar unchanged, and no countdown, Play or Pause shows
  CHECK: node history/gates/idle.mjs
  EXPECT: IDLE GATE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=43d72e03a13bd54f70d8cc7e4417c3e6cf6a7a89432408c15e55906e00fb9e13; exit=0; EXPECT=matched; output-sha256=9c10f6bba49febd27b02774cd2d5692f255234c32ed00ac5677b9c0810eb1363; output-bytes=1283; shell=/bin/sh; cwd=/home/user/physicalAI-scheduler; path=627fb65ec0b3/16 entries

- [x] G6: the page icon (favicon, band, loading screen) is the card's clock, drawn in Vici 2.0's square clock, and the website's card still names clock
  CHECK: node tests/run-all.mjs page-icon
  EXPECT: CHOSEN SUITES PASSED (page-icon)
  EVIDENCE: automatic-evidence=v1; definition-sha256=373cdab4697961ed63583b68f1b629b8e3a5830e7b6320867e76f6d92f27cfe4; exit=0; EXPECT=matched; output-sha256=c418b0417cc873a8d1a1ea07e50ba164971256eaa76190492583de450c58eb84; output-bytes=1265; shell=/bin/sh; cwd=/home/user/physicalAI-scheduler; path=627fb65ec0b3/16 entries

- [x] G7: the case is unchanged: 1.4.0's engine, tools, agent, sensors, data and scripts byte for byte where Vici allows, and 1.4.0's figures on all 49 decision paths
  CHECK: node tests/run-all.mjs fingerprint world engine unit figures
  EXPECT: CHOSEN SUITES PASSED (fingerprint, world, engine, unit, figures)
  EVIDENCE: automatic-evidence=v1; definition-sha256=e98cb09b8451fb6f0c68deec9c8cbcb68c29382ce341e9b27f43d0097423a64d; exit=0; EXPECT=matched; output-sha256=df3c293dddfa0cca3b7d22b3e74cdc7a07913dd564ed4fff0962f9619fa39694; output-bytes=12832; shell=/bin/sh; cwd=/home/user/physicalAI-scheduler; path=627fb65ec0b3/16 entries

- [x] G8: the whole suite on Vici 2.0 passes with no suite skipped
  CHECK: node tests/run-all.mjs --require-vici
  EXPECT: ALL SUITES PASSED (15 of 15)
  EVIDENCE: automatic-evidence=v1; definition-sha256=3bc407995f8371ccdf9a52dea106aa0e68ed72a5ece5cbb19ed25ac5ee27b53c; exit=0; EXPECT=matched; output-sha256=aea0256c9a44060ebb75bf9a6696c4ec0f6896158f95e4789484eb6ae2b061b8; output-bytes=36008; shell=/bin/sh; cwd=/home/user/physicalAI-scheduler; path=627fb65ec0b3/16 entries

- [x] G9: nothing is kept: after a full simulation and a live run against the stand-in, the browser holds only vc-theme and Vici's vc-guide note, the key lives in memory only, and a planted sessionStorage key is caught
  CHECK: node history/gates/storage.mjs
  EXPECT: STORAGE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=5879bffce7600ede2eeaf5bcfc45e1b9a0037c0d73ff4785fcd2c7efdeeb87ee; exit=0; EXPECT=matched; output-sha256=93fd1f0b89a9487c3629d90c663d4655751a41448c1aa42619cc7ae6aa5644f6; output-bytes=423; shell=/bin/sh; cwd=/home/user/physicalAI-scheduler; path=627fb65ec0b3/16 entries

- [x] G10: every short form and unfamiliar name is written out on each step of each scenario where it first appears, and the glossary lists it; no record id shows on any step
  CHECK: node history/gates/words.mjs
  EXPECT: WORDS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=d84574f0f0f255d61abc430f17b6311af99969270dd96e255205c87dc1e308d2; exit=0; EXPECT=matched; output-sha256=f22ddc038bca30e21cf3129c5a30e79aa95ef9e116ea85a8f67c32f8921d7612; output-bytes=408; shell=/bin/sh; cwd=/home/user/physicalAI-scheduler; path=627fb65ec0b3/16 entries

- [x] G11: README, DESIGN.md and DEMO_SCRIPT.md describe 3.0.0 as the page now works (no Play, no countdown, Run it live), and js/config.js says 3.0.0
  CHECK: node history/gates/docs.mjs
  EXPECT: DOCS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=f672cfad47e1bd1e4fbc6c7289fdb881f1e244b698a32b6ab02bbfbafc57a2a0; exit=0; EXPECT=matched; output-sha256=6719aaec9e42b8e62061c63421e93bf53646741d7265674394545cf8bf50c91f; output-bytes=505; shell=/bin/sh; cwd=/home/user/physicalAI-scheduler; path=627fb65ec0b3/16 entries

- [x] G12: keyboard and reflow: every step and decision works by keyboard alone with visible focus, the page reflows at 320 px without sideways scrolling, and reduced motion draws no animation
  CHECK: node history/gates/a11y.mjs
  EXPECT: A11Y OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=1577dce3d06a783c270069186e9890d3a62e2ac0510af0d48a147fdc50b529ee; exit=0; EXPECT=matched; output-sha256=48f4027ecef59d32924097d838b5df4b1d60705fdfe3217a5d9c3bd505420e9f; output-bytes=854; shell=/bin/sh; cwd=/home/user/physicalAI-scheduler; path=627fb65ec0b3/16 entries

- [x] G13: screenshots of the first screen and the decision at 1920 x 1080, 1280 x 720 and 375 px, light and dark, are in history/screenshots/3.0.0 and attached to the pull request
  CHECK: node history/gates/screens.mjs --verify
  EXPECT: SCREENSHOTS OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=0a38a6fbfd96f34a3e3600e48c52b96079b77c25d82df8cf86e68333ac3e7031; exit=0; EXPECT=matched; output-sha256=a8082af99df49acecacfa9ea950d4fdb32a3a398c9837dcc6dc10aead8ff3ac3; output-bytes=114; shell=/bin/sh; cwd=/home/user/physicalAI-scheduler; path=627fb65ec0b3/16 entries

- [x] G14: the review skills from the project instructions ran (impeccable audit and critique, unslop, accessibility review, ux-heuristics, refactoring-ui, design-audit, steve-jobs review, verification-before-completion, code-review) and their findings are fixed or answered in history/REVIEW-3.0.0.md
  EVIDENCE: history/REVIEW-3.0.0.md, 7 December 2026: impeccable, unslop, accessibility review, ux-heuristics, refactoring-ui, steve-jobs review, verification-before-completion and code-review ran; each finding fixed or answered there. The genjutsu design audit runs only inside its own build pipeline; impeccable's audit covered the same ground, as that file says.

- [x] G15: the partner review in history/REVIEW-3.0.0.md has verdict ready with nothing on its fix list
  CHECK: node history/gates/partner.mjs
  EXPECT: PARTNER READY
  EVIDENCE: automatic-evidence=v1; definition-sha256=cbb04e4189b29df60ad89abff9f778b3ceaf0e22810fca4330c80d56129d7651; exit=0; EXPECT=matched; output-sha256=f5c34ddcf2dd6eaa0552ecc3bdf9d4f23a3ecc6470dac4a6255d6399f1cbf744; output-bytes=188; shell=/bin/sh; cwd=/home/user/physicalAI-scheduler; path=627fb65ec0b3/16 entries

- [x] G16: every CI check on the pull request's head commit is green
  CHECK: node history/gates/ci.mjs
  EXPECT: CI GREEN
  EVIDENCE: automatic-evidence=v1; definition-sha256=77e41d6223b6840988df935bc3217ca04a6af8bbff4e9f6130f77614077f37f6; exit=0; EXPECT=matched; output-sha256=100e17e7c97156a39164a4a3a5409943832625b3a119ed6189515af457ddd384; output-bytes=211; shell=/bin/sh; cwd=/home/user/physicalAI-scheduler; path=627fb65ec0b3/16 entries

- [x] G17: merged to main, GitHub Pages built the merged commit and the live-site workflow passed on it
  CHECK: node history/gates/live.mjs
  EXPECT: LIVE OK
  EVIDENCE: automatic-evidence=v1; definition-sha256=dd5f4238d8693a24d4bf5c484c4ffbddb65b9963500f7afd1eb880d8dff256df; exit=0; EXPECT=matched; output-sha256=e0764f22ee6863be0f9aa8ebeebd577724a77a944e8333c78c0a2daf73d78fdc; output-bytes=213; shell=/bin/sh; cwd=/home/user/physicalAI-scheduler; path=627fb65ec0b3/16 entries
