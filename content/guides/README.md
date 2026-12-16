# Guide content

Each guide lives in a JSON file named for its kebab-case `slug`. The file contains guide metadata, `listed` (whether it appears publicly), `updatedOn` (an ISO date), five sections (`bring`, `fees`, `where`, `time`, `rejection`), and a `draft` with collected material, sources, conflicts, and notes. Unlisted guides are available to tooling only and are excluded from public pages and Crane. The “Source and last verified” section is derived from verified sections and is not stored.

Collect unchecked items and sources in `draft`. Review each item against its official source, paraphrase rather than copy source text, then promote reviewed content into the section’s `items`, `sources`, `lastVerified`, and `verifiedBy` fields. Only an official source can verify a section; never put unchecked content in `items`. Always record the source URL and access date.

Run `npm run validate:guides` after editing. Every guide must contain all five sections. A verified section needs at least one item, an official source, a valid non-future `lastVerified` date, a reviewer name, and a `reviewDueDate` later than `lastVerified`. An unverified section must have an empty `items` array and `reviewDueDate: null`. Unlisted guides may be entirely unverified.

The stored guide format is defined by [`schemas/guide.schema.json`](../../schemas/guide.schema.json). Imports follow [`schemas/import.schema.json`](../../schemas/import.schema.json); the fictional [`guides.example.json`](../import-example/guides.example.json) demonstrates that format. Run `npm run schema:check` to validate all stored guides and the example import.
