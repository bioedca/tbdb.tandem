---
name: tbdb.tandem
description: Static explorer for the 470 tandem T-box riboswitch loci (system as shipped in v1.0.1, before the Tortuga restyle)
colors:
  brand: "#15677d"
  brand-strong: "#0e5364"
  brand-subtle: "#e4f1f4"
  brand-on-dark: "#5ec2d6"
  ink: "#0d1726"
  body: "#3a4656"
  muted: "#5d6b7d"
  hairline: "#dce2ea"
  hairline-strong: "#cdd5e0"
  surface: "#ffffff"
  surface-raised: "#fafbfd"
  surface-subtle: "#eef1f5"
  page: "#f3f5f8"
  chrome: "#11313d"
  chrome-fg: "#dbe7ec"
typography:
  hero:
    fontFamily: "Inter Variable, Inter Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.875rem, 1.3rem + 2.2vw, 2.625rem)"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.011em"
  display:
    fontFamily: "JetBrains Mono Variable, ui-monospace, monospace"
    fontSize: "clamp(1.625rem, 1.35rem + 1.4vw, 2.125rem)"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.01em"
  h2:
    fontFamily: "Inter Variable, Inter Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.1875rem, 1rem + 0.8vw, 1.4375rem)"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.006em"
  lead:
    fontFamily: "Inter Variable, Inter Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.0625rem, 0.95rem + 0.5vw, 1.1875rem)"
    lineHeight: 1.6
  body:
    fontFamily: "Inter Variable, Inter Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    lineHeight: "1.5rem"
  small:
    fontSize: "0.875rem"
    lineHeight: "1.25rem"
  caption:
    fontSize: "0.75rem"
    lineHeight: "1rem"
rounded:
  sm: "0.375rem"
  md: "0.5rem"
  panel: "0.625rem"
components:
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
    padding: "6px 12px"
  button-primary-hover:
    backgroundColor: "{colors.brand-strong}"
  button-ghost:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.body}"
    rounded: "{rounded.md}"
    padding: "6px 12px"
  button-ghost-hover:
    backgroundColor: "{colors.brand-subtle}"
    textColor: "{colors.brand-strong}"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.panel}"
    padding: "20px 24px"
  badge-high:
    backgroundColor: "{colors.brand-subtle}"
    textColor: "{colors.brand-strong}"
    rounded: "{rounded.sm}"
    padding: "2px 6px"
  kpi-cell:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.ink}"
    padding: "16px 20px"
---

# Design System: tbdb.tandem

This file records the system as it shipped in v1.0.1, captured before the restyle to the "Tortuga"
reference. The next commit on this branch replaces it with the target system; this version stays in
history as the before picture.

## Overview

**Creative North Star: "The Slate Instrument"**

The app presents itself as a calibrated lab instrument. A deep anodized-teal bar sits across the
top and bottom like machined metal, the page is cool blue-grey graph paper with a faint dot grid,
and white panels are lifted off it with layered, cool-tinted shadows. One teal accent marks every
interactive affordance. Numbers and identifiers are set in a monospace face with tabular figures so
they read as a meter.

Density is high. The dashboard stacks a six-cell KPI strip, three coordinated chart panels and a
faceted table in one scrolling column that widens to fill very large screens.

**Key Characteristics:**
- Cool slate neutrals with a single teal accent, chosen 28.5 degrees of hue away from the nearest
  amino-acid data colour.
- White cards with a hairline border and a two-layer shadow.
- A dark teal header and footer bar with a subtle gradient and inner sheen.
- Inter for interface text, JetBrains Mono for data.
- A fluid, strictly ordered type ramp with a 12px floor.

## Colors

Cool, low-saturation neutrals carry the interface; one teal carries interaction; saturated hues are
reserved for data.

### Primary
- **Anodized Teal** (`brand`): links, focus rings, primary buttons, active facet and segmented
  control fills, slider thumbs, progress bars.
- **Deep Teal** (`brand-strong`): hover, pressed and visited states.
- **Teal Wash** (`brand-subtle`): selected-state wells and the high-confidence badge.
- **Light Teal** (`brand-on-dark`): the wordmark suffix and active nav underline on the dark bar.

### Neutral
- **Cool Near-Black** (`ink`): headings, KPI numbers, the tooltip surface.
- **Cool Slate** (`body`): body text.
- **Blue-Slate** (`muted`): secondary text, captions, axis labels.
- **Blue-Grey Hairline** (`hairline`, `hairline-strong`): 1px rules, card borders, cell dividers.
- **White** (`surface`), **Near-White** (`surface-raised`), **Cool Inset** (`surface-subtle`):
  cards, the KPI row, table headers and code wells.
- **Instrument Paper** (`page`): the page background, with a 22px dot lattice and a soft teal
  top-light.
- **Chrome Teal** (`chrome`, `chrome-fg`): the header and footer bar and its text.

### Named Rules
**The Chrome and Data Rule.** Interface colour never overlaps data colour. Brand accents sit at
least 20 degrees of hue from every amino-acid specifier colour, and every neutral is less saturated
than the least saturated specifier (0.642). `assertChromeDataDisjoint()` in `src/lib/color.ts`
enforces this at dev time and in the unit tests.

## Typography

**Display Font:** Inter Variable (with a metric-matched Arial fallback)
**Body Font:** Inter Variable
**Label/Mono Font:** JetBrains Mono Variable

**Character:** A neutral grotesque for prose and controls, paired with a technical mono for every
number, identifier, coordinate and sequence.

### Hierarchy
- **Hero** (600, 30px to 42px fluid, 1.05): one page title per route, fitted to a single line.
- **Display** (mono 600, 26px to 34px fluid, 1.05): KPI and stat numbers.
- **H2** (600, 19px to 23px fluid, 1.25): every card and section title.
- **Lead** (400, 17px to 19px fluid, 1.6): the standfirst under a page title, capped at 58ch.
- **Body** (400, 16px, 24px line): prose, capped at 60ch in long-form cards.
- **Small** (14px) and **Caption** (12px): controls, table cells, hints, uppercase labels.

### Named Rules
**The One Ramp Rule.** Size alone orders the tiers at every width: hero, display, h2, lead, body,
small, caption. Nothing is set below 12px.

## Layout

A single centred container up to 2304px wide with 16px (phone) or 24px gutters. Panels stack with
24px gaps. Inside panels, charts sit side by side from the `lg` breakpoint and stack below it. The
KPI strip is a 2, 3 or 6 column grid divided by 1px gaps. Prose is held to a reading measure rather
than stretched to the container. On phones the navigation becomes a horizontally scrolling row with
an edge fade.

## Elevation & Depth

Lifted. Cards and the KPI strip carry a tight contact shadow under a soft ambient one, tinted with
the ink colour, so they read as panels raised off the paper.

### Shadow Vocabulary
- **sm** (`0 1px 1px rgba(13,23,38,.04), 0 1px 2px rgba(13,23,38,.06)`): primary buttons.
- **md** (`0 1px 2px -1px rgba(13,23,38,.08), 0 4px 12px -2px rgba(13,23,38,.1), inset 0 0 0 1px rgba(13,23,38,.03)`):
  cards, the KPI strip, tooltips.
- **lg** (`0 2px 4px -2px rgba(13,23,38,.1), 0 12px 28px -6px rgba(13,23,38,.16)`): menus.

## Shapes

Softly rounded: 6px on chips and badges, 8px on buttons and inputs, 10px on panels. Every surface
has a 1px hairline border.

## Components

### Buttons
- **Shape:** 8px radius, 14px medium text, 6px by 12px padding.
- **Primary:** teal fill, white text, small shadow that grows on hover.
- **Ghost:** white fill with a hairline border; on hover a teal wash and teal text.

### Chips
- **Facet chip:** white, hairline border, 6px radius, a muted label, a medium value, an optional
  data swatch and a remove button.
- **Badge:** caption-size pill in four chrome-only variants (high, low, unknown, inferred).

### Cards / Containers
- **Corner Style:** 10px.
- **Background:** white.
- **Shadow Strategy:** `md`.
- **Border:** 1px hairline; an optional header divided from the body by a hairline.
- **Internal Padding:** 20px, 24px from the `sm` breakpoint.

### Inputs / Fields
- **Style:** white, hairline border, 8px radius.
- **Focus:** 2px teal outline, 2px offset.

### Navigation
A row of text links on the dark bar; the current page is white, medium weight, with a light-teal
underline.

### KPI strip
One bordered, shadowed row of left-aligned cells on the near-white surface. Each cell has a small
teal tick, an uppercase caption label with a definition tip, a large mono number and a hint line.

## Do's and Don'ts

### Do:
- **Do** keep chrome colours out of the data palette's hue and saturation range.
- **Do** set every number, identifier and sequence in the mono face with tabular figures.
- **Do** keep text at or above 12px and at AA contrast.

### Don't:
- **Don't** use a specifier hue for a badge, status or control.
- **Don't** let prose run the full container width.
