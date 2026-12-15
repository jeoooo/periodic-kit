# periodic-kit: Domain-Driven Design

> Name: **periodic-kit**, npm scope **@jeoooo** (decided 2026-12-15). Availability on npm has not been verified yet (see §14).
> Status: planning only. Nothing here is implemented.
> Origin: extracted from the "Stack" periodic table and element modal built for the
> jeoooo/portfolio site (2026).

## 1. Decisions so far

| Topic | Decision |
|---|---|
| Licence | MIT |
| Repo shape | Monorepo (`core`, `presets`, `elements`; adapters later if needed) |
| UI technology | Vanilla custom elements (no UI framework dependency) |
| Default content | The real periodic table of the chemical elements |
| Content model | Headless: developers supply their own entries, layout, facets and templates |
| Styling | Base stylesheet shipped, optional, themed with CSS custom properties |
| Disclosure (tiered detail) | Optional plugin, not part of the default API (proposed; confirm in §14) |
| Name / npm scope | `periodic-kit`, scope `@jeoooo` (packages in §10) |
| Commits | Never co-authored by Claude: no `Co-Authored-By` or "Generated with" lines |

## 2. Vision

A small, accessible, framework-agnostic engine that renders a **periodic table** of anything.
Out of the box it shows the real periodic table of elements. A developer can swap in their own
entries (tools, species, people, products), their own grid layout, their own classification, and
their own templates, while keeping the behaviour that makes it good: search by typing, a hard dim
that makes matches stand out, a detail dialog, keyboard and screen-reader support, and a guarantee
that the interaction never traps the user.

The reference consumer is the portfolio's "Stack" table, which becomes one preset built on the kit.

## 3. Ubiquitous language

Terms below are used identically in code, docs and conversation.

| Term | Meaning |
|---|---|
| **Entry** | One cell's subject: `id`, `number`, `symbol`, `name`, plus free-form `data`. In the chemistry preset an entry is an *element*. (Called `Entry` in code because `Element` collides with the DOM `Element`.) |
| **Table** | The whole arrangement of entries on a grid. |
| **Layout** | The rule that gives every entry a `{col,row}` position, plus decorative **gaps** (placeholders such as `57-71`). |
| **Facet** | A named classification of entries, e.g. `category` (alkali metal, noble gas...) or `state` (solid, liquid, gas). Facets drive grouping, legend items and highlighting. |
| **Facet value** | One value of a facet, with a label and optional style hooks. |
| **Query** | The text a visitor has typed to search. |
| **Match** | An entry that satisfies the query. Everything else is **dimmed**. |
| **Selection** | The entry whose detail dialog is open, or none. |
| **Detail** | The fields shown in the dialog for an entry. |
| **Disclosure policy** *(optional)* | Rules that limit which detail fields a visitor may read (our "used / up next / not yet" tiers). |
| **Preset** | A packaged set of entries, layout, facets and detail fields (`chemistry`, `example-tools`...). |
| **Template** | A developer-supplied rendering of a cell, the dialog, the legend or the search readout. |

## 4. Strategic design: bounded contexts

| Context | Responsibility | Type |
|---|---|---|
| **Catalog** | Entries, positions, layout strategies, validation | Core |
| **Classification** | Facets and facet values, legends, grouping | Core |
| **Discovery** | Query, matching, dim/highlight state, the no-softlock search state machine | Core |
| **Disclosure** | Optional detail-visibility policy and seeded random partial reveal | Supporting (plugin) |
| **Presentation** | Custom elements, templates, base CSS, theming tokens | Supporting |
| **Data (presets)** | Bundled content, starting with the chemical elements | Generic |

### Context map

```
 Data (presets) --supplies--> Catalog --positions--> Presentation
                                 |                        ^
                                 +--> Classification -----+   (legend, data-* style hooks)
                                 |
                                 +--> Discovery ---------+   (matches -> dim/highlight state)
                                 |
                                 +--> Disclosure* -------+   (which detail fields render)
                                                  * optional plugin
```

- Catalog is upstream of everything. It is pure data plus layout rules.
- Discovery and Classification read the Catalog; they never mutate it.
- Presentation is a conformist downstream: it renders whatever state the core exposes.
- Disclosure is an anti-corruption layer between raw Detail and what a template is allowed to show.

## 5. Tactical design

### 5.1 Catalog

- **Aggregate root: `Catalog`**
  - holds `Entry` entities, a `Layout`, and `Gap` value objects
  - invariants:
    1. `id` and `number` are unique
    2. every entry resolves to exactly one position; no two entries share a position
    3. a position never lands on a gap
    4. positions are non-negative integers
- **Entity: `Entry`** `{ id, number, symbol, name, data }`
- **Value objects:** `Position {col,row}`, `Gap {label, position}`
- **Domain service: `Layout`**, a strategy with two built-ins
  - `explicit`: each entry carries `col` and `row` (what the portfolio uses: an 18 by 12 grid)
  - `periodic`: derives position from `group` and `period` for real-element data
  - future: a long-form 32 column layout
- Validation returns a list of problems, never throws on bad data in production; strict mode throws in tests.

### 5.2 Classification

- **Value objects:** `Facet {id, label, values[]}`, `FacetValue {id, label, hooks}`
- Each entry maps to at most one value per facet (`entry.facets = { category: "noble-gas" }`).
- The portfolio preset defines two facets: `family` (the column groups) and `tier` (used / next / not yet).
- Facets generate legend items and `data-facet-*` attributes, which the base CSS styles.

### 5.3 Discovery (the core behaviour)

- **Value object: `Query`** normalised text. Allowed characters: letters, digits, `+ # .` and space.
- **Matching service `match(catalog, query, keys)`**
  - searchable keys are configurable; default `name` and `symbol`
  - rules: exact symbol; name prefix; prefix of any word in the name; for tokens like `node.js`, also each dot-separated part; substring only from 3 characters
- **Aggregate: `SearchSession`** a small state machine
  - states: `idle`, `typing`, `paused` (dialog open or field focused)
  - commands: `type(char)`, `backspace`, `clear(reason)`, `pause`, `resume`
  - **events:** `QueryChanged`, `SearchCleared {reason: esc|idle|outside|offscreen|button|resize}`
- **Invariants (the no-softlock contract, enforced and tested in the core):**
  1. Only letters, digits, `+ # .`, space (only after a query exists), Backspace and Esc are captured; every other key passes through untouched.
  2. Esc clears the query. While a dialog is open Esc belongs to the dialog; the next Esc clears the query.
  3. The query expires after a configurable idle time (default 6 s). The timer is paused while the dialog is open or a text field has focus.
  4. A click outside the table, the table leaving the viewport, or a viewport-mode change clears the query.
  5. Dimming is state only: cells stay focusable and clickable, nothing is locked, no focus trap or scroll lock.
  6. A visible clear control always exists whenever a query exists.
  7. No query, no script, or a script error leaves a normal, fully readable table.

### 5.4 Disclosure (optional plugin)

- **Value object: `DisclosureLevel`** `full | partial | locked`
- **Domain service `disclose(entry, policy, seed)`** returns which detail fields are readable.
  - `partial` picks a random subset (at least one field stays hidden), seeded by entry id plus a per-visit seed, so it is stable while browsing and reshuffles on reload.
- A "reveal all" override is part of the policy. Off by default; the core never needs it.

### 5.5 Presentation

- Custom elements render core state; they hold no business rules.
- A template can replace the cell, dialog, legend and search readout.
- All behaviour is reachable without the elements through the headless store (§7).

## 6. Domain events and the public surface

DOM `CustomEvent`s mirror the core events:

| Event | Detail |
|---|---|
| `pt-query` | `{ query, matchIds }` |
| `pt-select` | `{ id }` |
| `pt-close` | `{ id }` |
| `pt-clear` | `{ reason }` |

## 7. Headless API (sketch, TypeScript)

```ts
import { createTable } from "@jeoooo/periodic-kit-core";
import { chemistry } from "@jeoooo/periodic-kit-preset-chemistry";

const table = createTable({
  entries: chemistry.entries,       // or your own
  layout: chemistry.layout,         // "periodic" | explicit coordinates
  facets: chemistry.facets,
  searchKeys: ["name", "symbol"],   // add more, e.g. "aliases"
  search: { idleMs: 6000, capture: "window" | "field" | "off" },
  disclosure: undefined,            // optional plugin
});

table.subscribe(state => { /* query, matches, selection */ });
table.setQuery("re");  table.select("Re");  table.close();  table.clear();

// prop getters, so any renderer can draw it (Downshift / Radix style)
table.getCellProps(entry);   // aria, tabindex, data-match / data-dim / data-facet-*, onClick
table.getDialogProps();      // role, aria-labelledby, close handler
table.getSearchProps();      // for a phone search field
```

State hooks used by CSS and templates (stable public contract): `data-match`, `data-dim`,
`data-selected`, `data-facet-<id>`, `data-searching` on the table.

## 8. Default content: the real periodic table

- **Entries:** the 118 chemical elements: number, symbol, name, group, period, category, standard
  atomic weight, state at room temperature, and a short summary field.
- **Layout:** `periodic`, 18 columns by 7 periods. The lanthanides (57-71) and actinides (89-103)
  are placed in two rows below, with `57-71` and `89-103` placeholders in group 3 of periods 6 and 7
  (the portfolio already uses this exact arrangement). A long 32-column layout may follow.
- **Facets:** `category` (alkali metal, alkaline earth, transition metal, post-transition metal,
  metalloid, nonmetal, halogen, noble gas, lanthanide, actinide) and `state`.
- **Icons:** none by default; the symbol and number carry the cell.
- **Data sourcing and licence:** the facts are not copyrightable, but the dataset must be compiled
  or taken from a source whose licence permits redistribution under MIT. Candidates to evaluate:
  IUPAC (periodic table and atomic weights), NIST, and openly licensed community datasets.
  **To do before bundling:** pick the source, read its licence, record attribution in `NOTICE`.

## 9. Presets

| Preset | Contents | Purpose |
|---|---|---|
| `chemistry` | 118 elements, periodic layout, category and state facets | Default |
| `example-tools` | About 20 technologies on an explicit grid, with family and tier facets and a disclosure policy | Demonstrates custom content, replaces the portfolio data in docs |

The portfolio keeps its own private preset (its 126 entries and personal detail text). The kit
ships no personal data.

## 10. Package structure (monorepo)

```
periodic-kit/
  package.json            pnpm workspace root
  LICENSE                 MIT
  NOTICE                  data attributions
  docs/                   this document, API docs, ADRs
  packages/
    core/                 @jeoooo/periodic-kit-core: pure TypeScript, zero dependencies, no DOM
    preset-chemistry/     @jeoooo/periodic-kit-preset-chemistry: data + facets + layout
    preset-example-tools/ @jeoooo/periodic-kit-preset-example-tools: sample non-chemistry content
    elements/             @jeoooo/periodic-kit-elements: vanilla custom elements + base.css + tokens
    periodic-kit/         @jeoooo/periodic-kit: convenience package re-exporting core, elements
                          and the chemistry preset (what most people install)
    (adapters/            react, vue, svelte wrappers: only if needed)
  apps/
    demo/                 plain HTML demo and visual tests
    docs/                 Astro Starlight documentation site (§11a)
```

- **Tooling (proposed):** pnpm workspaces, TypeScript strict, `tsup` or Vite library mode for ESM
  output with types, Vitest for the core, ESLint, publint and arethetypeswrong for package quality, Playwright for the elements, and **release-please** for versions, changelogs and npm publishing (see §10a).
- **Exports:** ESM only, an `exports` map per package, `sideEffects: false` for `core`.
- **SSR:** the core runs in Node; the elements render a static light-DOM table on the server side
  or without script, then enhance on load.

## 10a. Releases and versioning (release-please)

Decided: versions are automated with [release-please](https://github.com/googleapis/release-please), not managed by hand.

- **Source of truth:** conventional commits on `main`. `feat` bumps minor, `fix` bumps patch, `feat!` or a
  `BREAKING CHANGE:` footer bumps major. While below 1.0, breaking changes bump minor.
- **Flow:** release-please keeps one release PR open on `main` with the version bumps and changelogs.
  Merging it creates the git tags and GitHub releases, then the `publish` job tests, runs the
  publish-readiness gates and runs `scripts/publish.mjs`, which publishes to npm.
- **Linked versions:** all five packages move together (the `linked-versions` plugin) so users never
  juggle compatible versions; the `node-workspace` plugin rewrites `workspace:*` dependency ranges.
- **Files:** `release-please-config.json`, `.release-please-manifest.json`,
  `.github/workflows/release.yml`; `pr-title.yml` enforces conventional PR titles because squash merges
  use the title as the commit message.
- **npm auth: Trusted Publishing (OIDC), no npm token anywhere (decided).** npm itself recommends this for
  CI and warns about long-lived tokens. The job has `id-token: write`; npm verifies the repo and the
  workflow filename against the trusted publisher configured on each package. Consequences:
  - the workflow file must stay named `release.yml`;
  - each package needs a trusted publisher set once at npmjs.com (package, Settings, Trusted Publisher,
    GitHub Actions, owner `jeoooo`, repository `periodic-kit`, workflow `release.yml`);
  - npm >= 11.5.1 is required, so the job upgrades npm;
  - `scripts/publish.mjs` runs `pnpm pack` (rewrites `workspace:*`) then `npm publish <tarball>
    --provenance`, because npm is the client that performs the OIDC exchange;
  - provenance attestations come with it for a public repo.
- **Bootstrap:** a trusted publisher can only be set on a package that already exists on npm, so each
  package's very first version is published once by the owner from a local terminal (with 2FA), then
  its trusted publisher is configured. Everything after that is tokenless CI.
- **Optional secret:** `RELEASE_PLEASE_TOKEN` (a PAT or GitHub App token), because PRs opened with the
  default `GITHUB_TOKEN` do not trigger CI on the release PR.
- **Prerequisite:** the `@jeoooo` scope must exist on npm and each package name must be free.

### Publish-readiness gates

Run on every PR (`publish-readiness` job in `ci.yml`), weekly (`audit.yml`) and again immediately before
publishing (`release.yml` runs `pnpm check:publish`). A failure blocks the release.

| Gate | Tool | What it catches |
|---|---|---|
| Code lint | ESLint + typescript-eslint | Bugs and style; the core may not touch the DOM (`no-restricted-globals`) |
| Package shape | `publint --strict` | Wrong `exports`/`main`/`types`, missing files, bad metadata |
| Type resolution | `@arethetypeswrong/cli` (`esm-only` profile) | Types that do not resolve in node16/bundler modes |
| Dependency audit | `pnpm audit --audit-level=moderate` | Known vulnerabilities; fails on moderate or higher |
| Provenance | `npm publish --provenance` (Trusted Publishing) | Publishes with an npm provenance attestation |

Scripts: `pnpm check` (lint, build, typecheck, test) and `pnpm check:publish` (build, publint, types, audit).

## 10b. Runtime support

npm is the only registry; the packages are plain ESM with no dependencies, so other runtimes consume them from npm.

| Runtime | Status | How |
|---|---|---|
| Node 20+ | Supported, tested (Vitest) | `npm i @jeoooo/periodic-kit-core` |
| **Bun** | **Supported, tested in CI** | `bun add @jeoooo/periodic-kit-core`; `bun test packages/core/test-bun` runs against the built package |
| Deno | Planned, not yet tested | `import ... from "npm:@jeoooo/periodic-kit-core"` should work; add a CI job before claiming support |
| Browsers (no build step) | Planned | CDN import (jsDelivr, unpkg, esm.sh) in the demo and docs |
| Edge runtimes | Core only | No DOM needed; the custom elements need a browser |

- Only `core` is runtime-tested on Bun; the custom elements are browser-only by nature.
- JSR (Deno's own registry) is deliberately out of scope for now; revisit if Deno users ask. It needs
  explicit types and `.ts` import paths, and a second release path next to release-please.
- Dev tooling (pnpm, Node) is for building the library only; users never need it.

## 11. Cross-cutting concerns

- **Accessibility:** each cell is a real button; the dialog is a native `<dialog>`;
  `aria-live` announces the match count; `aria-haspopup="dialog"`; the dim never removes
  focusability; `prefers-reduced-motion` disables transitions.
- **Theming:** `--pt-ink`, `--pt-ground`, `--pt-rule`, `--pt-muted`, `--pt-scrim`, plus font and
  spacing tokens. Black and white by default with a light-mode token set. No accent colour by default.
- **Motion:** optional, off under reduced motion. The hard dim must always win over any
  entrance animation (a bug we hit in the portfolio: a cascade set opacity above the dim rule).
- **Responsive:** grid at wide widths; a grouped list below a breakpoint; a pinned search field on
  touch devices instead of window key capture.
- **Bundle budget:** `core` under 5 KB gzipped without data; `elements` as small as practical;
  chemistry data lazy-loadable.

## 11a. Documentation site

A public documentation website, separate from the portfolio site and kept in the same monorepo.

| Topic | Decision (proposed) |
|---|---|
| Location | `apps/docs` in this repo; versioned with the packages so docs cannot drift from the API |
| Tool | Astro Starlight (framework-neutral, matches the owner's Astro stack). VitePress is the alternative but brings Vue |
| Hosting | The repo's own GitHub Pages, about `https://jeoooo.github.io/periodic-kit/`, from a dedicated workflow |
| Visibility | Public repo and public site. (Pages from a private repo is still a public site on the Pro plan, so private buys nothing for docs) |
| Base path | Configurable (`SITE_BASE`), as in the portfolio, so the site works under a sub-path and in previews |
| Relationship to `apps/demo` | `demo` stays a plain-HTML sandbox and visual-test target; `docs` embeds live demos |

**Content map**
1. Getting started: install, one-line default table (chemistry), CDN and bundler examples
2. Guides: use the chemistry preset; bring your own entries and layout; define facets; templates and slots; theming with `--pt-*` tokens; search options (`capture` modes); optional disclosure plugin; server rendering and no-JS behaviour
3. Concepts: the ubiquitous language from this document, in plain words
4. API reference: `createTable`, the store, prop getters, events, custom element attributes, CSS hooks (generated from types where possible)
5. Accessibility and the no-softlock guarantee: the exact key list and clear conditions
6. Presets: chemistry and `example-tools`, plus how to write one
7. Live demos: real custom elements on the page, with editable code
8. Changelog, contributing, and the licence and data attributions

**Quality gates:** the docs build runs in CI; a link check and the same sub-path check used for the
portfolio (every root-absolute URL sits under the base and exists) run on every pull request.

## 12. Testing strategy

Core (Vitest), including cases taken from real bugs and decisions:
- match: `re`, `go`, `c++`, `c#`, `.net`, `net`, `node.js`, `js`; no match lights nothing
- state machine: each clear reason; Esc order with a dialog open; idle pause and resume
- layout: no collisions; gaps respected; long-form layout
- disclosure: stable across a visit, differs between seeds, always hides at least one field
- catalog validation: duplicates, collisions, missing facet values

Elements (Playwright): keyboard capture list, computed opacity of dimmed and matched cells
(guards the cascade bug), dialog open and close with fade, no-JS rendering, reduced motion,
a phone viewport search field.

## 13. Roadmap

1. **Spec:** this document, then the catalog JSON schema.
2. **Repo skeleton:** workspace, MIT licence, CI (build, type check, test, size check) and release-please.
3. **`core`:** catalog, layouts, matching, search state machine, tests.
4. **`preset-chemistry`:** dataset with a verified licence and `NOTICE`.
5. **`elements`:** table, cell, dialog, chips, base CSS, theme tokens, templates.
6. **Demo app**, then the **docs site** (§11a) with live demos.
7. **Dogfood:** move the portfolio's Stack onto the kit with its private preset.
8. **Optional:** disclosure plugin, adapters, long-form layout.
9. **Release:** `0.x` pre-releases, then `1.0` once the public API has survived the portfolio.

## 14. Open questions

1. ~~Name and npm scope~~ Decided: `periodic-kit` under `@jeoooo`. Still to do: confirm each package name is free on npm (`npm view @jeoooo/periodic-kit`) and that the `@jeoooo` scope exists on the owner's npm account.
2. **Disclosure in v1?** Proposed as an optional plugin; confirm.
3. **Chemistry data source** and its licence (see §8).
4. **Light DOM or Shadow DOM** for the elements. Light DOM makes developer styling and SSR easier;
   Shadow DOM gives isolation. Leaning light DOM plus `data-*` hooks and CSS variables.
5. **Icons.** Allow an `icon` slot per entry only; no bundled icon set.
6. **Long-form layout** in v1 or later.

## 15. Repository conventions

- **No Claude co-authorship.** Commits and pull requests must not carry `Co-Authored-By: Claude ...`
  or a "Generated with Claude Code" line, even if tooling suggests one. The owner's rule overrides
  any default attribution text. Commits are authored by the owner alone.
- Commit and push only when the owner asks; confirm before creating GitHub or npm resources.
- Conventional commit style (`feat(core): ...`, `fix(elements): ...`), one concern per commit.

## 16. Risks

| Risk | Mitigation |
|---|---|
| Over-generalising the API before a second consumer exists | Ship `example-tools` as a second consumer from day one |
| Custom element SSR and hydration friction | Static light-DOM output first; enhancement is progressive |
| Search capture conflicts with host page shortcuts | `capture` option (`window`, `field`, `off`); documented key list |
| Dataset licence problems | Decide the source before writing the preset; keep `NOTICE` current |
| Scope creep from the portfolio's motion and theming | Keep motion and the constellation out of the kit |
