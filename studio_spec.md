# Studio: content workflow and editor for know_uganda guides

Studio is the owner's tool for importing guide drafts, verifying them against official sources, updating them, translating and reviewing them, testing Crane, and publishing. It is built **local first**: it runs on the owner's computer, edits the repo's files, and publishes with a git push. A hosted version can come later (section 9).

Read together with `REBUILD_SPEC.md` (sections 7, 8, 10), `DESIGN_HANDOFF.md`, and `UX_COPY.md`.

---

## 1. Principles

1. **One source of truth.** Guides are JSON files in `content/guides/`. Git provides history, audit trail, and rollback.
2. **Nothing reaches visitors or Crane unless a human verified it against an official source.** Imports, research, scraped data and AI output all land in `draft`. Draft is never shown and never used by Crane.
3. **Updates never silently change live content.** Editing a verified section creates a draft revision. The live text stays until the revision is verified and promoted.
4. **Studio never publishes by itself.** It prepares a branch and a pull request. Publishing happens when the pull request is merged into the protected `main` branch. Production only deploys if the build's validators pass; if they fail, the old site stays live. See `GOVERNANCE_SPEC.md` for who may verify and merge.
5. **Every verification is traceable:** who, when, which sources, and a review-due date.
6. **No secrets in the browser.** Studio runs server-side on localhost and reads tokens from `.env.local`.

## 2. The path, end to end

| Step | Who | What happens | Where |
|---|---|---|---|
| 1. Collect | Claude (with the owner's research or an MCP) | Produces guide drafts in the import format below, with sources, access dates, and conflicts noted | Chat or file |
| 2. Import | Owner | Uploads or pastes the file. Studio validates it, shows a diff, and writes ONLY to `draft` (and optional metadata changes the owner approves) | Studio > Import |
| 3. Verify | Owner | Opens each official source, ticks each item as checked, edits wording, fixes sources, resolves conflicts, then promotes the section | Studio > Guide |
| 4. Translate | Owner (Studio runs Sunbird) | Translates new and changed verified text into Luganda, Runyankole and Acholi, shows requests first, needs confirmation | Studio > Translate |
| 5. Review translations | Native speakers | Export a CSV, correct it, import it back with their name. Studio marks entries reviewed | Studio > Translate |
| 6. Test | Owner | Previews pages in each language and tries questions in the Crane console against the working copy; runs the evaluation set | Studio > Test |
| 7. Publish | Verifier and maintainer | Studio runs all checks, shows the diff, commits only content files to a new branch, pushes it, and gives a link to open the pull request. After CI passes and review, the PR is merged and Vercel deploys in about 1 to 3 minutes | Studio > Publish, then GitHub |
| 8. Maintain | Owner | Dashboard shows sections due for re-verification, corrections can be made as new draft revisions, and a section can be taken down immediately | Studio > Dashboard |

## 3. States

**Section states**
| State | Meaning | Visitors and Crane see |
|---|---|---|
| empty | No items, no draft | "Confirm at the office" |
| draft | Draft items exist, not verified | "Confirm at the office" |
| verified | Live items with official source, date, verifier, review-due date | The items |
| verified + revision | Live items, plus a draft revision waiting for verification | The live items (unchanged) |
| due | Verified, but past its review-due date | The live items (Studio flags it; see section 8 for the public policy) |
| taken down | Owner withdrew it. Items moved back to draft with a note | "Confirm at the office" |

**Guide states** are derived: verified (all five sections verified), partly verified, unverified. A guide also has `listed` (true or false). New imported guides start `listed: false` so they do not appear on the site until the owner lists them.

**Translation states** per language and string: missing, machine, reviewed, stale. Stale means the English changed after the translation was made. A stale translation is never served.

## 4. Data changes (migration for existing guide files)

Add to every guide file: `listed` (boolean, existing five guides start `true`), `updatedOn` (ISO date). Add to every section: `reviewDueDate` (ISO date or null). `draft.sections.<key>` keeps `items`, `sources`, `conflicts`, plus optional `notes` (string).

Validator additions: a verified section requires `reviewDueDate`; `reviewDueDate` must be after `lastVerified`; unlisted guides may be unverified; listed guides need all five sections present.

## 5. Import format (what Claude produces; what Studio accepts)

Studio also generates `schemas/guide.schema.json` (JSON Schema) and `content/import-example/guides.example.json` so research can be written to match.

```json
{
  "schemaVersion": 1,
  "guides": [
    {
      "slug": "apply-national-id",
      "kind": "process",
      "title": "Apply for a National ID",
      "agency": "NIRA",
      "category": "Identity",
      "summary": "What to bring, what it costs and where to go to apply for a National ID with NIRA.",
      "readMinutes": 4,
      "draft": {
        "collectedOn": "2026-12-13",
        "sections": {
          "bring": { "items": [], "sources": [], "conflicts": [], "notes": "" },
          "fees": { "items": [], "sources": [], "conflicts": [], "notes": "" },
          "where": { "items": [], "sources": [], "conflicts": [], "notes": "" },
          "time": { "items": [], "sources": [], "conflicts": [], "notes": "" },
          "rejection": { "items": [], "sources": [], "conflicts": [], "notes": "" }
        }
      }
    }
  ]
}
```

Source entries: `{ "label", "url" (https), "type": "official" | "secondary", "accessed": "YYYY-MM-DD" }`.

**Import rules**
- Accept a single file under 1 MB. Reject anything that fails the schema, with a clear message per problem.
- **Strip and warn** if the file contains live fields (`sections`, `status: verified`, `lastVerified`, `verifiedBy`). Imports can never create verified content.
- New slug: create the guide as `listed: false`, all sections unverified and empty, draft from the file.
- Existing slug: show a per-section diff (current draft vs imported draft) and let the owner choose replace, merge, or skip for each section. Show metadata changes (title, agency, category, summary, readMinutes) separately for approval.
- Strip tracking parameters (utm_*) from source URLs.

## 6. Screens

All screens: desktop-first, plain and accessible, using `tokens.css` and the site fonts. Not for public use, so no decoration.

**Dashboard.** Table of guides by five sections, with a state chip per cell. Columns also show listed or unlisted, review-due indicator, and per-language translation counts (reviewed, machine, stale, missing). Top bar: validation status (pass or the failing message), git status (uncommitted changes, commits ahead), the Publish button (disabled while invalid).

**Import.** Drop zone and paste box, schema check results, diff, and apply.

**Guide editor.** One guide, five section tabs, plus guide metadata and the `listed` switch.
- Left: LIVE content (read-only) with source and verification details.
- Right: DRAFT content, editable: add, edit, delete, reorder items; manage sources (label, url, type, accessed); see and resolve conflicts; notes.
- Each draft item has a "checked against source" checkbox. These checks are saved in the gitignored local file `.studio/checks.json` and reset when the item text changes.
- **Verify and promote** is enabled only when: every draft item is checked, at least one source has type `official` (and its host is on `content/config/official-domains.json`), the configured GitHub handle (`STUDIO_GITHUB_HANDLE`) is listed in `content/VERIFIERS.json`, and a review-due date is chosen (default 90 days from today). Confirming it: moves draft items to `items`, sets status `verified`, `lastVerified` to today, `verifiedBy` (the GitHub handle), `reviewDueDate`, clears that draft section, updates `updatedOn`, and marks that section's translations stale. It then offers "Translate now".
- **Take down** (per section): moves live items back to draft with a required reason in `notes`, sets the section unverified, and offers to publish immediately.

**Translate.** Per guide and language: counts of fresh, stale, missing, machine, reviewed. "Translate stale and missing" shows the number of Sunbird requests and needs confirmation; progress is shown and work is saved after each string. Side-by-side English and translation with inline edit and "mark reviewed" (reviewer name required). CSV export and import for native speakers (uses the existing scripts). A language's `translationReady` switch (stored in `content/config/languages.json`) turns on only if every UI string and every verified guide string for that language is reviewed; otherwise Studio blocks it, with an explicit override that requires a written reason and is recorded.

**Test.** (a) Preview: opens the local site pages for the guide in each language. (b) Crane console: rebuilds the knowledge base from the working copy, lets the owner ask questions in any language, and shows the retrieved chunks, the model's raw JSON, the grounding check result, and the final reply. (c) Runs the evaluation set against the working copy (shows call count, needs confirmation).

**Publish.** Checklist, each automatic: validate:guides (including the official-domain rule), validate:translations (no stale verified text), verify-permissions against the configured handle, build:kb, production build succeeds, optional evaluation thresholds. Shows `git diff --stat` for `content/` only and an editable commit message (default generated, for example "Verify apply-national-id: bring, fees (@handle, 2026-12-13)"). The button is **"Create branch and push"**: it creates a branch named `content/<slug>-<date>`, commits only `content/`, pushes the branch, and shows a link to open the pull request on GitHub. It never pushes to `main`. After the merge, the screen links to the production site and to per-language pages to check.

**Contributor mode.** A person whose handle is not in `VERIFIERS.json` can use Studio to import and edit drafts, manage sources, and prepare a pull request from their fork. "Verify and promote" and "Take down" are disabled for them, with a message explaining why. Translating needs a Sunbird key and is disabled without one.

**History.** Git log for `content/` with author, date, and message. "Revert this change" creates a revert commit (never rewrites history) and offers to publish it.

## 7. Technical rules

- **Local only.** Studio routes live under `app/studio/` and `app/api/studio/`. They work only when `STUDIO_ENABLED=true`, `NODE_ENV` is not production, and the request host is `localhost` or `127.0.0.1`. The production build must contain NO Studio routes or code (verify in the build output). Studio code must not be imported by any public page.
- **File writes:** only inside `content/` and `.studio/`, using an allowlist of paths, validated slugs (kebab-case), atomic writes (temp file then rename), and a timestamped backup in `.studio/backups/` before each write. Never write outside the repo.
- **Git:** run fixed commands with `child_process.execFile` (no shell), restricted to: status, diff (stat), checkout -b (new branch named `content/<slug>-<date>` only), add (`content/` only), commit (message passed as an argument), push -u origin <that branch>, log, revert. Never push to `main`, never force push. Refuse if the working tree contains changes outside `content/` unless the owner explicitly confirms. Never print a remote URL that contains credentials.
- **Validation shared with the build:** reuse `validate-guides` and `validate-translations` as libraries, so Studio and the build can never disagree.
- **Secrets:** `SUNBIRD_API_TOKEN` and any model keys are read server-side from `.env.local`; never sent to the browser or logged.
- **CSRF and abuse:** state-changing Studio routes accept only same-origin POST requests from localhost with a per-session token.
- **Audit:** git history is the audit trail. Verification details are in the guide JSON. Taking down a section requires a reason.

## 8. Maintenance policy

- Default review interval: 90 days from verification. Studio shows "due in N days" and "overdue".
- Public policy (decided): sections stay live after their review date. The **last verified date is always shown** on the guide page and in Crane's source row. Studio and CI flag overdue sections. There is no automatic downgrade.
- Corrections: create a draft revision, verify, promote, translate, publish. For urgent errors: take down first, then fix.
- Monthly routine: check due sections, re-open official sources, and re-run the evaluation set if the model or prompts changed.

## 9. Hosted Studio (later, not part of this stage)

Same screens, running at a protected URL, using the GitHub API instead of the file system and git commands. Needs: login with an allowlist of GitHub accounts, a fine-grained token limited to this repository, edits made on a branch with Vercel preview deployments, publishing by merging a pull request, and branch protection that requires the validation checks to pass. Reviewers for translations could get a limited role. Build it when someone besides the owner needs access, or the owner needs to publish from a phone.

## 10. Publishing flow, and what "live" means

1. Studio pushes a `content/...` branch and the verifier opens a pull request.
2. CI runs the validators and `verify-permissions`. Vercel builds a preview where available.
3. After review (and a second verifier if `requireSecondVerifier` is on), the PR is merged into `main`.
4. Vercel builds `main`. The build runs `validate:guides`, `validate:translations`, and `build:kb`, then `next build`. If anything fails, the build fails and the previous version stays live.
5. On success the new static pages and knowledge base go live, usually within 1 to 3 minutes. Pages are static, so no cache invalidation is needed.
6. Crane reads the knowledge base bundled with that deployment, so Crane and the pages always agree.
7. Rollback: revert the commit (Studio History creates the revert branch) or use Vercel's instant rollback to the previous deployment.
8. Emergency takedown: any verifier can open a takedown PR and a maintainer or verifier can merge it immediately.

## 11. Open source mode

Studio and the repository are used by several people. The roles, licences, CI rules and checklists are in `GOVERNANCE_SPEC.md`. In short: anyone can propose drafts; only people in `content/VERIFIERS.json` can verify; only official-domain sources can verify; and CI enforces both.