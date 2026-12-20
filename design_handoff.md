# Handoff Spec: know_uganda (shared layout, home page, Crane page)

How to read this: **Exact** values were extracted from the original Framer design. **Derived** values were measured from the screenshots and should be checked against `/design-reference/`. Where Framer was desktop-only, the responsive rules below are new design decisions, and each says why.

---

## Overview

know_uganda is a guides site that tells people what to bring, what it costs, and where to go before visiting a government office, in English, Luganda, Runyankole, or Acholi. Crane is an assistant on `/ask` that answers only from the guides. Users are mostly on phones with limited data. The design is the "visit slip": black and yellow signage with the Uganda flag as palette. Principles are in `DESIGN_DIRECTION.md`; strings are in `UX_COPY.md`.

---

## Layout

- **Container:** `--container-max` 1104px, centered. Page gutter `--gutter` 48px on desktop (Exact).
- **Sections** are full-width bands. Content inside is capped at the container width.
- **Base unit:** 4px. Use the spacing tokens below, not raw numbers.

| Section | Background | Vertical padding (top / bottom) | Horizontal | Source |
|---|---|---|---|---|
| Demo bar | black | 10px | 24px | Exact |
| Navigation | white, 2px black bottom border | 14px (inside container) | 48px | Exact |
| Hero ("Opening") | yellow | 72px / 88px | 48px | Exact |
| Guides | white | about 88px / 96px | 48px | Derived |
| Six things ("What Guides Cover") | black | 88px / 96px | 48px | Exact |
| Language | white | 88px / 104px | 48px | Exact |
| Footer | black | 72px / 40px | 48px | Exact |

**Internal gaps (Exact):** hero columns 72px; hero text stack 32px; hero buttons 12px; guides heading to list 40px; guide row column gap 40px; six-things columns 72px; language columns 72px; language intro stack 20px; language tile grid 16px; footer content stack 56px.

---

## Design Tokens Used

Paste into `app/tokens.css` and use the variables everywhere. Never hardcode hex values in components.

```css
:root {
  /* color */
  --color-black: #000000;
  --color-white: #ffffff;
  --color-yellow: #fcdc04;
  --color-yellow-pale: #fff4a6;      /* disabled yellow */
  --color-yellow-pressed: #e5c503;
  --color-red: #d90000;
  --color-red-pressed: #a80000;
  --color-wash: #f4f4f4;
  --color-text-secondary: rgba(0, 0, 0, 0.68);              /* #000000AD */
  --color-text-on-dark-secondary: rgba(255, 255, 255, 0.74); /* #FFFFFFBD */
  --color-rule-dashed: rgba(0, 0, 0, 0.35);                  /* ticket dashes, #00000059 */
  --color-rule-on-dark: rgba(255, 255, 255, 0.2);            /* footer divider, derived */

  /* type */
  --font-heading: "Archivo", "Archivo Variable", system-ui, sans-serif;
  --font-body: "Atkinson Hyperlegible Next", system-ui, sans-serif;

  /* shape */
  --border-width: 2px;
  --radius-md: 4px;
  --radius-sm: 3px;                  /* checkboxes */

  /* spacing (4px base) */
  --space-1: 4px;  --space-2: 8px;   --space-3: 12px; --space-4: 16px;
  --space-5: 20px; --space-6: 24px;  --space-8: 32px; --space-10: 40px;
  --space-12: 48px; --space-14: 56px; --space-18: 72px; --space-22: 88px;

  /* layout */
  --container-max: 1104px;
  --gutter: 48px;
  --tap-min: 44px;
}
@media (max-width: 959px) { :root { --gutter: 32px; } }
@media (max-width: 639px) { :root { --gutter: 20px; } }
```

**Typography tokens**

| Token | Family | Size / line-height / tracking | Weight | Source |
|---|---|---|---|---|
| `display-xl` hero H1 | Archivo | about 128px / about 1.04 / -0.02em | heavy (start at 800, compare to screenshot) | Derived |
| `display-footer` footer slogan | Archivo | 72px / 0.95 / -0.02em | heavy | Exact |
| `display-l` guides heading | Archivo | 56px / 1.02 / -0.02em | heavy | Exact |
| `heading-l` six-things and language headings | Archivo | 44px / 1.02 / -0.02em | heavy | Exact |
| `heading-m` guide title, ticket title | Archivo | about 36px / about 1.05 / -0.02em | heavy | Derived |
| `tile` language tile label | Archivo | 28px / 1.0 / -0.01em | heavy | Exact |
| `term` six-things term | Archivo | 22px / 1.2 / -0.01em | 700 | Exact |
| `brand` wordmark | Archivo | 24px / 1.1 / -0.015em | heavy | Exact |
| `body-lg` hero intro | Atkinson | about 20px / about 1.7 | 400 | Derived |
| `body` general | Atkinson | 17px / 1.5 | 400 | Exact (17px) |
| `ui-label` ticket item, guide agency, language warning | Atkinson | 17px / 1.3 to 1.35 | 700 | Exact |
| `ui-button` Ask Crane label | Atkinson | 16px / 1.2 | 700 | Exact |
| `ui-button-lg` Find your guide label | Atkinson | 18px / 1.2 | 600 | Exact |
| `ui-small` ticket status ("Confirm at the office") | Atkinson | 14px / 1.35 | 600 | Exact |
| `meta` read time, category, footer text | Atkinson | about 14px to 15px | 400 to 700 | Derived |

Note on weight: the Framer CSS reports weight 400 on the Archivo text styles but the pages render extra heavy. Use a heavy weight (800) and match the screenshot, then adjust.

Load both families with `next/font` (self-hosted). Use `font-display: swap` with a metric-adjusted fallback so text appears at once without layout shift.

**Fluid sizes for phones (new)**
- `display-xl`: `clamp(44px, 10.6vw, 128px)`. `display-footer`: `clamp(40px, 6vw, 72px)`.
- `display-l`: `clamp(34px, 5vw, 56px)`. `heading-l`: `clamp(30px, 4vw, 44px)`. `heading-m`: `clamp(26px, 3vw, 36px)`.
- Why: translated headings run longer than English, and 128px does not fit a 390px screen. Fluid sizes keep the same proportions without breakpoints for type.

---

## Components

| Component | Variant | Props | Notes |
|---|---|---|---|
| `DemoBar` | default | `text` | Black, white text centered, padding 10px 24px. Shown only while no listed guide has a verified section (see `REBUILD_SPEC.md` site status rules). |
| `SkipLink` | default | none | First focusable element. Visible only on focus. |
| `Nav` | desktop, mobile | `lang`, `current` | Border-bottom 2px black. See nav section. |
| `Brand` | default | none | 36px yellow square (2px black border, radius 4px) with bold "k", then wordmark. |
| `AskCraneButton` | nav | none | Yellow, 2px black border, radius 4px, padding `9px 16px 9px 14px`, gap 8px, bird icon + label. |
| `LanguageSwitcher` | nav, footer | `lang`, `onChange` | Gap 20px. Item padding `6px 0 4px`, 3px bottom border (red when selected, transparent otherwise). |
| `Button` | primary (black), secondary (outlined) | `href`, `icon`, `size` | Radius 4px. Primary lg: black bg, white 18px/600 label, padding `16px 26px`, gap 12px, icon right. Secondary: 2px black border, same size. |
| `FlagStripe` | ticket, panel, footer | `height` | Six equal segments: black, yellow, red, black, yellow, red. 14px high (footer exact, others derived). |
| `Ticket` | home | `title`, `rows`, `tag` | Width 440px on desktop, 2px black border, radius 4px, white. Sections: stripes, bar, title, rows, footer. Data-driven from the guide named in `content/config/site.json`: verified sections show "See the guide" as a link, unverified ones show "Confirm at the office" in red. |
| `TicketBar` | default | `label`, `tag` | Black, padding `12px 24px`, left label white bold, right tag yellow bold. |
| `TicketRow` | default | `label`, `status`, `checked`, `onChange` | Padding `15px 0`, gap 14px, 2px dashed top border in `--color-rule-dashed`, side padding 24px from the ticket. Checkbox 24px. |
| `Checkbox` | ticket (black when checked), cover (yellow outline) | `checked` | 24px, 2px border, radius 3px. Checked: black fill with white tick. Cover variant: black fill, yellow border, not interactive. |
| `GuideRow` | default | `agency`, `category`, `title`, `summary`, `readTime`, `href` | Whole row is one link. Padding `30px 0`, gap 40px, 2px black top border. Source column 220px (gap 4px), text column flexible (gap 10px, summary max 600px), action column 150px (gap 16px). List has a 2px black bottom border. |
| `ArrowBox` | default | none | 44px square, yellow, 2px black border, radius 4px, black arrow icon. Decorative (`aria-hidden`). |
| `CoverRow` | default | `term`, `description` | 2px yellow top border, padding `22px 0`, gap 20px, 24px yellow-outlined box, term + description. |
| `LanguageTile` | default, selected | `label`, `selected`, `onSelect` | Height 96px, padding `0 24px`, 2px black border, radius 4px, label 28px. Selected: yellow fill. 2-column grid, gap 16px. |
| `Footer` | default | none | Flag stripe (14px) on top, then slogan (width up to 620px) beside a 360px notes column (gap 12px), a 1px divider, then wordmark and language links (gap 24px). |
| `CranePanel` | see section below | `lang`, `state` | Chat container with six states. |

---

## States and Interactions

Keep interactions plain. Hover and focus exist to show something is clickable, not to decorate.

| Element | State | Behavior |
|---|---|---|
| Any link or button | Hover | Underline the label. Yellow fills change to `--color-yellow-pressed`. No other change. |
| Any link or button | Focus-visible | 3px outline, offset 2px, black on light backgrounds, yellow on black. Never remove. |
| Any button | Active | Move 1px down. Yellow fills use `--color-yellow-pressed`. |
| Button | Disabled | Yellow becomes `--color-yellow-pale`, black becomes grey, `aria-disabled`. |
| `GuideRow` | Hover and focus | Title underlined, `ArrowBox` becomes `--color-yellow-pressed`. Whole row clickable (minimum 64px tall on phones). |
| `TicketRow` checkbox | Toggle | Real `<input type="checkbox">`. Checked: black fill, white tick, label unchanged. State persists in `localStorage` per guide. Initial state matches the design: first two rows ticked as sample. |
| `LanguageSwitcher` item | Selected | Black bold text with 3px red underline. Unselected: secondary text color, transparent underline. |
| `LanguageTile` | Selected | Yellow fill. Choosing a tile changes the language site-wide (same as the nav switcher). |
| Language change | On select | Navigate to the same page under the new language URL (`/lug/...`, `/nyn/...`, `/ach/...`, or unprefixed for English). Switchers and tiles are real links. `<html lang>` comes from the URL. Announce "Language changed to {language}." in an `aria-live="polite"` region after navigation. |
| Ticket status | Value missing | Show "Confirm at the office" in red. Never leave a row blank. |

---

## Responsive Behavior

Design phone-first at 360px. Layouts below are new decisions, because the Framer version was desktop only.

| Breakpoint | Changes |
|---|---|
| Desktop (1024px and up) | As designed. Hero is two columns: text flexible, ticket fixed at 440px. |
| Tablet (640 to 1023px) | Hero stacks: text first, ticket below at full width (max 560px). Gutter 32px. Guide rows keep source / text / action columns until about 800px, then stack. Six-things and language sections stack (heading and copy above, list or tiles below). Footer top stacks. |
| Phone (under 640px) | Gutter 20px. Section vertical padding about 56px / 64px. See details below. |

**Phone details and reasons**
- **Nav:** brand on the left. On the right, the Ask Crane button and a menu button (44px). The menu opens a full-width panel with Guides, What's in each guide, and the language list as large rows (48px high). Reason: five items do not fit in one row at 360px, and Ask Crane is the key action so it stays visible.
- **Hero:** text above ticket. The two buttons become full width, stacked. Ticket full width. Reason: one-handed thumb reach.
- **Ticket:** keep the status on the right of each row if it fits. If "Why applications get turned back" wraps, put the status on its own line under the label rather than shrinking text.
- **Guide rows:** stack as agency + category on one line, then title, then summary, then read time with the arrow box on the right. Reason: a 220px source column wastes the width.
- **Six things:** single column. Keep the yellow top rules.
- **Language tiles:** keep the 2x2 grid. Height 72px, label 22px. Reason: four options fit in two columns and are easy to hit.
- **Footer:** slogan, then notes, then language links wrapping onto two lines. Left-aligned.
- Never allow horizontal scroll. Test at 320, 360, 390, 768, 1024, 1200, 1440.

---

## Edge Cases

- **Long translated text:** Luganda, Runyankole, and Acholi strings are often longer than English. Headings wrap to as many lines as needed. Never truncate with ellipses. No fixed heights on text containers (tiles use `min-height`, not `height`).
- **Long agency names:** use the acronym in the source column (NIRA, URSB). Spell the name out in the guide body.
- **Missing data:** any missing field shows "Confirm at the office". The passport guide's agency slot must show the agency name, not "Confirm at the office" (a bug in the Framer version).
- **Many guides:** the list is a simple vertical list and scales. No pagination until there are more than about 12 guides.
- **Slow connection:** all content renders from the server with no client fetch needed to show a guide. No images. Fonts swap. Language change must not block on a network call (translations are pre-built).
- **JavaScript off:** guides, language links (plain links to `/lug/...` etc.), and checkboxes still work.
- **Translation unavailable:** show English and the notice from `UX_COPY.md`.
- **Very small screens (320px):** buttons wrap their labels, nothing overflows, tap targets remain 44px.
- **Right-to-left:** not needed for these languages.

---

## Animation / Motion

Motion is minimal and answers an action or shows a state. No page-load sequences, no scroll reveals, no card hover transitions.

| Element | Trigger | Animation | Duration | Easing |
|---|---|---|---|---|
| Ticket checkbox | Toggle | Tick appears (opacity) | 100ms | ease-out |
| Mobile menu | Open / close | Panel height expands | 150ms | ease-out |
| Crane "thinking" squares | State active | Three squares fade in sequence, looping | 900ms loop | steps |
| Crane listening waveform | Recording | Bars scale with audio level, or a looped pulse if level is unavailable | 600ms loop | ease-in-out |
| Crane new message | Added | Appears with no animation, then scrolls into view | 0ms | none |

With `prefers-reduced-motion: reduce`, remove all of the above except state changes themselves (the squares become static, the waveform becomes static bars).

---

## Accessibility Notes

- **Document:** set `<html lang>` to `en`, `lg`, `nyn`, or `ach` to match the selected language (confirm codes). One `<h1>` per page.
- **Landmarks:** `header` with `nav aria-label="Main"`, `main id="main"`, `footer`. Skip link goes to `#main`.
- **Focus order (home):** skip link, brand, Guides, What's in each guide, Ask Crane, language switcher, hero buttons, ticket checkboxes, guide rows, language tiles, footer language links.
- **Language controls:** group with `role="group" aria-label="Language"`. Use `aria-pressed` on tiles and `aria-current="true"` on the selected nav item. Selected state is also shown by underline and fill, not color alone.
- **Ticket:** `<fieldset>` with `<legend>` "Visit checklist: National ID". Each checkbox is a labeled input. The red status text is part of the label.
- **Guide rows:** one link per row. Its accessible name is the guide title, then the summary. `ArrowBox` is `aria-hidden`.
- **Icons:** decorative icons are `aria-hidden`. Icon-only buttons (mic, send, menu) have a visible or `aria-label` name.
- **Crane:** message area is `role="log"` with `aria-live="polite"`. New answers are announced. The input has a visible label or `aria-label`. Enter sends. Esc cancels recording. Errors are announced and move focus to the "Try again" button.
- **Targets:** at least 44px by 44px with at least 8px between them.
- **Contrast:** red `#D90000` on white, yellow `#FCDC04` on black, and white on black pass. Never use yellow text on white.
- **Zoom:** layout holds at 200% zoom and 320px width with no loss of content.

---

## Crane Page (`/ask`)

Measurements here are **derived** from `crane_know_uganda.pdf`. Exact values need checking against the screenshot. Full behavior is in `REBUILD_SPEC.md` section 4.

**Layout (desktop):** two columns inside the container. Left: yellow bird square (about 96px), H1 "Ask Crane." at `display-xl`-scale (about 80px to 96px, check screenshot), intro paragraph, three ruled rows with small yellow checkboxes, and the red AI note. Right: the Crane panel, about 540px wide, 2px black border, radius 4px, flag stripe on top.

**Panel structure:** header (yellow bird square 44px, "Crane" at about 28px, sub-line, language tabs), scrolling message area, composer. Composer: single-line input (2px black border, radius 4px, about 56px high), yellow mic button (about 56px square), black send button (about 56px square), and the disclaimer line below.

**Phone behavior:** the intro shrinks to bird icon, H1, and one line. The panel becomes a full-height view using `100dvh`: sticky header, scrolling messages, composer pinned to the bottom with `env(safe-area-inset-bottom)` padding. The composer stays above the on-screen keyboard (use `visualViewport` or `dvh`). Language tabs scroll horizontally inside the header rather than clipping (they clip in the Framer version). Reason: on a phone the chat is the whole task, and a keyboard must not hide the input.

**States:**
| State | Visible | Input and buttons |
|---|---|---|
| Welcome | Crane welcome message, "Try asking" label, four full-width chip buttons | Enabled |
| Thinking | User bubble (yellow), Crane box with three squares and "Checking the guides…" | Input shows "Crane is answering…", disabled. Mic uses `--color-yellow-pale`. Send is grey. |
| Answer, verified | Answer text, source row: "From the guide", guide title, verified date, "Listen in {language}" | Enabled |
| Answer, unverified | "I can't tell you yet…" message, three question suggestions in bold, source row with red "Not yet verified" | Enabled |
| Listening | Red mic with dashed ring, waveform, "Listening…", hint line, Cancel (outlined) and Done speaking (red) | Composer hidden or replaced by the two buttons |
| Error | Crane box with 4px red left border: title, body, "Try again" (black), "Browse guides" (outlined) | Failed question stays in the input |

**Shipping note:** the "Crane, in every state" review section in the Framer page is for design review only. Do not build it into production. Build the six states as real states of one component, and add a Storybook-style `/dev/crane-states` route (excluded from production) if you want to review them.

---

## Guides Index (`/guides`) and Guide Page

The guides page is a **list of all guides**, and it works while every guide is still unverified. Measurements reuse the home page `GuideRow`; page-level values are derived.

**Guides index layout**
- Page header on white: H1 "Guides" at `display-l` (56px, fluid on phones), one intro line below at `body` size, max width 600px. Padding about 72px / 40px, gutter 48px (phone 20px).
- List below: the home-page `GuideRow` list unchanged (2px black rules, rows padding `30px 0`). Nothing else on the page except the footer.

**`GuideRow` addition: status tag**
| Property | Value |
|---|---|
| Placement | In the action column above the read time on desktop, on its own line under the summary on phones |
| Unverified | Text "Not yet verified", `ui-small` (14px, 600), `--color-red` |
| Partly verified | Text "Partly verified", `ui-small`, `--color-black`, marker half-filled |
| Verified | Text "Verified {date}", `ui-small`, `--color-black` |
| Not color alone | Add a small square marker before the text: hollow (red outline) for unverified, filled black for verified |
| Source of truth | Derived from the guide data, never hardcoded |

**Guide page, unverified state (all guides today)**
- Header: agency and category (same style as the row source column), H1 at `heading-l`, summary, read time.
- Notice block: yellow background, 2px black border, radius 4px, padding 20px 24px, with the title and body from `UX_COPY.md`. It sits directly under the header so it cannot be missed.
- The six headings as a ruled list (same pattern as `TicketRow`, no checkboxes), each followed by "Confirm at the office" in red.
- "Ask at the office" block: the three questions as a plain ruled list.
- Two links at the end: "Prepare for any office visit" (secondary button) and "Ask Crane" (primary).
- `robots: noindex`.

**Guide page, verified state (later)**
- Reading column about 680px, body 17px at line-height 1.6, the six sections in order, each with its source link and verified date. Previous and next links at the bottom.

**Responsive:** guide page is single column at every width; on phones the notice block and lists run full width.

**States**
| Element | State | Behavior |
|---|---|---|
| Index row | Unverified | Normal row, red status tag. Fully clickable. |
| Index row | Verified | Normal row, black status tag with date. |
| Guide page | Unverified | Notice block plus placeholders, as above. |
| Guide page | Verified | Content and sources, no notice block. |
| Guide page | Slug not found | 404 copy from `UX_COPY.md`. |

---

## Reference

- Screenshots: `/design-reference/know_uganda___Know_before_you_go.pdf` (home) and `/design-reference/crane_know_uganda.pdf` (Crane).
- Guides index and guide pages: specified in the section below. The Framer guide-page screenshot is still welcome to confirm the verified layout.