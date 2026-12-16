# Open source model for know_uganda: roles, rules, licensing and CI

know_uganda will be open source so developers can improve the code and contributors can propose guides and translations. The danger of an open project that publishes government information is that someone adds a wrong fee, a scam link, or a fake office. This spec keeps the project open **and** trustworthy: anyone can propose; only named verifiers can make something "verified"; and automated checks enforce it.

Read with `STUDIO_SPEC.md` and `REBUILD_SPEC.md`. Nothing here is legal advice; the owner should confirm licence choices.

---

## 1. Principles

1. **Open to propose, restricted to verify.** Anyone can open a pull request. Only people listed in `content/VERIFIERS.json` can change live guide content or mark it verified.
2. **Official sources only for verification.** "Official" is a fixed allowlist of domains, not a label a contributor can choose.
3. **Paraphrase, cite, date.** Guides state facts in plain words with a source link and an access date. No copied text.
4. **Everything is reviewable and reversible.** Changes happen through pull requests on a protected main branch; history is the audit trail.
5. **Verified means verified here.** A fork can reuse the code and guides, but it must not claim this project verified its content.
6. **No secrets, no personal data.** Contributors can run the whole site with no API keys. Guides and Crane never store personal data.

## 2. Roles

| Role | Who | Can do |
|---|---|---|
| Contributor | Anyone | Open issues and PRs: code, docs, English guide drafts (in `draft`), translation suggestions |
| Translation reviewer | People listed per language in `content/REVIEWERS.json` | Mark translations in their language as reviewed |
| Verifier | GitHub handles listed in `content/VERIFIERS.json` | Verify and promote guide sections, take sections down, merge guide PRs |
| Maintainer | Owner and trusted co-maintainers | Merge code PRs, manage releases, deployment, secrets, branch protection, and the verifier and reviewer lists |

The owner is the first maintainer and the first verifier. Becoming a verifier is by maintainer invitation after a track record of accurate, well-sourced contributions (criteria in `GOVERNANCE.md`). The lists are changed only by maintainers.

## 3. Licensing (recommendation)

| Part | Recommended licence | Why |
|---|---|---|
| Code | MIT (or Apache-2.0 for an explicit patent grant) | Easy for developers and organisations to adopt |
| Guides, translations, UI copy | Creative Commons Attribution 4.0 (CC BY 4.0) | Lets others reuse the guides with credit to "know_uganda contributors" and the original source links |
| Fonts (Archivo, Atkinson Hyperlegible Next) | Their own open font licences | List them in `NOTICE` and keep their licence files |

Alternatives to weigh: **AGPL-3.0** for the code if you want modified hosted versions to share their changes; **CC BY-SA 4.0** for content if you want adaptations to stay open. Trade-off: stricter licences discourage some adopters.

Also add:
- `NOTICE`: third-party licences and attributions.
- A short **brand policy** (`TRADEMARKS.md`): the name know_uganda, the logo and "Crane" may be used to refer to this project, but forks must not present themselves as the official project or as verified by it.
- A **disclaimer** in the README and site footer: not a government service, not affiliated with any agency, information may change, confirm at the office.
- Check each government source's terms of use. Paraphrasing facts with attribution is the safe default; do not copy documents or forms.

## 4. Repository files

```
README.md                 what it is, status, how to run with no secrets, how to contribute
CONTRIBUTING.md           three paths: guides, translations, code
CODE_OF_CONDUCT.md        Contributor Covenant
SECURITY.md               how to report vulnerabilities privately, and content-integrity reports
GOVERNANCE.md             roles, decisions, how to become a verifier or reviewer
LICENSE                   code licence
LICENSE-CONTENT.md        content licence (CC BY 4.0) and attribution wording
NOTICE                    fonts and third-party notices
TRADEMARKS.md             name, logo and Crane usage
.env.example              every variable with an empty value and a comment; no real values
docs/architecture.md      how the site, knowledge base and Crane fit together
docs/source-policy.md     what counts as official, paraphrasing, scraping rules
docs/verification-policy.md   criteria, review dates, takedowns, corrections
docs/translation-policy.md    machine versus reviewed, who may review
docs/ai-policy.md         rules for AI-assisted contributions
.github/workflows/ci.yml  checks on every PR
.github/CODEOWNERS        who must review which paths
.github/ISSUE_TEMPLATE/  guide correction, new guide request, translation issue, bug, feature
.github/PULL_REQUEST_TEMPLATE.md   checklist
.github/dependabot.yml    dependency updates
content/VERIFIERS.json    GitHub handles allowed to verify
content/REVIEWERS.json    GitHub handles allowed to review each language
content/config/official-domains.json   allowlist of official source domains
content/config/governance.json   settings such as requireSecondVerifier
```

## 5. Source policy

- **Official** sources are on `content/config/official-domains.json`: Ugandan government domains such as `go.ug` subdomains for the agency involved, plus any specific exception a maintainer adds with a recorded reason. The validator rejects a source labelled `official` whose host is not on the list.
- **Secondary** sources (news, blogs, private agents, social media, AI summaries) can support a draft and explain conflicts. They can never make a section verified.
- Every source records label, URL, type, and the date it was accessed. Prefer a stable page; for documents, also save an archive link where possible.
- Items are plain text in the project's voice. No contributor-supplied links, phone numbers or payment instructions inside items unless they come from an official source cited on the section.
- **Scraping:** respect each site's robots.txt and terms, use a clear user agent, go slowly, and cache. If a site blocks automated access, copy the relevant text by hand instead. Never bypass access controls.
- **No personal data** in guides, issues, PRs, or examples.

## 6. Verification policy

A section is verified only when all are true:
1. Each item is supported by an official source cited on the section.
2. A verifier compared each item with the source, and the item is in plain words, not copied.
3. The verifier's GitHub handle, the date, and a review-due date (default 90 days) are recorded.
4. If `requireSecondVerifier` is on in `content/config/governance.json`, a different verifier approved the PR. Turn this on as soon as there are two or more verifiers.

Public display decision (owner): sections stay live after their review date, and the **last verified date is always shown** on the guide page and in Crane's source row. Studio and CI flag sections that are overdue. No automatic downgrade.

**Corrections:** anyone can report a mistake (the guide page links to a correction report). A verifier checks it against the official source, then fixes it, or takes the section down first if it is likely wrong. **Takedown** by any verifier is immediate; the PR can be merged without waiting for a second review, and the reason is recorded in the section's notes.

## 7. Translation policy

- Machine translations are labelled and never marked reviewed automatically.
- Only people on `content/REVIEWERS.json` for that language can mark text reviewed (`reviewedBy` is their GitHub handle).
- A language is "ready" (public, indexable) only when all its UI strings and all verified guide strings are reviewed. Only maintainers can switch this.
- Contributors without a Sunbird account can still improve translations by editing the CSV or JSON by hand. Running the machine translation needs a maintainer's key.

## 8. Continuous integration (GitHub Actions, no secrets required)

Every PR runs: lint, TypeScript check, unit tests, `validate:guides`, `validate:translations`, `build:kb`, production build, and a secret scan.

**`verify-permissions` check** (script in `scripts/`), defence in depth on top of CODEOWNERS and branch protection:
- Compare the PR with the base branch at the field level for `content/guides/*.json`.
- If a live field changed (`sections.*.items`, `status`, `lastVerified`, `verifiedBy`, `reviewDueDate`, `listed`), the PR author must be in `VERIFIERS.json`, or the check fails.
- If `draft` or metadata only changed, any contributor is fine.
- If a translation entry changed to `reviewed`, the author must be on the list for that language.
- If `VERIFIERS.json`, `REVIEWERS.json`, `official-domains.json` or `governance.json` changed, the author must be a maintainer (listed in a `MAINTAINERS` field in `governance.json`).
- Official-domain check: every source with type `official` must be on the allowlist.
- The checks run on the PR's code but must read the permission lists from the **base branch**, so a PR cannot grant itself rights.

**Branch protection on `main`:** require pull requests, required status checks, review from code owners, no force pushes, linear history optional. Maintainers who are repository admins may bypass only for emergency takedowns, with the reason recorded.

**CODEOWNERS:** `/content/guides/` and `/content/VERIFIERS.json`, `/content/config/` owned by verifiers/maintainers; each `/content/translations/<lang>/` owned by that language's reviewers; `/lib/crane/`, `/scripts/` and `.github/` owned by maintainers.

## 9. How a contribution flows

- **New guide or update:** import or write the draft (with Studio or by hand), open a PR, a verifier checks it against the official source and promotes it (or the verifier makes the PR), CI passes, a maintainer or second verifier merges, Vercel deploys.
- **Translation:** reviewers edit their language files or CSV, import, open a PR; CODEOWNERS routes it to the language reviewers.
- **Code feature:** normal PR with tests and docs; maintainers review.
- **Preview:** Vercel creates a preview deployment per PR branch where available. Previews of PRs from forks may need maintainer approval.

## 10. Safety rules for contributions

- **AI policy:** AI-assisted code is allowed if the contributor understands and tests it. AI-written or scraped facts are never accepted as verified; they may be submitted only as drafts with official sources. Contributors disclose AI help in the PR template.
- **Contributor trust:** first-time contributors' workflows need a maintainer's approval to run.
- **Crane:** the system prompt, grounding check, and evaluation set are public. Provider keys are never in the repo. Development works in mock mode with no keys.
- **Privacy:** Crane does not store messages; logs hold only outcome codes. State this on a privacy page linked in the footer.

## 11. Before the repository is promoted as open source (checklist)

The repository is already public, so do these first:
1. **Secret scan the full history** (for example with Gitleaks) and enable GitHub secret scanning and push protection. If a key was ever committed, revoke it, do not just delete the file.
2. **Rotate the Sunbird key** after the scan, because it has been used on a public project.
3. **Remove third-party code and assets:** do not keep the saved Framer HTML in the repo (it contains Framer-generated markup and scripts). Keep only your own design references, or move the saved HTML out of version control.
4. **Check the hackathon files** (`legacy-hackathon/`) and `PROJECT_SPEC.md`: keep them if they are yours and harmless, or move to a branch.
5. Confirm `.env*`, `.studio/`, `content/kb/` are ignored and `.env.example` exists.
6. Add licences, README, and the files in section 4.
7. Turn on branch protection and required checks.
8. Set the list of verifiers and official domains.
9. Add the disclaimer to the site footer and a privacy page.