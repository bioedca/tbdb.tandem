# Product

<!-- impeccable:product-schema 1 -->

<!-- Written from the README, the in-app About page and the source, as the owner asked.
     Lines marked (inferred) were not confirmed in an interview. -->

## Platform

web

## Users

Researchers who study bacterial gene regulation and RNA: people working on T-box riboswitches,
tRNA sensing, or comparative genomics of Firmicutes. They arrive from tbdb.io or a paper, usually
at a desk on a laptop or large monitor, with a specific question: which loci stack two or three
T-box elements, what does each element sense, what does the locus regulate, and how similar are the
elements to each other. (inferred) A secondary audience is a newcomer (student, reviewer) who needs
the terms explained in place before the charts make sense; the in-app glossary tips and the About
page exist for them.

## Product Purpose

tbdb.tandem is a static explorer for the 470 tandem T-box riboswitch loci, a companion to tbdb.io.
It takes the tandem-level view that tbdb.io does not: stacked-element architecture, specifier and
tRNA pairing, shared-operon regulation, RNA secondary structure, and a sequence-similarity map over
all 949 elements. Success is a researcher narrowing 470 loci to the handful that answer their
question, opening one, and reading its architecture and sequence without leaving the page, then
following a deep link to the canonical tbdb.io entry.

## Positioning

The only view of T-box riboswitches organised by tandem locus rather than by single element. Every
count on screen is emitted and gate-checked by a reproducible data pipeline, and the app ships the
script that regenerates the dataset from the public TBDB master table.

## Operating Context

- One shared filter: clicking a bar or matrix cell on a chart page narrows the dataset table and
  every other chart to the same loci.
- Routes: Dataset (`/`, the table; `/browse` is an alias), Charts (`/charts/:chart`, one graph per
  page), Similarity map (`/tree`), 3D cloud (`/cloud`), Locus
  detail (`/locus/:id`), About and method (`/about`). A dev-only `/styleguide` reviews the design
  tokens.
- Static single-page app on GitHub Pages with hash routing and baked JSON; there is no backend and
  no account.
- Used alongside tbdb.io, NCBI records and the cited papers; every element links out to its
  tbdb.io entry.

## Capabilities and Constraints

- Stack: Svelte 5, Vite 8, Tailwind CSS v4, TypeScript. Charts: Plotly, D3, phylotree.js, three.js,
  Tabulator, fornac, R2DT assets and the hatchlings sequence viewer.
- Colour carries the science. The 20 amino-acid specifier colours, the stem colours, the phylum
  ramp and the function-class colours in `src/lib/color.ts` are data, and interface chrome must
  never be mistaken for them. `assertChromeDataDisjoint()` proves the separation and must keep
  passing with its meaning intact.
- Design tokens have two faces that stay in sync: the `@theme` block in `src/app.css` and
  `src/lib/design/tokens.ts`, which the chart libraries read.
- Fonts are self-hosted woff2 so text measurement and visual baselines are deterministic. No font
  CDN at runtime.
- Terminology is fixed: locus, element (member), specifier, Stem I, antiterminator, terminator,
  intra-locus pair, same or mixed specifier, high or low confidence.
- The similarity map and 3D cloud are exploratory sequence-similarity views, not phylogenies.
  Nothing in the interface may imply ancestry, direction or time. The no-polarity banner text is a
  fixed lab standard.
- `data-pipeline/` and `public/data/` are produced offline and are not edited by interface work.

## Brand Commitments

- Name: tbdb.tandem, written lowercase, always presented as a companion to tbdb.io.
- Mark: one strand folding into two stem-loops in a row on an ink tile, standing for two T-box
  elements in one leader.
- Voice: plain, exact and caveated. Claims are stated as observed associations, uncertainty is
  shown (`?` specifiers, low-confidence badges, text-inferred classes marked with an asterisk), and
  nothing is dropped silently.

## Evidence on Hand

- Dataset: 470 loci (461 pairs, 9 triples), 949 elements, 488 intra-locus identity pairs, 847
  main-tree tips plus 102 fallback tips, 394 high and 76 low confidence, 454 Firmicutes and 16
  non-Firmicutes. All in `public/data/`.
- Method, caveats, glossary and citations: `src/routes/About.svelte` and `README.md`.
- Reproduction script: `public/reproduce_tandem_tbox_db.py`.
- Sources to cite: Marchand et al. 2021 (TBDB), Vitreschak et al. 2008, Gutiérrez-Preciado et al.
  2009.
- There are no testimonials, usage figures or logos of adopters. Do not invent any.

## Product Principles

1. Data first. The interface is the frame around the evidence, and it never competes with it for
   colour or attention.
2. One filter, every view. A selection anywhere is a selection everywhere.
3. Show the caveat next to the claim. Uncertainty, inference and missing data are visible where
   the number is.
4. Explain terms in place. A newcomer can resolve a word without leaving the chart.
5. Reproducible and attributable. Every figure traces to the pipeline and to TBDB.

## Accessibility & Inclusion

WCAG 2.1 AA contrast for text, visible keyboard focus on every interactive element, and
`prefers-reduced-motion` honoured. Definitions are reachable by mouse, keyboard and touch.
Specifier colour is always paired with its three-letter code, so colour is never the only carrier
of meaning.
