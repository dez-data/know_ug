# Governance

## Roles

- **Contributors** may propose code, documentation, guide drafts, and translation suggestions.
- **Translation reviewers** may mark entries reviewed only for languages where their GitHub handle appears in `content/REVIEWERS.json`.
- **Verifiers** may verify, promote, or take down guide sections only when listed in `content/VERIFIERS.json`.
- **Maintainers** manage releases, repository settings, deployments, and the verifier and reviewer lists. The maintainer list is in `content/config/governance.json`.

## Becoming a verifier or reviewer

Maintainers invite verifiers after seeing a track record of accurate, well-sourced guide contributions and careful use of official sources. A verifier must check each live item, paraphrase source material, and record the source, date, GitHub handle, and review-due date.

Translation reviewers should be able to review the language they are assigned, and should demonstrate careful, clear corrections. Maintainers add reviewers to the appropriate language list. The project does not automatically grant reviewer or verifier permissions based on a pull request.

Only maintainers may change trust configuration. CI reads those permissions from the pull request's base branch so a proposed list change cannot grant rights to the same pull request.

## Decisions

Changes are proposed and discussed in issues and pull requests. Maintainers make final merge and release decisions, explain decisions in the relevant discussion, and preserve the git history. Trust-list changes require a maintainer. A verifier may take down a section promptly when it may be wrong; the reason belongs in section notes and the change is reviewed through a pull request.

If `requireSecondVerifier` is enabled in the governance configuration, a different verifier must approve under branch protection. The script prints a reminder but does not replace that GitHub review rule.
