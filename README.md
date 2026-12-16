# know_uganda

know_uganda is an open source guides site that helps people in Uganda prepare for government-office visits: what to bring, what it costs, and where to go. The site supports English, Luganda, Runyankole, and Acholi. Crane is the site's guide-grounded assistant.

## Status and disclaimer

This is an independent open source project. It is not a government service and is not affiliated with any agency. Guide information may change; confirm details at the office. Guide sections are shown only after a verifier checks them against an allowed official source. Unverified sections remain empty.

## Quick start

Requirements: Node.js 22.x and npm. No API key or `.env.local` file is needed to run the site or use Crane's mock mode.

```powershell
npm ci
$env:NEXT_PUBLIC_CRANE_MOCK = "true"
npm run dev
```

In macOS or Linux shells:

```sh
npm ci
NEXT_PUBLIC_CRANE_MOCK=true npm run dev
```

Open `http://localhost:3000`. The development script builds the ignored knowledge-base files before starting Next.js. Translation provider scripts require a maintainer-provided Sunbird token; do not put one in source control.

## Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Build the local knowledge base and start the development site |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run the TypeScript check |
| `npm test` | Run Vitest tests (including the knowledge-base pretest) |
| `npm run validate:guides` | Validate guide data and official source domains |
| `npm run validate:translations` | Validate translation files |
| `npm run schema:check` | Check guide and import-example JSON schemas |
| `npm run build:kb` | Build ignored, derived knowledge-base files |
| `npm run build` | Run validators and create a production build; no environment variables required |
| `npm run verify:permissions -- --base origin/main --author <handle>` | Check a proposed change against base-branch trust rules |

## Contributing

Anyone can suggest guides, translations, or code changes. New or changed guide information belongs in `draft` until a listed verifier checks it against an allowed official source and promotes it. Draft content is never displayed and is never used by Crane. See [CONTRIBUTING.md](./CONTRIBUTING.md) and [GOVERNANCE.md](./GOVERNANCE.md).

## Licences

Code is licensed under the MIT License in [LICENSE](./LICENSE). Guides, translations, and UI copy are licensed under CC BY 4.0; see [LICENSE-CONTENT.md](./LICENSE-CONTENT.md). The fonts have their own SIL Open Font Licences in [licenses/](./licenses/). Third-party notices are in [NOTICE](./NOTICE).