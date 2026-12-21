# Luganda notice audit

This audit describes two notices that can appear when a visitor views Luganda
content.

## 1. Page/guide translation fallback notice

The top translation notice is intended to tell a Luganda visitor when localized
content is incomplete or unavailable and the page is showing English instead.
The current UI copy is:

- `This guide isn’t translated yet. Showing the English version.` for English
  fallback.
- A machine-translation notice for machine-only translations.

This notice should disappear once the applicable full page or guide is
translated for Luganda. In particular, a guide fallback notice should not
remain after all required guide content for that guide is available in Luganda
and can be served without falling back to English.

Translation-only notice behavior must follow the site's translation readiness
and freshness rules. Edited text is not reviewed, stale text is not served, and
missing or stale Luganda text must not be presented as complete localized
content. The notice may remain while English fallback or machine-only content
is actually being used.

## 2. Guide verification notice

A second dark/black notice can appear near the top of a guide when the guide or
some of its sections are not verified. This is separate from the translation
fallback notice:

- unverified guides show the unverified guide notice;
- partly verified guides show the partial verification notice;
- fully verified guides should not show this notice.

Once the guide has been verified, this black guide notice should disappear.
Verification status must not be inferred from translation status: a guide can
be translated and still need verification, or be verified and still need
fresh/reviewed translations.

## Expected transitions

| State | Translation fallback notice | Guide verification notice |
|---|---|---|
| Luganda missing/unavailable; English shown | Shown | As applicable |
| Luganda machine-only translation | Machine-translation notice may be shown | As applicable |
| Luganda complete and reviewed, guide unverified | Hidden | Shown |
| Luganda complete and reviewed, guide verified | Hidden | Hidden |

This document is an audit and expected-behavior record, not a replacement for
the public copy. Exact strings should continue to come from the project's UI
copy sources.
