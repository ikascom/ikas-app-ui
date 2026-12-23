# Archive

Popup and e-mail editors, and what only they use. Kept as files: they are not in `registry.json`, the previews or the
docs, and cannot be installed. The folder mirrors the repo root; `tsconfig.json` and `vitest.config.ts` look here after
the real folders, so the files are still type-checked, linted and tested.

Nothing outside this folder may import from it. To publish an item again, move its files, its demos and its changeset back
and restore its lines in `scripts/build-registry.mjs`, `demos/index-app-builders.ts` or `examples/index.ts`, and
`registry/rules/ikas-ui.md` (see the commit that added this folder).
