# Contributing

Anyone may propose a change by opening a pull request. Changes are reviewed and merged through pull requests on the protected `main` branch. Do not include personal data, secrets, or private questions sent to Crane.

## Guides

1. Add proposed facts and sources to the guide's `draft` section. Drafts are not displayed and are not used by Crane.
2. Cite official sources from the allowlist in `content/config/official-domains.json`; write facts in your own words and include the source access date.
3. Open a pull request and explain the proposed changes. Do not mark draft information verified.
4. A listed verifier checks the source, paraphrases, and verification details, then promotes approved material into live guide fields. CI checks the data and the author's permissions.

## Translations

Suggest edits in the relevant translation files or CSV workflow. Machine translations are not reviewed automatically. Only a reviewer listed for that language may mark an entry reviewed. English remains the fallback when a translation is missing, stale, or not ready.

## Code

Follow existing TypeScript and Next.js patterns. Add focused Vitest coverage for behavior changes, update directly related documentation, and run the relevant checks from the scripts table in [README.md](./README.md). Code changes must not add secrets or change public guide facts without following the guide path.

## Secret scanning

Run the same full-history Gitleaks scan used by CI locally:

```sh
gitleaks git --redact --config=.gitleaks.toml .
```

GitHub secret scanning and push protection are enabled for the repository.

## Pull requests

Use the pull request template. Disclose AI assistance. Keep changes scoped, describe tests, and request changes rather than rewriting shared history.
