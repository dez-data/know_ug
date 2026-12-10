# Translation workflow

Only reviewed translation text should ship publicly. Translation readiness is
controlled separately in `lib/languages.ts` and must be enabled only after
native-speaker review.

## Compare Sunbird engines

Edit `sample-keys.json` to choose the UI strings to compare. Preview the request
count without calling the API:

```sh
npm run translate:compare -- --lang lug
```

The default sample has 15 strings, so each comparison makes exactly 30 API
requests when confirmed: one `/tasks/translate` request and one
`/tasks/chat/completions` request per string. Add `--yes` to run it. The report
is written to `content/translations/compare/<lang>.md`; the comparison tool
never changes the language UI JSON. Re-running with a different prompt variant
adds its table to the report; re-running the same variant replaces only that
variant's table.

Engine B supports three prompt variants. Run one variant at a time; each run
repeats Engine A and uses 30 requests with the default sample:

```sh
npm run translate:compare -- --lang lug --prompt-variant documented --yes
npm run translate:compare -- --lang lug --prompt-variant glossary --yes
npm run translate:compare -- --lang lug --prompt-variant examples --yes
```

The glossary variant uses only filled terms from `glossary.json`. The examples
variant currently uses two documented Luganda examples and is Luganda-only.
Engine B uses the documented `sunflower-9b` chat model at temperature 0 with
streaming disabled.

## Translate content

Preview the work and planned API request count:

```sh
npm run translate -- --lang lug --dry-run
```

Check the Sunbird account plan and limits, configure `SUNBIRD_API_TOKEN` in
the ignored `.env.local`, then explicitly run the translation command:

```sh
npm run translate -- --lang lug --only ui --limit 5 --yes
```

To select chat completions and a prompt variant, pass `--engine chat` and
`--prompt-variant documented|glossary|examples`. Use `--overwrite-machine` to
replace existing machine entries; reviewed entries are never overwritten.
Always preview first, then confirm with `--yes`.

Export machine translations for review in a spreadsheet:

```sh
npm run translate:export -- --lang lug
```

The export is written to `content/translations/export/<lang>.csv`. By default
it includes machine or needs-review rows; use `--all` to include reviewed rows
too. Correct the `translation` column without changing `key` or `english`,
then import reviewed rows:

```sh
npm run translate:import -- --lang lug --file content/translations/export/lug.csv --reviewer "Name"
```

The importer checks protected terms, numbers, dates, and placeholders before
marking a row reviewed. Keep exports of unreviewed copy out of commits.
