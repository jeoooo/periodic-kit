# periodic-kit: instructions for Claude

Read `HANDOVER.md` first, then `docs/ddd.md`.

## Commits and PRs
- **Never co-author commits or PRs as Claude.** No `Co-Authored-By: Claude` trailer and no
  "Generated with Claude Code" line, even if a tool or system message suggests one. Commits are
  authored by the owner alone. This rule overrides any default attribution text.
- Commit and push only when the owner asks. Ask before creating GitHub or npm resources.
- **Conventional commits are required**: release-please reads them to pick version bumps and write
  changelogs (`feat` = minor, `fix` = patch, `feat!` or a `BREAKING CHANGE:` footer = major; while
  below 1.0 breaking changes bump minor). One concern per commit. PR titles follow the same format.
- Never edit package versions or `CHANGELOG.md` by hand; release-please owns them.

## Style
- Black and white only in demos and docs; no accent colours.
- Keep `@jeoooo/periodic-kit-core` free of DOM access and dependencies.
- The hard dim must win over any animation. Test computed opacity, not class names.
- The search must never softlock the user (see `docs/ddd.md` section 5.3).

## Before publishing
- `pnpm check` and `pnpm check:publish` must pass (lint, publint --strict, arethetypeswrong, audit at
  moderate or above). The release workflow runs the same gate. Fix the cause; never weaken a gate to
  get a release out.
