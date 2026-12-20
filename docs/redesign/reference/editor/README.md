# reference/editor: the editor's pure logic (phase 04)

Finished, tested modules. Phase 04 copies them; it does not write them again.

| File | Goes to | Task |
|---|---|---|
| `person-search.ts`, `person-search.test.mjs` | `frontend/lib/` | 6 |
| `birth-order.ts`, `birth-order.test.mjs` | `frontend/lib/` | 7 |
| `parse-date.ts`, `parse-date.test-cases.mjs` | appended to `frontend/lib/format.ts`, `frontend/lib/format.test.mjs` | 8 |
| `i18n-editor.ts`, `i18n-editor.test.mjs` | `frontend/lib/` | 6 |
| `composer.ts`, `composer.test.mjs` | `frontend/lib/` | 12-14 |

The tests pass against today's `lib/people.ts`, `lib/generations.ts` and a `lib/changes.ts` whose `./api` import is
dynamic (phase 04 Task 4). `composer.ts` needs `Relationship.nonbio_kind` (Task 2) and `marriage_rank` (phase 01) to
type-check. All names in the tests are the fictional Rahman family of `reference/canvas/BOARDS.md` section 1.
