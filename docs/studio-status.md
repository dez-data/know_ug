# Studio status

Last updated: 2026-12-20

This status reflects the running app and repository evidence. Gap analysis
found no standalone Stage 6.4 or 6.4.1 report file; the available evidence is
the Stage commits and running/coded Studio.

## Current completion

- Production temporary-copy isolation is implemented and the served
  `verify:production` check passes.
- Change detection, readable diffs, guide lifecycle, guide dropdown, step-bar,
  and temporary-clone lifecycle tests are implemented.
- Configuration-only Studio exclusion was investigated and the copy fallback
  remains necessary.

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
