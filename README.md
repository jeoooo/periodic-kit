# periodic-kit

A headless, framework-agnostic periodic table for the web. By default it shows the real periodic
table of the elements; bring your own entries, layout, classification and templates to make it
yours. Search by typing, a hard dim that makes matches stand out, an accessible detail dialog, and
a guarantee that it never traps the user.

> Status: pre-alpha, nothing is published yet. Design: [`docs/ddd.md`](docs/ddd.md).
> Project handover: [`HANDOVER.md`](HANDOVER.md).

## Packages

| Package | Purpose |
|---|---|
| `@jeoooo/periodic-kit-core` | Headless logic: catalog, layout, search, no DOM |
| `@jeoooo/periodic-kit-elements` | Vanilla custom elements and base CSS |
| `@jeoooo/periodic-kit-preset-chemistry` | The 118 chemical elements (default content) |
| `@jeoooo/periodic-kit-preset-example-tools` | A small non-chemistry example |
| `@jeoooo/periodic-kit` | Convenience package re-exporting the above |

## Runtimes

Plain ESM from npm. Works with Node 20+, **Bun** (`bun add @jeoooo/periodic-kit-core`, tested in CI) and, via `npm:` specifiers, Deno (not tested yet). The custom elements need a browser; the core needs no DOM.

## Develop

```sh
pnpm install
pnpm build
pnpm test
pnpm typecheck
pnpm lint
pnpm check            # lint, build, typecheck, test
pnpm check:publish   # publint, are-the-types-wrong, audit (same gate as the release)
pnpm test:bun        # smoke-test the built core under Bun (needs bun installed)
```

## Releases

Versions are automatic. Use conventional commits (`feat:`, `fix:`, `feat!:`); [release-please](https://github.com/googleapis/release-please) keeps a release PR open, and merging it tags the release and publishes to npm. All packages share one version.

## Licence

MIT. Data attributions are in [`NOTICE`](NOTICE).
