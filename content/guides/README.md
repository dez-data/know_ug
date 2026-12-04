# Guide content

Each guide lives in a JSON file named for its kebab-case `slug`. The file contains guide metadata, five sections (`bring`, `fees`, `where`, `time`, `rejection`), and a `draft` with collected material, sources, and conflicts. The “Source and last verified” section is derived from verified sections and is not stored.

Collect unchecked items and sources in `draft`. Review each item against its official source, paraphrase rather than copy source text, then promote reviewed content into the section’s `items`, `sources`, `lastVerified`, and `verifiedBy` fields. Only an official source can verify a section; never put unchecked content in `items`. Always record the source URL and access date.

Run `npm run validate:guides` after editing. A verified section needs at least one item, an official source, a valid non-future verification date, and a reviewer name. Unverified sections must keep `items` empty.
