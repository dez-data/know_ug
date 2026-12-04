# Translation workflow

Only reviewed translation text should ship publicly. Translation readiness is
controlled separately in `lib/languages.ts` and must be enabled only after
native-speaker review.

1. Preview the work and planned API request count:

   ```sh
   npm run translate -- --lang lug --dry-run
   ```

2. Check the Sunbird account plan and limits, configure
   `SUNBIRD_API_TOKEN` in the ignored `.env.local`, then explicitly run the
   translation command:

   ```sh
   npm run translate -- --lang lug --only ui --limit 5 --yes
   ```

3. Export machine translations for review in a spreadsheet:

   ```sh
   npm run translate:export -- --lang lug
   ```

   The export is written to `content/translations/export/<lang>.csv`. By
   default it includes machine or needs-review rows; use `--all` to include
   reviewed rows too.

4. Correct the `translation` column without changing `key` or `english`, then
   import the reviewed rows:

   ```sh
   npm run translate:import -- --lang lug --file content/translations/export/lug.csv --reviewer "Name"
   ```

The importer checks protected terms, numbers, dates, and placeholders before
marking a row reviewed. Keep exports of unreviewed copy out of commits.
