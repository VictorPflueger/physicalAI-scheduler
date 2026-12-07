// What differs between the prototypes in the shared Vici tests (tests/hexagon.mjs and
// tests/page-icon.mjs). Those files are the same in the sister prototypes; this file is the one place
// that is not. Everything here is the Timetable Translator's.

/** The prototype's name, as on its page and on its card on Victor's website. */
export const NAME = "Timetable Translator";

/**
 * The shape test's tour of the app (tests/hexagon.mjs, nothing round). The page has just been opened in
 * a new tab, so the guide opens by itself. visit(name, { settle }) checks the page as it is, settle ms
 * (250) after the step. The platform change is walked through its five steps with a decision and both
 * drafts; the scenario menu and the live-run dialog are opened once.
 */
export async function hexagonTour(page, visit) {
  await page.waitForSelector('html[data-boot="ready"]', { timeout: 20000 });
  await page.waitForSelector("#guide[open]", { timeout: 10000 });
  await visit("start screen with the guide");
  await page.keyboard.press("Escape");
  for (const [n, name] of [[1, "the lead"], [2, "every channel"], [3, "who is misled"], [4, "your decision"]]) {
    await page.keyboard.press(String(n));
    await visit(`step ${n}: ${name}`);
  }
  await page.click('.option[data-recommended="true"] [data-action="approve"]');
  await visit("step 4: decided");
  await page.keyboard.press("5");
  await page.waitForSelector("#turn-actions #approve-drafts", { timeout: 15000 });
  await visit("step 5: the drafts");
  await page.click("#approve-drafts");
  await page.waitForSelector('.draft[data-status="approved"]', { timeout: 15000 });
  await visit("step 5: drafts approved");
  await page.click("#scenario-button");
  await visit("the scenario menu");
  await page.keyboard.press("Escape");
  await page.click("#start");
  await page.waitForSelector("#live-dialog[open]", { timeout: 5000 });
  await visit("Run it live: the dialog");
  await page.keyboard.press("Escape");
}

/**
 * The page icon (tests/page-icon.mjs): the icon and kind of this prototype's card on Victor's website
 * (VictorPflueger/VIP, data/prototypes.js) and favicon.svg exactly. Vici 2.0 has no hexagon cells:
 * the favicon is the card's icon on Vici's square merlot tile, drawn for small sizes, and the page
 * shows the icon itself in the band and on the loading screen.
 */
export const PAGE_ICON = {
  icon: "clock",
  kind: "prototype",
  tone: "merlot tile",
  favicon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
  <!-- Timetable Translator's page icon: Vici 2.0's clock icon (vici/dist/vici-icons.svg, #vc-clock), the icon
       of its card on Victor Pflüger's website (VictorPflueger/VIP, data/prototypes.js), on Vici's square
       merlot tile with its cream ink, as Vici's own favicon draws them. The stroke is heavier than the
       icon's 1.6 so that it still reads at 16 px. -->
  <path d="M0 0H120V120H0Z" fill="#250010"/>
  <path d="M3 3 H21 V21 H3 Z M12 6.5 V12 L15.5 15.5" transform="translate(12 12) scale(4)" fill="none" stroke="#f3ebe7" stroke-width="2.4" stroke-linecap="butt" stroke-linejoin="miter"/>
</svg>
`
};
