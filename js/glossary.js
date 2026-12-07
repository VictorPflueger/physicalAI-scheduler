// The prototype's glossary: every short form and unfamiliar name a step can show, with its long form and
// where it comes from. Vici's writing rule (guidelines/writing.html#short-forms) asks for the words on the
// element itself, where the term first appears on a step, since a projector shows no hover. writeOut()
// does that on each drawing of the screen; history/gates/words.mjs checks it on every step of every
// scenario with Vici's shortFormProblems().

/** { term, long: the words written out after it, in brackets, source }. */
export const GLOSSARY = [
  { term: "ICE", long: "Intercity Express", source: "Deutsche Bahn's train categories: its high-speed trains" },
  { term: "IC", long: "Intercity train", source: "Deutsche Bahn's train categories: long-distance trains" },
  { term: "RE", long: "regional express train", source: "Deutsche Bahn's train categories: fast regional trains" },
  { term: "RB", long: "Regionalbahn, a stopping train", source: "Deutsche Bahn's train categories: regional trains that stop everywhere" },
  { term: "TCMS", long: "train control and management system", source: "The on-board computer that logs a train's doors and brakes (EN 61375)" },
  { term: "RFID", long: "radio-frequency identification", source: "Tags on each coach that the depot exit reads" },
  { term: "Hamburg-Altona", long: "a station in Hamburg", source: "A real station; the train and its times are fictional" },
  { term: "Wuppertal-Oberbarmen", long: "a station in Wuppertal", source: "A real station; the blockage is fictional" },
  { term: "Rhein-Ruhr", long: "the Rhine and Ruhr region", source: "A real region of North Rhine-Westphalia" },
  { term: "Köln-Mülheim", long: "a station in Cologne", source: "A real station; the stop is fictional" },
  { term: "Köln-Deutzerfeld", long: "a depot in Cologne", source: "A real rail depot; the coach order is fictional" },
  { term: "Bruxelles-Midi", long: "Brussels South station", source: "A real station; the train and its times are fictional" },
  { term: "Liège-Guillemins", long: "Liège's main station", source: "A real station; the works are fictional" }
];

// What Vici's check leaves out, as a source writes it; everything else counts, hidden or not.
const SKIP = "pre, code, svg, q, blockquote, cite, [data-vc-verbatim], script, style";
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const TERMS = [...GLOSSARY].sort((a, b) => b.term.length - a.term.length);
const PATTERN = new RegExp(`(?<![\\p{L}\\p{N}-])(${TERMS.map((g) => escape(g.term)).join("|")})(?![\\p{L}\\p{N}-])`, "gu");
const LONG = new Map(GLOSSARY.map((g) => [g.term, g.long]));

/**
 * Writes each glossary term out, in brackets, where it first appears under root, in reading order; a term
 * already followed by its brackets is left as it is. Idempotent: a long form it wrote before stays in place
 * when it is still the first, so a live region does not hear it again; any other it removes.
 */
export function writeOut(root) {
  if (!root) return;
  const kept = new Set();
  const seen = new Set();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (!n.nodeValue.trim() || n.parentElement?.closest(`${SKIP}, .gloss`) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT)
  });
  const nodes = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n);
  for (const node of nodes) {
    const text = node.nodeValue;
    let cursor = node;
    for (const m of text.matchAll(PATTERN)) {
      const term = m[1];
      if (seen.has(term)) continue;
      seen.add(term);
      const end = m.index + term.length;
      const rest = text.slice(end);
      // Written out last time: the term ends its text node and our long form follows it.
      const next = node.nextSibling;
      if (end === text.length && next?.nodeType === 1 && next.classList.contains("gloss") && next.textContent === ` (${LONG.get(term)})`) { kept.add(next); continue; }
      // Already written out: two words or more in brackets right after it.
      const given = /^\s?\(([^()]{3,})\)/.exec(rest);
      if (given && given[1].trim().split(/\s+/).length >= 2) continue;
      // Split the text after the term and put the long form in between.
      const offset = end - (text.length - cursor.nodeValue.length);
      const tail = cursor.splitText(offset);
      const span = document.createElement("span");
      span.className = "gloss";
      span.textContent = ` (${LONG.get(term)})`;
      tail.before(span);
      kept.add(span);
      cursor = tail;
    }
  }
  for (const g of root.querySelectorAll(".gloss")) if (!kept.has(g)) { const parent = g.parentNode; g.remove(); parent?.normalize(); }
}
