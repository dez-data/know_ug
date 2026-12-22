# Requirements ledger

| ID | Requirement | Status | Evidence |
|---|---|---|---|
| A1 | Production isolation proven in a served build (verify:production) | Done | `npm run verify:production` passed and reported production Studio isolation verification. |
| A2 | Change and diff libraries used by every Studio screen | Partial | Shared change/diff libraries support guides and workflow surfaces; the publishing, history and other screens do not all consume the same complete inventory. |
| A3 | Guides screen: list, add new guide, edit, import into one guide, discard | Done | Running app/Studio E2E guide lifecycle test covers add, edit, import rejection, discard and step-bar links. |
| A4 | Guide step bar | Done | Guide editor and Studio chrome render and link the workflow step bar. |
| B1 | Translation status model (machine, edited, reviewed, missing, stale) used across the code | Partial | Shared status/freshness helpers exist, but not every translation surface consistently consumes the complete model. |
| B2 | Glossary data, panel and warnings | Done | Typed glossary loader and warning tests pass (11 R3 unit tests); the temporary-clone Translate workflow edits/saves glossary and sees warnings, and axe checks pass. |
| B3 | Translate screen: scope and language dropdowns, readable labels, filters, search, priority first | Done | R2 Translate screen has URL-backed scope/language controls, readable labels, status/search/priority controls and guide/UI rows; temporary-clone R2 Playwright workflow and axe checks pass. |
| B4 | Sunbird batch translation: confirm count, progress, resume, retry | Done | R2 batch runner confirms, reports progress/save-per-string, retains failures, stops auth/rate-limit errors and offers retry/re-run continuation; mocked temporary-clone workflow passes. |
| B5 | Inline editing with placeholder and protected-term checks | Done | R2 inline editing shows live protection warnings and server-side save checks block invalid edits/batch output; temporary-clone workflow passes. |
| B6 | Mark reviewed with reviewer permission | Done | R2 per-row and shown-row review actions enforce the configured handle against language reviewer lists and explain denied permission; temporary-clone reviewer coverage passes. |
| B7 | Page coverage | Done | The Translate Page coverage tab calculates fresh/edited/reviewed coverage and missing/stale rows, links to table rows, and shares notice/status fixtures; temporary-clone R3 workflow and axe pass. |
| B8 | Language readiness card and switch | Done | The Translate Readiness card reports required counts, blocks incomplete readiness, permits maintainer overrides with reason/date/handle recorded, and refuses non-maintainers; temporary-clone R3 workflow passes. |
| B9 | CSV export and import | Done | Current-scope/language CSV export/import is wired to the Translate screen; import applies reviewer status rules, validates and reports broken/rejected rows; temporary-clone R3 workflow passes. |
| B10 | Review queue: My work | Done | R4 queue builder, role-filtered guide/translation/change rows, grouped bulk translation approval and review screen E2E coverage; unit tests, the mocked temporary-clone Playwright/Axe spec and all 16 serialized Studio E2E tests pass. |
| B11 | Review queue: contributor pull requests | Done | R4 GitHub PR tab fetches open content PRs, groups files, reads PR refs/diffs, runs temporary-worktree checks and reports cleanup/failures; unit tests, the mocked temporary-clone Playwright/Axe spec and all 16 serialized Studio E2E tests pass. |
| C1 | Publish: list of changes with readable diff | Partial | Change inventory/diff libraries exist, while full publish selection/readable diff UX is incomplete. |
| C2 | Checks for the selection | Partial | Publish checklist foundations exist; complete selected-item checks are incomplete. |
| C3 | Publish directly to main (partial publish) | Not done | Legacy publish does not implement the requested partial-set direct-main workflow. |
| C4 | Publish by branch through a temporary worktree | Not done | Requested temporary-worktree partial branch publish is not complete. |
| C5 | Review request mode | Not done | No complete review-request publish mode. |
| C6 | Publish history with merge state | Not done | No complete publish ledger and merge-state workflow. |
| C7 | Update from GitHub | Not done | No complete update-from-GitHub workflow. |
| C8 | History list with change sizes | Partial | History log and revert foundations exist; change sizes/item-size list are incomplete. |
| C9 | Restore a version | Not done | Complete restore preview/apply workflow is not implemented. |
| C10 | Undo just one change | Not done | No complete conflict-safe single-change undo. |
| D1 | Preview and checks screen | Partial | Test/preview Studio route is present as a shell with Crane/check foundations. |
| D2 | Studio-only preview route for unlisted guides | Not done | No complete Studio-only unlisted-guide preview route evidenced. |
| D3 | End-to-end tests for every screen | Partial | Studio E2E coverage exists for major screens but not a complete every-screen F2/F3 workflow matrix. |
| D4 | Accessibility checks on every Studio page | Partial | Axe checks exist for dashboard and guide surfaces; not every Studio page has a complete axe check. |
| D5 | docs/studio.md complete | Partial | Studio documentation exists but is not complete for the full requested workflows. |
| P1 | Site status rules (demo bar, notices, ticket) | Partial | Demo/status notice components exist; the complete ruleset requires repository-evidence review and is not fully documented/verified. |
| P3 | English copy polish | Partial | Public copy has been updated where identified, but no complete repository-wide polish audit is evidenced. |
| P4 | Appearance conformance | Partial | Shared design tokens/layout are implemented; no complete 1200/390 before-and-after conformance evidence is recorded here. |
| P2 | Luganda tooling and pass | Partial | Luganda tooling and validators run, with the known apply-national-id sourceHash warning expected pending retranslation. |
