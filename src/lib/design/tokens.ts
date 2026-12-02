// tbdb.tandem design tokens (see DESIGN.md).
//
// These mirror the Tailwind v4 `@theme` block in `src/app.css` and exist for
// PROGRAMMATIC use — Plotly and D3 cannot read Tailwind utility classes, so any
// chart/diagram that needs a token color/size/duration reads it from here.
//
// ── KEEP IN SYNC ──────────────────────────────────────────────────────────────
// Every value below MUST equal its `@theme` counterpart in `app.css`. They are
// two faces of one source of truth (§8 intro). The 20-AA *data* palette is NOT
// here — it lives in `src/lib/color.ts` (§8.2) and is kept deliberately separate
// from this chrome/identity layer.

/**
 * Interactive ink. The chrome is ink-and-paper: there is NO chromatic accent. Links,
 * focus rings, primary buttons, active tabs and facets are all forest ink, told apart
 * from plain text by weight, underline, border or fill.
 *
 * These four are still the "brand accents" the chrome⟂data proof in `color.ts` gates by
 * HUE (`assertChromeDataDisjoint()`, clause 2), and they pass it as written: each sits
 * at hue ≈166–170°, at least 23.6° from the nearest specifier (PRO, 142.8°; floor 20°).
 * The reference's exact ink (#19392e, hue 159.4°) would miss by 3.4°, so the blue
 * channel is nudged by four steps. They are also far less saturated (≤0.41) than any
 * specifier (≥0.642).
 */
export const brand = {
  accent: '#193932', // forest ink (hue 166.9°, S 0.39) — links / primary fill / active state.
  //                    11.3:1 on page, 12.1:1 on surface, 10.3:1 on the sage tint. Hue gap to PRO 24.1°.
  accentStrong: '#102621', // deeper ink — hover / pressed (hue 166.4°, gap 23.6°)
  accentSubtle: '#dce8e6', // pale celadon wash — pressed / selected wells (hue 170.0°, gap 27.2°)
  onDark: '#acd8ce', // light celadon — marks on an ink surface (8.1:1 on ink; hue 166.4°, gap 23.6°)
} as const

/** Neutral base — sage paper. Every value is far below the 0.642 minimum specifier
 *  saturation (the highest here is 0.333), so the chrome⟂data proof holds by saturation. */
export const neutral = {
  ink: '#193932', // forest ink — headings, strong text, KPI numbers
  text: '#2b433b', // body prose (9.6:1 on page, 10.3:1 on surface)
  muted: '#526456', // secondary / caption / axis text (5.7:1 page · 6.1:1 surface · 5.2:1 subtle)
  hairline: '#cdd5c5', // every decorative 1px rule and panel border
  hairlineStrong: '#b2bca9', // structural dividers, chip and badge outlines
  control: '#758a75', // form-control boundary (≥3:1 on page, surface and subtle)
  surface: '#fafbf7', // panels / cards — the lightest layer; charts live here
  surfaceRaised: '#f6f8f1', // row hover / inner wells
  surfaceSubtle: '#e4ecd9', // sage tint — table heads, control strips, selected tabs
  page: '#f1f4eb', // sage paper — the page background
  chromeFg: '#f1f4eb', // paper text on an ink surface (11.3:1)
} as const

/**
 * Count ramp: the sequential scale for a cell that encodes a COUNT (the element-pair
 * matrix). Tints of the ink on paper, so it is chrome and is registered with the neutrals
 * in color.ts's proof. The darkest stop keeps ink text at 4.8:1.
 */
export const countRamp = ['#e9efe2', '#d2dfcd', '#a9c4b3', '#84a898'] as const

/**
 * Type ramp (§8.3): [font-size, line-height]. Components never hard-code sizes.
 * `body` is the BASE default (set in app.css @layer base), not a `text-body`
 * size utility — that class name is the body COLOR (see app.css comment).
 *
 * ONE monotonic hierarchy — size alone orders the tiers at every width:
 *   hero > display > h2 > lead > body > small > caption
 * The four upper steps are FLUID via clamp() so they breathe between phone and desktop
 * while keeping that order intact. There is ONE page-title tier (`hero`) and ONE
 * section/card-title tier (`h2`); the old parallel `h1` / `cardTitle` steps are retired.
 * This object is REFERENCE-ONLY — never imported at runtime (Plotly/D3 read literal numeric
 * sizes), so the clamp() strings are safe here and keep the app.css mirror honest.
 */
export const type = {
  hero: ['clamp(1.875rem, 1.3rem + 2.2vw, 2.625rem)', '1.08'], // ≈30→42 — page title (fitText-fitted)
  display: ['clamp(1.625rem, 1.35rem + 1.4vw, 2.125rem)', '1.05'], // ≈26→34 — big mono data numbers (KPI/stat)
  h2: ['clamp(1.1875rem, 1rem + 0.8vw, 1.4375rem)', '1.2'], // ≈19→23 — the single section/card-title tier
  lead: ['clamp(1.0625rem, 0.95rem + 0.5vw, 1.1875rem)', '1.65'], // ≈17→19 — intro/standfirst prose (measure-capped)
  body: ['1rem', '1.5rem'], // 16/24 — base default
  small: ['0.875rem', '1.25rem'], // 14/20
  caption: ['0.75rem', '1rem'], // 12/16
} as const

/** Font stacks: self-hosted Manrope (UI) + JetBrains Mono (data: numbers, ids, sequences). */
export const fontFamily = {
  sans: '"Manrope Variable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  mono: '"JetBrains Mono Variable", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
} as const

/** Radius scale: small. Depth is hairlines and surface bands; there are no shadows. */
export const radius = {
  sm: '0.25rem', // 4px — chips, badges, segmented tabs
  md: '0.3125rem', // 5px — buttons, inputs
  lg: '0.5625rem', // 9px — cards / panels
} as const

/**
 * Motion: purposeful and brief; honors `prefers-reduced-motion` in CSS.
 * For PROGRAMMATIC transitions (Plotly/D3). On the CSS side the same durations
 * are applied with Tailwind's `duration-150` / `duration-200` utilities, and `ease`
 * is the shared `--ease-standard` token (an exponential ease-out).
 */
export const motion = {
  fast: '150ms',
  base: '200ms',
  slow: '250ms',
  ease: 'cubic-bezier(0.16, 1, 0.3, 1)',
} as const

/** Layout (§8.4): max-width content container + dashboard grid gutter + reading measures. */
export const layout = {
  maxWidth: '144rem', // 2304px content container — QHD-friendly (fills a 2560 screen to ~90%), caps ultrawide/4K
  gutter: '1.5rem', // 24px grid gutter
  measure: '58ch', // tight reading measure — leads, subtitles, captions (→ `max-w-measure`)
  readable: '60ch', // roomier reading measure — sustained body prose (→ `max-w-readable`)
} as const
