---
name: tbdb.tandem
description: Static explorer for the 470 tandem T-box riboswitch loci, set on sage paper in forest ink
colors:
  brand: "#193932"
  brand-strong: "#102621"
  brand-subtle: "#dce8e6"
  brand-on-dark: "#acd8ce"
  ink: "#193932"
  body: "#2b433b"
  muted: "#526456"
  control: "#758a75"
  hairline-strong: "#b2bca9"
  hairline: "#cdd5c5"
  surface-subtle: "#e4ecd9"
  page: "#f1f4eb"
  surface-raised: "#f6f8f1"
  surface: "#fafbf7"
  chrome: "#193932"
  chrome-fg: "#f1f4eb"
typography:
  hero:
    fontFamily: "IBM Plex Sans Variable, IBM Plex Sans Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 1.3rem + 1.8vw, 2.375rem)"
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: "-0.018em"
  display:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "clamp(1.625rem, 1.35rem + 1.4vw, 2.125rem)"
    fontWeight: 500
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  h2:
    fontFamily: "IBM Plex Sans Variable, IBM Plex Sans Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.125rem, 1rem + 0.5vw, 1.3125rem)"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.008em"
  lead:
    fontFamily: "IBM Plex Sans Variable, IBM Plex Sans Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.0625rem, 1rem + 0.25vw, 1.125rem)"
    fontWeight: 400
    lineHeight: 1.6
  body:
    fontFamily: "IBM Plex Sans Variable, IBM Plex Sans Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: "1.5rem"
  small:
    fontFamily: "IBM Plex Sans Variable, IBM Plex Sans Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    lineHeight: "1.25rem"
  caption:
    fontFamily: "IBM Plex Sans Variable, IBM Plex Sans Fallback, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    lineHeight: "1rem"
  data-label:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: "1rem"
    letterSpacing: "0.06em"
rounded:
  sm: "0.25rem"
  md: "0.3125rem"
  panel: "0.5625rem"
components:
  button-primary:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.page}"
    rounded: "{rounded.md}"
    padding: "8px 14px"
  button-primary-hover:
    backgroundColor: "{colors.brand-strong}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 14px"
  button-ghost-hover:
    backgroundColor: "{colors.surface-subtle}"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.panel}"
    padding: "20px 24px"
  kpi-cell:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    padding: "16px 20px"
  badge-high:
    backgroundColor: "{colors.surface-subtle}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "2px 6px"
  badge-outline:
    backgroundColor: "transparent"
    textColor: "{colors.muted}"
    rounded: "{rounded.sm}"
    padding: "2px 6px"
  facet-chip:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "2px 4px 2px 8px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
  segmented-tab-active:
    backgroundColor: "{colors.brand}"
    textColor: "{colors.page}"
    rounded: "{rounded.sm}"
    padding: "6px 12px"
  tooltip:
    backgroundColor: "{colors.chrome}"
    textColor: "{colors.chrome-fg}"
    rounded: "{rounded.md}"
    padding: "8px 12px"
---

# Design System: tbdb.tandem

The target system for the restyle to the Impeccable gallery reference "Tortuga". It replaces the
teal "Slate Instrument" system, which is preserved in this file's history. The reference is a
landing page and this is a dense data tool, so the system transfers and the page layout does not.

## Overview

**Creative North Star: "The Field Notebook"**

A researcher's notebook: sage-tinted paper, one forest ink, ruled lines. Everything the interface
draws is ink on paper, so the only saturated colour on any screen is the data itself. The twenty
amino-acid colours, the stem colours and the function classes are the pigment; the interface is the
page they are plotted on.

The mood is calm and exact. Structure comes from hairlines and from three bands of paper (page,
panel, sage tint), never from shadow. Type is confident at the top of a page and small and even
below it. The monospace face appears only where there is data to read.

Density stays high. The entry page is the dataset table alone, and each chart has its own page in
the same wide container, because a table and a chart both need the room.

**Key Characteristics:**
- Sage paper and forest ink, with no chromatic accent in the interface.
- Hairlines in place of shadows; no `box-shadow` anywhere.
- IBM Plex Sans for the interface, IBM Plex Mono reserved for data.
- Small radii: 4px, 5px and 9px.
- Interaction marked by ink, weight, underline, border or fill.
- Data colours untouched and always on the lightest surface.

## Colors

One ink, four papers, three rules. Saturated colour belongs to the data.

### Primary
- **Forest Ink** (`brand`, `ink`): all strong text, links, focus rings, primary button fills, the
  active tab pill, slider and checkbox fills, in-chart selection outlines.
- **Deep Ink** (`brand-strong`): hover and pressed states of ink-filled controls.
- **Celadon Wash** (`brand-subtle`): pressed and selected wells.
- **Light Celadon** (`brand-on-dark`): the second stem-loop of the mark and other small marks on an ink
  surface.

### Neutral
- **Body Ink** (`body`): running text.
- **Moss Grey** (`muted`): secondary text, labels, captions, axis text, inactive navigation.
- **Control Line** (`control`): the outline of inputs, facet menus and ghost buttons. It is the
  only rule that must reach 3:1 against its surface.
- **Strong Hairline** (`hairline-strong`): chip and badge outlines.
- **Hairline** (`hairline`): every decorative rule and panel border.
- **Sage Tint** (`surface-subtle`): table heads, control strips, the selected navigation item, the
  filled "high" badge. Never under a chart.
- **Sage Paper** (`page`): the page.
- **Raised Paper** (`surface-raised`): row hover and inner wells.
- **Panel Paper** (`surface`): cards and panels, the lightest layer. Charts live here.
- **Ink Surface** (`chrome`, `chrome-fg`): definition tooltips and any single dark band.

### Count ramp

A cell that encodes a count (the element-pair matrix) uses four tints of the ink on paper,
`#e9efe2`, `#d2dfcd`, `#a9c4b3`, `#84a898`, from `countRamp` in `tokens.ts`. They are chrome and
are gated with the neutrals in the proof. Cell text is the deepest ink.

### Named Rules
**The Chrome and Data Rule.** Interface colour never overlaps data colour.
`assertChromeDataDisjoint()` in `src/lib/color.ts` proves it: the four `brand` inks sit at least 20
degrees of hue from every specifier colour (measured 22.6), and every neutral is less saturated
than the least saturated specifier (0.42 against 0.60). The reference's exact ink (`#19392e`, hue
159.4) misses the hue clause by 3.4 degrees, so this system's ink is `#193932` (hue 166.9): four
steps of blue, not visible to the eye, and the proof holds as written.

**The No Accent Rule.** The reference's sage fill and rust alarm are not part of this system. They
sit on top of the aliphatic greens and the polar oranges, and in the reference they mean something
in exactly the places this app puts specifier colour. Nothing in the interface is sage-filled or
rust.

**The Lightest Surface Rule.** Charts, trees, matrices and sequence views sit on `surface`. The
pale limes (GLY, VAL) lose contrast on every step toward the sage tint.

## Typography

**Display Font:** IBM Plex Sans Variable (with a metric-matched Arial fallback)
**Body Font:** IBM Plex Sans Variable, with its true italic for species names
**Label/Mono Font:** IBM Plex Mono (400, 500, 600)

**Character:** A sober technical sans with only light display tracking, paired with the mono drawn
for it. One family for text and data, so the page reads as an instrument. The mono
only ever sets data: numbers, identifiers, coordinates, sequences, axis ticks, and short capital
data labels.

### Hierarchy
- **Hero** (600, 28px to 38px fluid, 1.12, -0.018em): one page title per route, fitted to a line.
- **Display** (mono 500, 26px to 34px fluid, 1.05): KPI and stat numbers.
- **H2** (600, 18px to 21px fluid, 1.25, -0.008em): every card and section title.
- **Lead** (400, 17px to 18px fluid, 1.6, in `muted`): the standfirst under a page title, capped
  at 58ch. Emphasised terms step up to ink at weight 600.
- **Body** (400, 16px, 24px line): prose, capped at 60ch in long-form cards.
- **Small** (14px) and **Caption** (12px): controls, table cells, hints. Controls and navigation
  are weight 600.
- **Data label** (mono 500, 12px, +0.06em, capitals): the label over a KPI number and other short
  labels that name a measurement.

### Named Rules
**The One Ramp Rule.** Size alone orders the tiers at every width: hero, display, h2, lead, body,
small, caption.

**The Twelve Pixel Floor.** The reference sets interface text at 9px to 11px. This system does not.
Nothing is set below 12px.

**The Mono Is Data Rule.** If it is not a number, an identifier, a sequence or the label of a
measurement, it is not in the mono face.

**The Tone Not Weight Rule.** Emphasis inside a heading or the wordmark comes from stepping one
part down to `muted`, not from a second colour.

## Layout

A single centred container up to 2304px wide with 16px (phone) or 24px gutters; the data views
keep that width. Panels stack with 24px gaps. Inside panels, charts sit side by side from the `lg`
breakpoint and stack below it. The KPI strip is one panel in a 2, 3 or 6 column grid divided by
hairlines. Prose is held to a reading measure. On phones the navigation becomes a horizontally
scrolling row with an edge fade.

The header is flat paper: mark and wordmark left, text navigation right, one hairline underneath.
The mark is one strand folding into two stem-loops in a row, on an ink tile. A page opens with
its title; there is no small label above it.
It is not sticky. The footer mirrors it with a hairline on top.

## Elevation & Depth

Flat. There are no shadows; the shadow tokens are empty so a stray utility cannot add one. Depth is
conveyed by hairlines and by three bands of paper: the page, the lighter panel, and the sage tint
for strips and table heads. Floating layers (menus) take a `control` border; the definition tooltip
is an ink surface.

### Named Rules
**The Hairline Rule.** A surface is separated by a 1px rule or a change of paper, never by a
shadow, a gradient or a texture.

## Shapes

Small and even: 4px on chips, badges and segmented tabs, 5px on buttons and inputs, 9px on panels.
Every panel has a full 1px hairline border. No one-sided accent bars.

## Components

### Buttons
- **Shape:** 5px radius, 14px weight 600, 8px by 14px padding.
- **Primary:** ink fill, paper text. Hover deepens the fill.
- **Ghost:** transparent with a 1px `control` outline and ink text. Hover firms the outline to ink
  and fills with the sage tint.
- **Disabled:** 45% opacity, no hover.
- **Focus:** 2px ink outline, 2px offset, on every interactive element.
- **Motion:** colour only, 150ms to 200ms, `cubic-bezier(0.16, 1, 0.3, 1)`; removed under
  `prefers-reduced-motion`.

### Links
Ink at weight 500 with a 1px underline at 35% ink, offset 3px. Hover brings the underline to full
ink. External links carry a small arrow glyph.

### Chips
- **Facet chip:** panel paper, strong-hairline outline, 4px radius, muted label, weight-600 value,
  optional data swatch, a 20px remove button.
- **Badge:** caption size, weight 600. "High" is sage-filled with ink text; "low", "unknown" and
  "inferred" are outline only.

### Segmented control
A sage-tint strip holding text tabs; the active tab is an ink pill with paper text.

### Cards / Containers
- **Corner Style:** 9px.
- **Background:** panel paper.
- **Shadow Strategy:** none.
- **Border:** 1px hairline; an optional header divided from the body by a hairline.
- **Internal Padding:** 20px, 24px from the `sm` breakpoint.

### Inputs / Fields
- **Style:** panel paper, 1px `control` outline, 5px radius, ink text at weight 500, muted
  placeholder.
- **Facet menu:** the same outline; when a filter is active the outline is ink, the fill is the
  sage tint and a small ink counter shows the number of values.
- **Native controls:** checkboxes, radios and range sliders take the ink through `accent-color`.

### Navigation
Text links at 14px weight 600. Inactive items are muted and turn ink on hover; the current page is
ink on a sage-tint pill.

### KPI strip
One bordered panel of left-aligned cells divided by hairlines. Each cell has a mono capital data
label with a definition tip, a large mono number, and a hint line.

### Table
A sage-tint header row with muted weight-600 labels, hairline row rules, body-ink cells, mono for
identifiers and numbers. Rows lift to raised paper on hover and the locus identifier underlines.

### Definition tip
A 16px muted information mark that turns ink on hover or focus and opens a small ink surface with
paper text.

## Do's and Don'ts

### Do:
- **Do** keep every chart, tree and sequence view on panel paper.
- **Do** mark interaction with ink, weight, underline, border or fill.
- **Do** give form controls the `control` outline so their boundary reaches 3:1.
- **Do** set numbers, identifiers and sequences in the mono face with tabular figures.
- **Do** keep text at or above 12px and at AA contrast on the surface it sits on.

### Don't:
- **Don't** add a shadow, gradient, texture or dark bar.
- **Don't** use sage, rust or any specifier hue for a control, badge or status.
- **Don't** put a chart on the sage tint.
- **Don't** change a colour in `src/lib/color.ts` to suit the interface.
- **Don't** let prose run the full container width.
