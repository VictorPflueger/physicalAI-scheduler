# Vici, copied into this prototype

These files come unchanged from Vici 2.0.0, Victor Pflüger's design system
(<https://victorpflueger.github.io/ViciDesign/index.html>), from its main branch at commit **`bc5a0e6`**
(`bc5a0e6c168528a2f8efdf2c28bbffa9fde5f235`, 7 December 2026), the commit every prototype of the Vici 2.0
rebuild uses, as ViciDesign had no tag `v2.0.0` yet. They are Vici's `dist/` and `assets/` folders and its
`LICENSE`, copied whole as the prototype brief asks. The prototype loads them from here rather than from a
CDN, so every page is served from this site alone.

| File here | What it is |
|---|---|
| `dist/vici.css` | Vici's stylesheet: tokens, light and dark theme, components, icons; the page links this one |
| `dist/vici.min.css` | The same stylesheet, minified |
| `dist/vici-tokens.css` | The tokens alone, as custom properties |
| `dist/vici-theme.js` | Sets the theme before the page is drawn, from the visitor's choice or the page's default |
| `dist/vici.js` | Vici's script: theme toggle, tooltips, the How it works guide, Vici.figure and the other components' behaviour |
| `dist/vici-icons.svg` | Vici's 86 icons as an SVG sprite |
| `dist/tokens.json` | Vici's token values, light and dark, for scripts and tests (the colour checks read it) |
| `assets/fonts/*` | Source Serif 4, Source Sans 3 and Source Code Pro, and their SIL Open Font License |
| `assets/brand/*` | Victor's portrait for the byline, and the app icons of his brand |
| `assets/brand/icons/*` | Vici's app icons, favicons and web manifest |
| `assets/logo/*` | Vertex, Victor's logo, with its favicon |
| `assets/logo/*/*` | The logo's lockups, monogram, wordmarks and the archived concepts |
| `assets/logo/archive/*/*` | Archived logo concepts, kept with the set |
| `assets/marks/*` | LinkedIn's and GitHub's marks, with where they come from and how they may be used |
| `assets/docs/*` | The files of Vici's documentation site, part of `assets/` as Vici ships it; this page uses none |
| `LICENSE` | Vici's licence |

Keep the folder structure: the stylesheet finds the fonts at `../assets/fonts/`. Never edit these files; a
fix belongs in Vici and comes here with its next release. `tests/vici.mjs` compares every file with ViciDesign
at the commit above, and Vici's check-page script runs against the same checkout.

**Licence.** `LICENSE` covers all of it: Vici's code is MIT-licensed; the fonts are under the SIL Open Font
License; Victor Pflüger's name, portrait and logo are reserved for his own use; LinkedIn's and GitHub's marks
belong to them.

**Updating.** When Vici 2.0 is tagged, copy `dist/`, `assets/` and `LICENSE` from that release over these,
change the commit above and in the GitHub Actions workflow, then run the tests and look at the page in
light and dark.
