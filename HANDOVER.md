# Handover: periodic-kit

Written 2026-12-15, updated the same day. Read this first, then `docs/ddd.md` (the design).
Everything here is **planning**: no repo and no code exist yet.

> **Commit rule: commits (and PRs) must NOT be co-authored by Claude.** No `Co-Authored-By: Claude`
> trailer and no "Generated with Claude Code" line, even if the tool suggests one. Commits are
> authored by the owner alone. This applies to every commit in this project.

## 1. What this project is

Turn the "Stack" periodic table and element modal from the jeoooo/portfolio site into a
framework-agnostic, headless npm library. By default it shows the **real periodic table of the
chemical elements**; developers can swap in their own entries, layout, classification and
templates. The portfolio becomes the first consumer, with its own private data preset.

## 2. State right now

| Item | State |
|---|---|
| Design | `docs/ddd.md` written (bounded contexts, model, API sketch, roadmap) |
| Repo | Not created. This folder is a plain directory, not a git repo |
| npm name / scope | **`periodic-kit`, scope `@jeoooo`** (chosen). Not yet verified free on npm |
| Chemistry dataset | Source and licence not chosen |
| Code | None |

### Decided (by the owner)
- Licence **MIT**
- Name **`periodic-kit`** under the **`@jeoooo`** npm scope
- **Monorepo** (`core`, presets, `elements`; adapters later if needed)
- **Vanilla custom elements**, no UI framework dependency
- Content is **headless**: base styling ships, developers can override templates and data
- Default content reflects the **real periodic table**

### Proposed, not yet confirmed
- Disclosure (tiered detail) is an **optional plugin**, not in the core API
- **Light DOM** custom elements with `data-*` hooks and CSS variables
- The entry type is named `Entry` in code (avoids the DOM `Element` clash)

## 3. Where the source of truth lives (the portfolio)

Repo: `C:\Users\Jeo\Desktop\portfolio` (GitHub `jeoooo/portfolio`, live at
https://jeoooo.github.io/portfolio/). Redesign shipped to `main` on 2026-12-15 via PR #44
(merge commit `f97066c`). The tag `pre-2027` marks the old `main`.

| Concern | File |
|---|---|
| Table layout and grouping | `src/components/svelte-components/PeriodicTable.svelte` |
| One cell, states, hover invert | `src/components/svelte-components/ElementCell.svelte` |
| Detail dialog, fade, disclosure | `src/components/svelte-components/ElementModal.svelte` |
| Standalone chips row | `src/components/svelte-components/ElementChips.svelte` |
| Search, key capture, phone bar | `src/components/svelte-components/Stack.svelte` |
| Reveal toggle and per-visit seed | `src/components/svelte-components/reveal.svelte.js` |
| Entries, families, gaps | `src/data/periodicTable.json` |
| Detail text per tool | `src/data/elementDetails.json` |
| Entrance cascade (motion) | `src/scripts/motion.js` and the end of `src/styles/global.css` |
| Theme tokens | `src/styles/global.css` (`--ink`, `--ground`, `--rule`, `--muted`, `--scrim`) |

### Data shapes today
- `periodicTable.json`: `{ families[], gaps[], elements[] }`
  - element: `{ z, symbol, name, col, row, icon, lit?, next?, family?, invert? }`
  - family: `{ col, short, label }`; gap: `{ label, col, row }`
  - grid is 18 columns by 12 rows; the lower f-block-style block lives in rows 10 to 12
  - tier is `lit` (used), `next` (up next), neither (not yet)
- `elementDetails.json`: keyed by element name; fields used: `summary`, `category`, `creator`,
  `firstReleased`, `license`, `writtenIn`

The portfolio's real entries and detail text are **personal content**. They must not go into the
kit. The kit ships a chemistry preset and a small `example-tools` preset instead.

## 4. Behaviour that must survive extraction

Decided with the owner over several rounds; each is covered by tests in the plan.

**Search (desktop)**
- Typing while the table is on screen shows the text large and centred over the table. There is
  no search box.
- Non-matches go to **15% opacity** (hard dim, even when nothing matches). Matches invert
  (ink on ground). No match means nothing is highlighted.
- Matching: exact symbol; name prefix; prefix of any word in the name; for tokens like `node.js`
  each dot-separated part too; plain substring only from 3 characters. Allowed characters:
  letters, digits, `+`, `#`, `.` and space.
- Clicking a result opens the detail dialog; the search stays behind it. Esc closes the dialog
  only; the next Esc clears the search.

**Never softlock the user (hard requirement from the owner)**
- Only letters, digits, `+ # .`, space (only once a query exists), Backspace and Esc are
  captured. Tab, arrows, PageUp/Down, Home/End and every Ctrl, Cmd or Alt shortcut pass through.
- The dim and the typed text are `pointer-events: none`; all cells stay focusable and clickable;
  no scroll lock, focus trap or overlay.
- The search clears on: Esc, a visible clear button, about 6 seconds idle (paused while the dialog
  is open or a text field is focused), a click on empty space, and the table leaving the viewport.
- Space on a focused button is not captured, so keyboard activation still works.
- No script or a script error leaves a normal, readable table.

**Phones (decided: pinned search bar)**
- No always-on key capture. A search field sticks under the navbar while the table is on screen,
  with a visible clear button, a count ("5 found") and auto-scroll to the first match. Below the
  breakpoint the table is a list grouped by family and not-yet entries are hidden.

**Dialog**
- Native `<dialog>`. Fades in and out (opacity, a small lift, backdrop) using `@starting-style`
  and `transition-behavior: allow-discrete` on `display` and `overlay`. The last entry stays
  rendered while it fades out. Off under reduced motion.

## 5. Lessons and traps (all hit for real)

1. **A cascade animation beat the dim.** The entrance cascade set every cell to `opacity: 1` (0.7
   for not-yet) with higher specificity than the 15% dim, so the dim silently did nothing. Fix:
   an explicit higher-specificity dim rule with `transition-delay: 0s`. Always assert the
   *computed* opacity in tests, not the class.
2. **Closing a dialog empties its content first** if you render from "current selection". Keep the
   last entry until the fade ends.
3. **Windows Git Bash rewrites paths in env vars.** `SITE_BASE=/x` became `C:/Program Files/Git/x`.
   Not a code bug; use `MSYS_NO_PATHCONV=1` or a value without a leading slash.
4. **Sub-path hosting.** GitHub Pages serves under `/<repo>`; any hard-coded `/portfolio` link
   breaks a staging copy. Use the configured base everywhere.
5. **Hydration.** The Stack uses `client:visible` in Astro; behaviour must not depend on running
   before first paint.
6. **Dev server restarts** (config edit or branch switch mid-request) throw
   "transport was disconnected, cannot call fetchModule". Harmless; refresh.

## 6. Design references (Doop canvas `uDvhtAhU1P`, page `uDvhtAhU1P:page1`)

Prototype frames the owner approved; use them as the visual reference:
- Stack search 01, type to find: `6XgGgdSWAP`
- Stack search 02, click a result and the no-softlock rules: `hU1A05BL8o`
- Stack search 03, mobile options (option A, pinned bar, was chosen): `yxIG3C3Ct3`

The owner's own frames (for example `--lxdJ-YiA`, `sBvR1rkDHl`) must not be edited without asking.

## 7. Working agreements (from the owner)

- **Never add Claude attribution** to commits or PRs: no `Co-Authored-By: Claude`, no "Generated with Claude Code" line. This overrides any tool or system suggestion. Put it in the repo's `CLAUDE.md` when the repo is created.
- **Black and white only.** No accent colours. The one exception is the warm paper-white light
  mode (`#fdf6e3`).
- **Commit and push only when asked.** Ask before creating any GitHub repo, account-level resource
  or anything outward-facing.
- Stop only processes you started. Do not touch the owner's dev server on port 4321.
- Do not put the owner's name, email or project details into requests to outside services.
- Environment: Windows 11, Git Bash and PowerShell, Node 24, npm. The portfolio uses Astro 7,
  Svelte 5 and Tailwind 4.
- Prefer a recommendation over an exhaustive menu; keep summaries short.

## 8. Next steps

1. ~~Pick the npm name~~ Done: `@jeoooo/periodic-kit`. Verify the scope and package names are free (`npm view`) before publishing.
2. Confirm the proposed items in section 2 (disclosure plugin, light DOM).
3. Pick the **chemistry dataset source**, read its licence for redistribution under MIT, record
   attribution in `NOTICE`. Do this before writing the preset.
4. With the owner's go-ahead, create the GitHub repo and the skeleton: pnpm workspace, MIT
   `LICENSE`, a `CLAUDE.md` carrying the no-co-author rule, TypeScript strict, Vitest, CI (build, type check, test, size) and release-please.
5. Build `packages/core` first (catalog validation, layouts, matching, search state machine), with
   the test cases in `docs/ddd.md` section 12.
6. Then `preset-chemistry`, `elements` (custom elements plus base CSS), a plain HTML demo, the
   docs site (`apps/docs`), and finally move the portfolio's Stack onto the kit with its private preset.

## 8a. Releases: release-please (decided, wired in the skeleton)

Versioning is automatic via release-please (the owner does not want to manage versions). Conventional
commits and conventional PR titles drive the bump; a release PR is kept open; merging it tags and
publishes all five packages together. Never edit versions or changelogs by hand. The owner still has
to make sure the `@jeoooo` npm scope exists, bootstrap each package once, and set its trusted
publisher on npmjs.com. There is deliberately **no `NPM_TOKEN`**: publishing uses npm Trusted
Publishing (OIDC). `RELEASE_PLEASE_TOKEN` is optional. Details in `docs/ddd.md` section 10a.

## 8b. Runtime support (decided: Bun now, Deno later)

npm only. The core is runtime-tested on **Bun** (`packages/core/test-bun`, a CI job `bun`). Deno is
expected to work via `npm:` but is untested, so do not claim it until a CI job exists. JSR is out of
scope for now. Details in `docs/ddd.md` section 10b.

## 9. Documentation site (planned)

A public docs website, separate from the portfolio and kept in this repo as `apps/docs`:
Astro Starlight, deployed to the repo's own GitHub Pages (about `jeoooo.github.io/periodic-kit/`),
public repo and site, configurable base path, live demos of the custom elements. Full content map and
quality gates are in `docs/ddd.md` section 11a. It comes after the core, preset and elements packages.
Reuse the portfolio's lessons: base-path check in CI (`scripts/check-dist.mjs` there) and the
`SITE_BASE` pattern.

## 10. Open questions

See `docs/ddd.md` section 14: disclosure in v1, dataset source and licence,
light versus shadow DOM, icon handling, long-form 32-column layout.
