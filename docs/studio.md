# Studio

Studio is the local-only content workflow tool. It is not part of the production build.

## Start

Set `STUDIO_ENABLED=true` and `STUDIO_GITHUB_HANDLE` in `.env.local`, then run `npm run studio`. Studio opens at `http://127.0.0.1:3000/studio`. The command checks that the handle is configured and starts Next.js on IPv4 loopback.

## Workflows

### Import
Use the Import screen or the guide picker. Paste JSON or upload a file. Schema/live-field checks run before apply. New guides are created unlisted. Existing guides use per-section replace, merge, or skip decisions and separately approve metadata changes.

### Edit and verify
Open Guides, choose a guide and section, edit draft items and sources, resolve conflicts, add notes, and check items. Only a configured handle in `content/VERIFIERS.json` can promote or take down a section.

### Translate
Choose Interface text or a guide scope and a language. Filter and edit rows, request Sunbird translations, save human edits, and mark reviewed entries. Machine and edited entries are not reviewed.

The F2 Translate screen has scope, language, status and search controls, a
row table, inline edit/save actions, Sunbird batch and retry progress,
coverage/glossary tabs, and reviewer-handle checks. Glossary targets are
validated from `content/translations/glossary.json`; `edited` remains
human-changed, not reviewed.

#### R3 Translate screen tools

The Translate screen adds a Glossary panel, Page coverage tab, Language
readiness card and scope/language CSV actions. Glossary terms are highlighted
in English rows and filled targets emit non-blocking warnings when absent
from a translation. Page coverage uses the site's translation-status/notice
tracking and links missing or stale strings to their table rows. The readiness
card counts all interface strings and verified guide strings; only a configured
maintainer can change `translationReady`, and incomplete overrides require a
written reason that is recorded with date and handle in `languages.json`.
CSV export covers the current scope and language. CSV import rejects broken,
empty, duplicate or mismatched rows, imports valid rows as `edited` unless the
configured handle is a listed reviewer for the language, and reports accepted
and rejected counts.

R3 verification: `npx vitest run lib/glossary.test.ts lib/studio/page-coverage.test.ts lib/studio/readiness.test.ts lib/studio/csv.test.ts`
passes 11 tests. `npx playwright test tests/studio-e2e/translate-r3.spec.ts`
passes both the temporary-clone R3 workflow and new-panel axe checks.

#### R2 Translate screen core

The Translate screen supports URL-backed interface/guide scope and
Luganda/Runyankole/Acholi selection, status/search filters and priority
ordering. Rows show readable locations, English, raw keys, editable
translations and actions. Sunbird batch requests require confirmation,
report progress and save each completed string immediately; auth/rate-limit
stops retain completed work and expose retry/continue actions. Inline edits
and Sunbird output are checked for placeholders and protected terms.
Reviewed actions are enabled only for the configured handle when listed for
the selected language in `content/REVIEWERS.json`.

### Review
Review queue lists entries waiting for reviewers in languages assigned to the configured handle.

The F2 Review queue separates My work and From contributors. Contributor PR
summaries are read from the GitHub API for the repository in `origin`; optional
`STUDIO_GITHUB_TOKEN` authentication is supported. GitHub remains the approval
surface.

#### R4 Review queue

My work shows guide draft sections assigned to the configured verifier,
machine/edited translation groups for languages assigned to the configured
reviewer handle, and unpublished guide/settings changes. Translation groups
support reviewer-checked bulk approval and link to the Translate scope and
language. From contributors lists open pull requests that touch `content/`,
groups files by guide or setting, and reads a readable diff from the PR head ref.
It runs guides, translations and permissions checks in a temporary worktree,
always removes that worktree, and reports passed/failed results in plain
language. GitHub remains the approval surface. Set `STUDIO_GITHUB_TOKEN`
optionally for authenticated API requests and `STUDIO_GITHUB_API_URL` for a local
GitHub API mock; without a token public requests are used.

R4 verification: `npx vitest run lib/studio/review-queue.test.ts
lib/studio/contributor.test.ts` passes 5 tests. The mocked temporary-clone
Playwright and Axe spec `tests/studio-e2e/review-r4.spec.ts` passes both Review
tabs, reviewer/non-reviewer permissions, contributor diff/check output and the
screen Axe critical/serious violation check.
The serialized Studio Playwright suite passes all 16 tests. With
`STUDIO_GITHUB_HANDLE=dez-data`, `npm run check:all` completed with 176 unit
tests passing and all summary steps PASS or expected WARN (translation sourceHash,
Studio E2E Git/fixture warnings, and production verification warnings).

### Publish
Select changed items, review readable diffs and validation results, then publish a partial set through a temporary worktree. Publishing never pushes `main`.

### Check status
Dashboard shows guide states, Git status, and translation counts. History shows content commits and revert branches.

## Troubleshooting

- **Port 3000 is in use:** stop the existing server or set a free port and update the Studio command.
- **Studio is not available:** check `STUDIO_ENABLED=true`, loopback host, and `STUDIO_GITHUB_HANDLE`.
- **Stale Next.js generated types:** remove `.next`, restart development, and run typecheck/build. Next-generated route imports should not be committed in `next-env.d.ts`.
- **Git refuses publishing:** keep working-copy changes scoped, use a clean base, and do not force-push or push `main`.

## Roles

Verifiers promote/take down guide sections. Translation reviewers mark translations for their assigned language. Contributors can draft and prepare changes.
