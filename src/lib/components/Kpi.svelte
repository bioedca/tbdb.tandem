<script lang="ts">
  // KPI tile (PLAN §8.5, §9 dashboard strip). A big mono value over a caption
  // label, on the standard card surface. The value is mono so digits align (§8.3).
  // An optional `tip` (a glossary key or literal text) attaches an inline ⓘ next to
  // the label so a newcomer can resolve the term in place (first-contact clarity).
  import InfoTip from './InfoTip.svelte'
  import { fitText } from '../actions/fitText'
  import type { GlossaryKey } from '../glossary'

  let {
    label,
    value,
    hint,
    term,
    tip,
  }: {
    label: string
    value: string | number
    hint?: string
    /** Glossary key whose definition is shown in the label's ⓘ tooltip. */
    term?: GlossaryKey
    /** Literal tooltip text (overrides `term`). */
    tip?: string
  } = $props()
</script>

<!-- One cell of the unified KPI metric ROW: a borderless, LEFT-ALIGNED readout on the panel
     surface, split from its neighbours by the parent grid's 1px hairline gaps (KpiStrip). The
     label is a short capital DATA label, so it takes the mono face like the number under it;
     the hairline dividers — not centering — carry the column structure. fitText intact. -->
<div
  class="row-span-3 grid grid-rows-subgrid content-start gap-y-0 bg-surface px-5 py-4 2xl:px-6"
>
  <div class="flex items-start gap-1.5 font-mono text-caption font-medium uppercase tracking-[0.06em] text-muted">
    <span>{label}</span>
    {#if term || tip}<InfoTip {term} {tip} {label} />{/if}
  </div>
  <!-- The value sits in the fluid `text-display` ramp; `fitText` then shrinks it
       reflow-free (pretext) only when a wide value would overflow its tile, so e.g.
       "23,500" or "5 / 12" never clip in a narrow 2-column mobile tile. The flex column's
       default `align-items: stretch` already gives this box the full cell width, so fitText
       measures the cell (not the text) — no `self-stretch` needed once the cell is left-aligned.
       The cell is a three-row SUBGRID of the strip (label, number, hint), so in every strip
       row the numbers share one line even when a neighbour's label or hint wraps. -->
  <div
    use:fitText={{ minPx: 16 }}
    class="mt-2 min-w-0 overflow-hidden font-mono text-display leading-none whitespace-nowrap text-ink tabular-nums"
  >{value}</div>
  <div class="mt-1.5 text-small text-muted">{hint ?? ''}</div>
</div>
