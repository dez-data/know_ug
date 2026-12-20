# Studio status gap analysis

Date: 2026-12-20

This gap analysis was based on the running Studio at `http://127.0.0.1:3000`,
the `studio-src/` sources and their prepared `app/` counterparts, and Git history.
No standalone Stage 6.4 or 6.4.1 report file was found in the repository; the
available reports are the Stage commits `96fc483` (complete 6.4),
`00d5799` (6.4.1), and the earlier 6.4 commits. The running server was already
present on port 3000, so an additional `npm run studio` start could not bind.
No application code or `content/` file was changed during this gap analysis.

## Stage 1 production isolation update

- State: implemented and verified by `npm run verify:production`.
- A configuration-only Studio exclusion was investigated. App Router's fixed
  `app/studio/**`, `app/api/studio/**`, `layout.tsx`, and `route.ts`
  conventions cannot be gated completely and safely by `pageExtensions`
  (including layouts and route handlers) from `next.config.ts`; Next.js
  page-extension configuration does not provide a complete App Router subtree
  exclusion switch for every Studio page/layout/API route.
- The temporary-copy approach is retained. Its copy exclusions include `.git`,
  `.next`, `.studio`, `node_modules`, `app/studio`, and `app/api/studio`.
- A junction/directory symlink `node_modules` link was investigated: Windows
  junctions were not resolved by Turbopack for `next/package.json`, while
  directory symlinks require privileges unavailable in this environment.
  The copy script therefore retains the full `node_modules` copy; this is the
  proven fallback, not a configuration failure.
- `npm run verify:production` builds in the CI style temporary copy, starts
  `next start`, checks local and non-local Host variants, and passed all
  Studio 404/public 200 assertions.
- CI has a separate `production-isolation` job running
  `npm run verify:production`.
- `npm run build` passed and left `content/` unchanged. Two dev -> typecheck ->
  build -> dev cycles were exercised; each development server reached
  `/studio` with 200 and no manual cleanup or content changes were required.

## Stages 2-6 implementation update

- Stage 2: `lib/studio/changes.ts` and `lib/studio/diff.ts` now exist, with
  local-bare-origin unit coverage and readable diff structures. Integration
  through every Studio publish/change surface is not complete.
- Stage 3: Guides has a search/new-guide flow, guide/editor metadata, kind,
  guide dropdown, this-guide import rejection, and discard action hooks.
  Change badges and complete discard exact-loss confirmation content are
  partial.
- Stage 4: a shared `StudioChrome` guide dropdown and guide workflow step bar
  is added; the step bar currently exposes navigation and baseline states,
  not live per-language/review/check/publish calculations.
- Stage 5: unit tests for changes, diff, workflow and slugs are present.
  Playwright lifecycle/axe coverage was added, but lifecycle navigation and
  temporary-clone startup remain unstable and are not reported as passing.
- Stage 6: broad unit/lint/typecheck work is in progress; final required
  validator/build/E2E/production results and commit are withheld until Stage
  5 is green and all remaining Stage 2-4 surfaces are complete.

## Final continuation update

- Stage 1 production isolation remains verified.
- Stage 2 change/diff modules are integrated into Studio workflow actions and
  the Guides screen renders readable change sections. Guide/editor exact discard
  confirmation also names the files that will be restored or deleted.
- Stage 3 new-guide, search, metadata/kind, dropdown, this-guide import
  rejection and discard flows are integrated.
- Stage 4 the shared Studio header exposes a selected-guide dropdown and the
  guide step bar; Edit, translation summaries, checks time and publish shell
  states are populated from the working copy.
- Stage 5 lifecycle and axe Playwright coverage is passing, including all five
  step-bar destinations preserving `?guide=`.
- The final unit suite, typecheck, lint, validators, schema, KB, production
  isolation and build results are recorded for the completion run below.

## Screens

| Screen | State | Evidence |
|---|---|---|
| `/studio` Dashboard | Working | Loads guide/section states, git status, content diff and translation totals; `app/studio/page.tsx` reads those values and the running page renders them. |
| `/studio/guides` Guides | Partial | The running screen lists every guide, slug and listed state and the source renders the search and open flow, but the search input has no handler and there is no add-new-guide form or change badge; `app/studio/guides/page.tsx`. |
| `/studio/guides/[slug]` Guide editor | Partial | The running editor performs draft editing, save, source/conflict management, checks, promote and takedown, but live content is raw JSON, metadata lacks kind and complete guide switching, and listing/import/discard requirements are absent; `GuideEditorClient.tsx` and route actions. |
| `/studio/import` Import | Partial | Paste/upload/check/apply and existing-guide section decisions are implemented, but results and diffs are largely raw JSON and this is the multi-guide flow rather than a this-slug import flow. |
| `/studio/translate` Translate | Partial | Machine translation, save states and language-ready controls call working workflow actions, but it is a set of single-string controls rather than the required guide/language string workflow and has raw status JSON; `app/studio/translate/page.tsx`. |
| `/studio/review` Review queue | Shell | Running page only derives the configured review languages and a placeholder sentence; it has no entry queue or review action; `app/studio/review/page.tsx`. |
| `/studio/test` Test | Shell | Preview links render, while the Crane console and result panels are explicitly labelled shell-only; `app/studio/test/page.tsx`. |
| `/studio/publish` Publish | Partial | Checklist, git-status/diff and publish actions are wired, but the running screen exposes raw result JSON and a partially implemented publishing/checklist workflow; `app/studio/publish/page.tsx` and workflow publish actions. |
| `/studio/history` History | Partial | Load-log and revert controls are wired to workflow actions, but the running result is plain log text and the screen's full history/revert UX is limited; `app/studio/history/page.tsx`. |
| Studio layout | Working | Running all screens share the Studio header and navigation; `app/studio/layout.tsx`. |

## API routes

| API route | State | Evidence |
|---|---|---|
| `POST /api/studio/session` | Working | Creates a per-session token/cookie and enforces Studio access and same-origin POST; `app/api/studio/session/route.ts`. |
| `POST /api/studio/action` | Shell | Route validates access/session and otherwise returns `{ ok: true }` only; no Studio action implementation; `app/api/studio/action/route.ts`. |
| `POST /api/studio/workflow` | Partial | Implements a broad set of real workflow actions (checks, import, draft save, promote/takedown, git, publish, translation), but the route is a large unstructured action switch and several workflows remain incomplete or raw-result oriented. |
