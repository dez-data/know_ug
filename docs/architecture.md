# Architecture

The site is a Next.js App Router application with TypeScript. Public routes are statically generated under `app/[lang]`; English uses unprefixed URLs and Luganda, Runyankole, and Acholi use `/lug`, `/nyn`, and `/ach`. The URL is the language source of truth.

Guide source files live in `content/guides/`. UI English strings live in `content/ui/en.json`; language files are read server-side and fall back to English when entries are missing, stale, or not ready. The static guide pages render only live, verified guide fields.

`npm run build:kb` creates ignored language knowledge-base files in `content/kb/` from verified guide material and fresh translations. Crane's route and model/provider boundaries are under `app/api/crane/` and `lib/crane/`; the browser mock is available for development. This stage does not add a Studio screen, a Crane model call, or deployment configuration.

Guide validation, translation validation, schema checks, permission checks, tests, and the production build run through npm scripts and GitHub Actions. CI has read-only repository permission and no project secrets.
