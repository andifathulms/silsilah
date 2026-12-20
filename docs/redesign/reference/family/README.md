# Phase 08 reference code

Used by `docs/redesign/08-data-gated-cues.md`. Paths mirror the repo under `frontend/`.

| File | Task | Use |
|---|---|---|
| `lib/panel-family.ts`, `lib/panel-family.test.mjs`, `lib/i18n-family.ts` | 10 | copy |
| `lib/family-tab.ts`, `lib/family-tab.test.mjs` | 11 | copy |
| `lib/test-fixtures/rahman-people.mjs`, `rahman-family.json` | 10, 11 | copy (people as `/graph/` sends them; the answers of `/family/` for an editor and the public) |
| `lib/family-rules.ts`, `lib/family-rules.test.mjs` | 13 | copy |
| `tree-cues.patch` | 13 | `git apply` (engine, lineage, lines; made on phase 02's final files) |
| `composer-cues.patch`, `lib/composer-cues.test.mjs` | 15 | `git apply`; copy the test |

The backend half is in `docs/redesign/reference/backend/people/` (kinship engine, GEDCOM, tests).
