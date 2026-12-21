# Luganda notice audit

Audit date: 2026-12-21. No Luganda content or Sunbird services were changed.

## Method

UI entries are fresh when their `sourceHash` matches the current English source.
Status is from `content/translations/lug/ui.json` and guide metadata files.
"Missing" means no entry; "stale" means the source hash differs. Protected-only
text (for example NIRA, URSB and "National ID") is not translatable and must not
trigger a notice. Machine and edited entries trigger the AI notice unless a
visible translatable string is missing or stale, in which case the missing/stale
notice takes priority.

## Route audit

The following are the strings observed to trigger the notices or be deliberately
excluded on the real Luganda routes.

### `/lug`

| Key | Condition/status |
|---|---|
| `hero.intro`, `hero.cta.guides`, `ticket.bar`, `ticket.footer`, `six.bring`, `six.where`, `six.rejection`, `six.source`, `six.bring.desc`, `six.where.desc`, `six.time.desc`, `six.rejection.desc`, `six.source.desc`, `guides.heading`, `guide.readTime`, `covers.heading`, `covers.copy`, `language.copy` | Machine, fresh; contributes to AI notice |
| `ticket.value.see` | Missing; if visible for a verified ticket row, contributes to missing notice |
| `nav.guides`, `nav.covers` | Machine, fresh; shared navigation can contribute to AI notice |
| `footer.disclaimer`, `footer.privacy` | Missing; shared footer text contributes to missing/stale notice |

Protected-only: `ticket.title` ("National ID"), shared brand names and agency names
such as NIRA/URSB. They are copied unchanged and do not trigger fallback.

### `/lug/guides`

| Key | Condition/status |
|---|---|
| `guides.index.title`, `guides.index.intro.allUnverified`, `status.unverified`, `status.partial`, `guide.readTime`, guide index status/metadata strings | Machine, fresh; contributes to AI notice |
| `guide.report.label`, `guide.report.help` | Missing where rendered; contributes to missing notice |

Guide metadata includes translated machine values and should be counted by
visible guide rows. `apply-national-id.title` is stale and triggers missing/stale
priority for that row.

### Listed guide pages

Common guide-page keys with machine/fresh statuses include
`status.unverified`, `status.partial`, `guide.prev`, `guide.next`, `guide.all`,
`guide.unverified.title`, `guide.unverified.body`, `guide.unverified.prep`,
`guide.partial.title`, `guide.partial.body`, and the six section headings.

Guide metadata audit:

| Guide | Trigger/status |
|---|---|
| `/lug/guides/apply-national-id` | `title`: stale machine; summary/category machine/fresh; agency protected/reviewed |
| `/lug/guides/apply-passport` | title reviewed/fresh; summary/category machine/fresh; agency protected/reviewed |
| `/lug/guides/register-business-name` | title reviewed/fresh; summary/category machine/fresh; agency protected/reviewed |
| `/lug/guides/prepare-office-visit` | title/summary/category machine/fresh; agency protected/reviewed |
| `/lug/guides/read-in-your-language` | title/summary/category machine/fresh; agency protected/reviewed |

### `/lug/privacy`

| Key | Condition/status |
|---|---|
| `privacy.title`, `privacy.p1`, `privacy.p2`, `privacy.p3`, `footer.disclaimer`, `footer.privacy` | Missing |

These missing strings take priority over AI and show the not-translated notice.
Protected-only brand and policy names, where copied unchanged, do not count.

### Luganda 404

| Key | Condition/status |
|---|---|
| `notfound.title`, `notfound.body` | Fresh reviewed |
| `notfound.action` | Machine, fresh; contributes to AI notice |

No stale or missing UI entry was found for the 404's three visible strings.

## No stale UI entries

The Luganda UI file has no stale UI entries at audit time; missing entries are
listed above. The National ID guide title is stale in its guide metadata file.
