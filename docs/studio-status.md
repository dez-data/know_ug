# Studio status

Last updated: 2026-12-20

This status reflects the running app and repository evidence. Gap analysis
found no standalone Stage 6.4 or 6.4.1 report file; the available evidence is
the Stage commits and running/coded Studio.

## Current completion

- **Production isolation decision:** local builds use the copy-based build in
  `scripts/build-production.ts`; CI and Vercel remove Studio in-place with
  `scripts/remove-studio.ts` (guarded to those environments).
- The Windows directory-junction approach failed because Turbopack could not
  resolve `next/package.json` from the isolated `node_modules` junction.
- `verify:production` proves that Studio routes/source are absent from the
  production build and that the public production routes respond.
- Production temporary-copy isolation is implemented and the served
  `verify:production` check passes.
- Change detection, readable diffs, guide lifecycle, guide dropdown, step-bar,
  and temporary-clone lifecycle tests are implemented.
- Configuration-only Studio exclusion was investigated and the copy fallback
  remains necessary.

## Stage F1 validation

| Check | Result |
|---|---|
| `npm test` | Pass: 24 files, 145 tests. |
| `npm run lint` | Pass with one existing `studio-src/studio/layout.tsx` `<head>` warning; 0 errors. |
| `npm run typecheck` | Pass. |
| `npm run validate:guides` | Pass: 5 guide files. |
| `npm run validate:translations` | Pass with one existing sourceHash warning for `lug/guides/apply-national-id.json: title`. |
| `npm run schema:check` | Pass: 5 guides and import example. |
| `npm run build:kb` | Pass: 5 listed guides per language, 0 chunks (KB source state). |
| `npm run studio:e2e` | Pass (Playwright exit 0). |
| `npm run verify:production` | Blocked: production build cannot fetch Archivo and Atkinson Hyperlegible Next from Google Fonts in this environment. |

## Part A 1–6 claim verification

The requested `COPILOT_PROMPTS_STAGE6_4_2.md` and standalone Part A report
are not present in this checkout. The repository/search history contains no
matching file, and the request was to ignore those source files. Therefore
items 1–6 cannot be mapped or evidenced from their prompts and are reported
as **Not done / source unavailable**, not as implemented claims.

## Windows node_modules link blocker

A Windows directory junction is not usable as the temporary build
`node_modules` link: an isolated copy with `cmd /c mklink /J` reached Next.js,
but Turbopack failed because it could not resolve `next/package.json` under
the junction. The temporary-copy scripts therefore copy `node_modules`;
this is a proven fallback. It should not be described as a fast link/junction
solution.

## Screens

| Screen | State | Evidence |
|---|---|---|
| `/studio` Dashboard | Working | Running app and dashboard e2e load test. |
| `/studio/guides` Guides | Working | Search, add guide, change badges, readable diffs and lifecycle e2e. |
| `/studio/guides/[slug]` Guide editor | Working | Draft editor, metadata, kind, listing role check, file/paste this-guide import, dropdown and discard. |
| `/studio/import` Import | Working | Paste/upload/check/apply flow. |
| `/studio/translate` Translate | Partial | Existing string workflow and language-ready controls remain; full guide/language queue/count UX is not equivalent to the Stage 6.4.2a target. |
| `/studio/review` Review queue | Shell | Placeholder queue. |
| `/studio/test` Test | Shell | Preview and Crane shell. |
| `/studio/publish` Publish | Partial | Checklist/git/publish actions exist, but complete partial-set change/pull-request-body UX remains incomplete. |
| `/studio/history` History | Partial | Load log/revert controls exist. |

## API routes

| API route | State | Evidence |
|---|---|---|
| `POST /api/studio/session` | Working | Session/cookie/token guard. |
| `POST /api/studio/action` | Shell | Validation shell with no workflow actions. |
| `POST /api/studio/workflow` | Partial | Broad workflow action switch; still not complete for every screen. |

## Stage F3 gap analysis

Gap analysis performed before Stage F3 code changes.

### Publishing and history inventory

| Area | Exists now | Gap for Stage F3 |
|---|---|---|
| Change list | `lib/studio/changes.ts` provides `listChanges()`, `getChange()`, and `discardChange()`; the changes libraries feed guide badges/diffs and the workflow. | Publish needs the full change inventory rendered with guide translations/interface/settings summaries, filtering, selection, and selected-item diffs. |
| Publish Git helpers | `lib/studio/git.ts` has status/diff, content branch creation, content add/commit, push, log, revert, and PR URL helpers. | No partial-set main/branch publishing; no origin-main fast-forward guard; no temporary worktree copy/check/cleanup; no three-way undo or publish ledger/merge-state support. |
| Publish screen | [app/studio/publish/page.tsx](/C:/Users/SamuelAster%20Agondeze/know_ug/know_ug/app/studio/publish/page.tsx) is a small checklist/status/publish form with a slug and commit message. | Missing change selection/filter/diff, selected checks and warnings, both modes, review-request prefill, publish history/status, update-from-GitHub, and commit/PR results. |
| Publish workflow | `POST /api/studio/workflow` has old `publish`, `checklist`, `git-status`, and `history` actions. | Old publish creates a content branch, stages all `content/`, and does not implement partial selection or the ledger. |
| History screen | [app/studio/history/page.tsx](/C:/Users/SamuelAster%20Agondeze/know_ug/know_ug/app/studio/history/page.tsx) loads raw `content/` log and offers a revert action. | Missing item dropdown, commit-per-item sizes/diffs, restore preview/current-versus-old, and conflict-safe reverse-patch undo. |
| Publish ledger | `.studio/publishes.json` does not exist; `.studio/` currently contains `backups/` and `checks.json` only. | Stage F3 needs a gitignored persisted publish ledger and merge-state/update-from-GitHub behavior. |
| STUDIO_PUSH_MODE | Not present in `.env.example` or the runtime. | Stage F3 needs `STUDIO_PUSH_MODE=branch` default/configuration, with `main` built and verified first. |

The Stage F3 baseline is therefore a partially implemented legacy Publish/History UI backed by broad content-wide Git actions, not a partial-set publishing workflow. No Stage F3 code changes have been made during this gap analysis.

## Stage F2 gap analysis

Gap analysis performed before Stage F2 code changes. The running Studio
Translate route at `http://127.0.0.1:3000/studio/translate` responded successfully.

### Requested-document check

| Document | Result |
|---|---|
| `STUDIO_SPEC.md` section 6 | Read. |
| `GOVERNANCE_SPEC.md` sections 2 and 7 | Read. |
| `docs/studio.md` | Read. |
| `docs/studio-status.md` | Read and updated for this analysis. |
| `docs/lug-notice-audit.md` | **Restored during gap analysis** from the user's description of Luganda fallback and guide verification notices; this is a behavior audit, not a source-of-truth copy catalog. |
| `content/translations/README.md` | Read. |

### Inventory

| Area | Exists now | Gap for Stage F2 |
|---|---|---|
| Status model | `lib/translation/types.ts` defines `machine`, `edited`, and `reviewed`; many scripts/runtime paths use `needsReview`; source hashes support freshness comparisons. | No complete shared explicit status model covering derived `missing` and `stale`; edited must be consistently not-reviewed across notices/readiness/KB/CSV/validators/schemas; English changes and reset fields need one consistent transition. |
| Reviewers | `content/REVIEWERS.json` has `dez-data` for `lug` and empty `nyn`/`ach`, matching the requested confirmation. Studio save checks language reviewer membership. | Translate UI and review queue need consistent handle/reviewer reasons and bulk review; only the legacy save route enforces this. |
| Glossary | `content/translations/glossary.json` exists with the seeded English terms and empty targets, and `lib/studio/translation.ts` has placeholder/protected checks. | No typed loader/schema validation, no Translate Glossary panel, no English-table term highlighting, and no glossary-preferred-term warning implementation. |
| Labels | `content/config/ui-key-labels.json` exists for the requested prefix labels. | Not yet the requested label object with rest-of-key plain-word fallback metadata or priority groups. Guide-title/section/item and metadata-row readable keys need implementation. |
| Translate screen | `/studio/translate` is a legacy key/slug/English/translation form with language, ready status, Sunbird call, save and mark-reviewed actions. | Missing scope dropdown (whole interface plus guide titles), status filter, priority toggle, search, row table/raw-key copy affordance, placeholder/protected highlighting and live drops, progress/per-row save/retry/auth-rate-limit handling, retranslations, selection bulk review, tabs, CSV, coverage and readiness detail. |
| Sunbird | Studio workflow calls `translateText` server-side and `SUNBIRD_API_TOKEN`/the Sunbird client is present. | Existing route is per text and lacks confirmed batch count, scope/filter selection, progress, per-row persistence, stop/continue/retry behavior and per-row retranslate. |
| Translation ready/override | Legacy language-ready API calculates reviewed totals and can write `translationReady`. | Required-string scope does not clearly use all interface + listed verified guides; override reason is kept in `.studio/translation-ready-overrides.json`, not recorded in `languages.json` as required. Blocked/missing UI and explicit override need a complete card. |
| CSV | Translation CLI export/import and Studio route groundwork exist. | Studio scope/language CSV UI, round-trip behavior, importer handle/status rules and broken-row rejection messaging need F2 integration. |
| Prepare for review | Studio navigation has Publish and legacy Translate has no prepare-review handoff. | Missing Publish deep link with scope preselection and prefilled review request parameters for the eventual F3 screen. |
| Review queue | `/studio/review` is a server component shell showing configured reviewer languages and placeholder text. | Missing My work/From contributors tabs, guide verification queue, translation groups/bulk approve/readable English-change view, unpublished changes, GitHub PR inventory/diffs/temporary-worktree checks/rate-limit handling and needs-review marking. |
| Status/docs | `docs/studio.md` describes Translate and Review at a high level; `docs/studio-status.md` records partial Translate and shell Review. | F2 status model, glossary, workflows, override data and review behavior are not fully documented. |
| Tests | Unit and E2E infrastructure exists, including axe and Studio test server support. | F2 status transitions, glossary/label/coverage/readiness/CSV/queue/PR grouping tests and required Playwright/axe flows are substantially absent or not implemented. |

### Preliminary baseline findings

- `content/translations/glossary.json` already exists and has empty Luganda,
  Runyankole and Acholi targets for seeded English terms.
- `content/config/ui-key-labels.json` already exists but is still a prefix map,
  not the requested priority-aware label metadata.
- The Luganda UI file is the only `content/translations/<lang>/ui.json` in
  this checkout; Runyankole and Acholi UI files are absent.
- The Translate and Review screens are legacy/partial implementations; there
  is no completed F2 table, coverage tab, or review queue.
- The requested `docs/lug-notice-audit.md` was absent and has now been restored
  as a behavior audit from the user's description; exact public strings remain
  governed by the project's UI copy sources.

No F2 product code or content file was changed for this gap analysis. The only
Stage F2 analysis edit is this status update.

## Stage F2 implementation checkpoint

The foundation and primary screens have been started, not the full requested
F2 delivered scope:

- Added shared effective status/English-freshness helpers and unit coverage.
- Added typed glossary loading/warnings and label priority metadata.
- Rebuilt the Translate route/screen around a row workflow with scope,
  language, status, search, inline save/review actions and batch Sunbird
  progress. This is still not full F2 (coverage/readiness/glossary/CSV details
  and complete batch error/retry behavior remain).
- Rebuilt Review as My work/From contributors with GitHub API PR summaries;
  temporary-worktree validation and complete readable local-ref diffs remain.
- The Luganda audit document was restored.

Final F2 verification, remaining workflow completion and commit are not
claimed until the requested checklist is implemented and passing.

## Stage F2 verification run (2026-12-20)

| Check | Result |
|---|---|
| `npm test` | Pass: 25 files, 149 tests. |
| `npm run lint` | Pass with 0 errors and the existing Studio layout `<head>` warning. |
| `npm run typecheck` | Pass. |
| `npm run validate:guides` | Pass: 5 guide files. |
| `npm run validate:translations` | Pass with an existing Luganda `apply-national-id.json: title` sourceHash warning. |
| `npm run verify:permissions -- --base origin/main --author dez-data` | Pass. |
| `npm run schema:check` | Pass. |
| `npm run build:kb` | Pass. |
| `npm run studio:e2e` | Pass: 11 tests. |
| `npm run verify:production` | Pass; production Studio isolation verification passed. |
| `npm run test:translation-protection` | Pass: 3 tests. |
| `npm run test:translation-prompts` | Pass: 6 tests. |

Git status contains only the F2 implementation/documentation changes plus the
allowed `content/config/ui-key-labels.json` change; no glossary or other
translation content change is present. Stage F2 remains **not complete** until
the full requested screen/workflow scope has replacement implementation and
tests, rather than the partial checkpoint; no commit or push is made.
