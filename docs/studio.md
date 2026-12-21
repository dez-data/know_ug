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
