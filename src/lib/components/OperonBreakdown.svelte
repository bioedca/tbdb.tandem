<script lang="ts">
  // Regulated-operon breakdown (PLAN §9③). Three coordinated pieces over the one
  // shared filter state (§7.3): ① horizontal STACKED BARS of loci by `func_class`,
  // split by the two-tier classifier's provenance — solid (EC-backed) · hatched
  // (text-inferred*) · dotted (no annotation) (§5.3); ② a specifier → func_class
  // SANKEY exposing the observed couplings (TRP→biosynthesis, THR→aaRS /
  // oxidoreductase, ILE/LEU→biosynthesis); and ③ the regulation `type` shown as CHIPS, never a toggle
  // (§2.2/§9③). Bar colors + Sankey func_class nodes use the muted FUNC_CLASS
  // categorical chrome palette (distinct hues but low-saturation, kept clear of the
  // specifier data palette by §8.2); specifier nodes use the data palette.
  //
  // The bars/chips render their COUNTS from `store.selected` (and the Sankey its
  // flows), so the whole panel narrows live with the dashboard (S2.6); the bar AXIS
  // comes from the full set so its layout stays stable. Every label states an
  // OBSERVED association — NO evolutionary-direction language anywhere (§6/§13).
  // Plotly is dynamically import()-ed so it never enters the boot bundle (§7.1).
  import { onMount } from 'svelte'
  import type {
    PlotData,
    PlotMouseEvent,
    PlotlyHTMLElement,
    PlotlyStatic,
  } from 'plotly.js-dist-min'

  import { store } from '../stores/filters.svelte'
  import { FUNC_CLASS_SHADE } from '../color'
  import { fontFamily, neutral } from '../design/tokens'
  import { fitOnResize, widthTier } from '../plotly'
  import { observeElementSize } from '../responsive'
  import { graphPrimitiveScale, scalePx } from '../text/graphScale'
  import { naturalWidthPx, truncateToWidth } from '../text/measure'
  import {
    buildOperonBars,
    buildSankey,
    typeCounts,
    type OperonBars,
    type SankeyModel,
  } from '../operon'
  import type { FuncSource, RegulationType } from '../data/types'
  import Card from './Card.svelte'
  import InfoTip from './InfoTip.svelte'
  import Spinner from './Spinner.svelte'

  let {
    view = 'all',
  }: {
    /** `bar` / `sankey` render that one chart alone, at page size, for its dedicated route. */
    view?: 'all' | 'bar' | 'sankey'
  } = $props()
  const solo = $derived(view !== 'all')

  // ── Derived models (all boot from loci.json — no members.json needed) ───────────
  const bars = $derived<OperonBars | null>(
    store.status === 'ready' ? buildOperonBars(store.loci, store.selected) : null,
  )
  const sankey = $derived<SankeyModel | null>(
    store.status === 'ready' ? buildSankey(store.selected) : null,
  )
  const types = $derived(store.status === 'ready' ? typeCounts(store.selected) : [])
  const empty = $derived(store.status === 'ready' && store.selected.length === 0)

  // func_source tiers → bar traces (provenance via PATTERN; §5.3). Solid (EC) /
  // hatched (text-inferred*) / dotted (no annotation). `kind` keys the custom HTML
  // legend swatch (Plotly's own legend can't render per-point patterned bars — it
  // drew the hatch/dot swatches white-on-transparent, i.e. invisible).
  const TIERS: { key: FuncSource; name: string; shape: string; kind: 'solid' | 'hatched' | 'dotted' }[] =
    [
      { key: 'EC', name: 'EC-backed', shape: '', kind: 'solid' },
      { key: 'text', name: 'text-inferred*', shape: '/', kind: 'hatched' },
      { key: 'none', name: 'no annotation', shape: '.', kind: 'dotted' },
    ]

  // Inline background for a legend swatch: the provenance pattern (white fg) over a
  // neutral slate, so the solid/hatched/dotted SHAPE reads clearly regardless of the
  // per-func_class bar colors it overlays. Built inline (not a scoped CSS class) so
  // Svelte can't prune the dynamically-named selector.
  function swatchStyle(kind: 'solid' | 'hatched' | 'dotted'): string {
    const base =
      `display:inline-block;width:24px;height:12px;border-radius:2px;` +
      `border:1px solid ${neutral.hairline};background-color:${neutral.muted};`
    if (kind === 'hatched') {
      return (
        base +
        `background-image:repeating-linear-gradient(45deg, transparent 0 2px, ${neutral.surface} 2px 3.5px);`
      )
    }
    if (kind === 'dotted') {
      return base + `background-image:radial-gradient(${neutral.surface} 0.9px, transparent 1.1px);background-size:4px 4px;`
    }
    return base
  }

  // ── Plotly (dynamically imported; §7.1) ─────────────────────────────────────────
  let plotly = $state<PlotlyStatic | null>(null)
  let barEl = $state<HTMLDivElement>()!
  let sankeyEl = $state<HTMLDivElement>()!
  let barBound = false
  // Live graph sizes (debounced) so margins, fonts, gaps and Sankey primitives adapt
  // to the available space (responsive).
  let barSize = $state({ w: 0, h: 0 })
  let sankeySize = $state({ w: 0, h: 0 })
  // No `responsive: true` — its window 'resize' listener survives `purge` and leaks
  // per dashboard mount; we refit via fitOnResize() instead (see ../plotly).
  const CONFIG = { displayModeBar: false }

  /** Single-select-from-chart on a func_class bar: clicking the sole active class
   *  clears it, else narrows to exactly that class (toggle-clear; §9 centerpiece). */
  function selectFuncClass(value: string): void {
    const cur = store.filter.func_class
    if (cur.size === 1 && cur.has(value)) store.clearFacet('func_class')
    else store.setFacet('func_class', [value])
  }

  function onBarClick(ev: PlotMouseEvent): void {
    const label = ev.points?.[0]?.y
    if (typeof label === 'string') selectFuncClass(label)
  }

  /** Toggle the regulation `type` facet (the chip is a filter, not a view toggle). */
  function toggleType(value: RegulationType): void {
    store.toggleFacet('type', value)
  }

  // ── Bar render effect (re-runs on plotly load or selection change) ──────────────
  $effect(() => {
    if (!plotly || !barEl || !bars) return
    const b = bars
    // Adapt the left margin + tick font to the container width; truncate long
    // func_class names (e.g. "oxidoreductase") with pretext on phones, keeping the
    // full value on the y data so the click cross-filter still resolves it.
    void barSize.w
    void barSize.h
    const w = barSize.w || barEl.clientWidth || 600
    const h = barSize.h || barEl.clientHeight || 280
    const tier = widthTier(w)
    const scale = graphPrimitiveScale(w, h, `400 11px ${fontFamily.mono}`, {
      targetChars: 78,
      referenceWidth: 600,
      referenceHeight: 280,
      maxScale: 1.5,
    })
    const tickPx = scalePx(tier === 'sm' ? 10 : 11, scale, { min: tier === 'sm' ? 10 : 11, max: 16 })
    const fontPx = scalePx(12, scale, { min: 11, max: 17 })
    const titlePx = scalePx(11, scale, { min: 10, max: 15 })
    const labelFont = `${tickPx}px ${fontFamily.mono}`
    const capLBase = tier === 'sm' ? 72 : tier === 'md' ? 96 : 104
    const capL = scalePx(capLBase, scale, { min: capLBase, max: 156 })
    let labelMax = 0
    for (const fc of b.funcClasses) labelMax = Math.max(labelMax, naturalWidthPx(fc, labelFont))
    // Desktop keeps the original fixed margin; only phone/tablet tighten it.
    const marginL =
      tier === 'lg'
        ? scalePx(104, scale, { min: 104, max: 156 })
        : Math.round(Math.min(labelMax + scalePx(10, scale, { min: 10, max: 16 }), capL))
    const yTickVals = b.funcClasses.map((_, i) => i)
    const yTickText = b.funcClasses.map((fc) => truncateToWidth(fc, labelFont, capL - 12))
    const colors = b.funcClasses.map((fc) => FUNC_CLASS_SHADE[fc])
    const data: Partial<PlotData>[] = TIERS.map((tier) => ({
      type: 'bar',
      orientation: 'h',
      name: tier.name,
      y: b.funcClasses,
      x: b.counts[tier.key],
      marker: {
        color: colors,
        line: { color: neutral.surface, width: scalePx(1, scale, { min: 0.8, max: 1.6 }) },
        // fgcolor is intentionally the surface tone: Plotly drives the per-point bar
        // pattern color from `marker.color`, so this only ever styled the (now custom)
        // legend; the bars carry the func_class hue with hatch/dot gaps showing through.
        pattern: tier.shape
          ? { shape: tier.shape, fgcolor: neutral.surface, size: scalePx(7, scale, { min: 6, max: 11 }), solidity: 0.32 }
          : { shape: '' },
      },
      hovertemplate: `%{y} · ${tier.name}: %{x} loci<extra></extra>`,
    }))
    const layout = {
      autosize: true,
      barmode: 'stack',
      margin: {
        l: marginL,
        r: scalePx(14, scale, { min: 12, max: 24 }),
        t: scalePx(6, scale, { min: 6, max: 12 }),
        b: scalePx(30, scale, { min: 28, max: 48 }),
      },
      font: { family: fontFamily.sans, size: fontPx, color: neutral.text },
      paper_bgcolor: neutral.surface,
      plot_bgcolor: neutral.surface,
      bargap: 0.34,
      // No Plotly `transition`: these bars carry marker.pattern (the §5.3/§9③
      // provenance hatching), and a `Plots.resize` landing anywhere near a
      // patterned-bar transition — including its finalization phase — throws
      // asynchronously from Plotly's transition frame (verified). Since window
      // resizes can't be fully fenced off, the bars narrow INSTANTLY instead; the
      // §8.4 "feels live" cue is carried by the table's list fade/reflow + the
      // synchronized instant narrowing of every panel.
      xaxis: {
        title: { text: 'loci', font: { size: titlePx, color: neutral.muted } },
        zeroline: false,
        gridcolor: neutral.hairline,
        fixedrange: true,
      },
      yaxis: {
        autorange: 'reversed',
        // Display pretext-truncated labels while keeping full func_class as the data.
        tickmode: 'array',
        tickvals: yTickVals,
        ticktext: yTickText,
        tickfont: { family: fontFamily.mono, size: tickPx },
        fixedrange: true,
      },
      // The provenance key is a custom HTML legend above the chart (see the template):
      // Plotly's own legend can't render the per-point patterned bars — it drew the
      // hatch/dot swatches white-on-transparent (invisible). Disable it here.
      showlegend: false,
    }
    void plotly.react(barEl, data, layout, CONFIG).then(() => {
      if (!barBound) {
        barBound = true
        ;(barEl as unknown as PlotlyHTMLElement).on('plotly_click', onBarClick)
      }
    })
  })

  // ── Sankey render effect (responder only — narrows live with the dashboard) ─────
  $effect(() => {
    if (!plotly || !sankeyEl || !sankey) return
    void sankeySize.w
    void sankeySize.h
    const s = sankey
    const scale = graphPrimitiveScale(
      sankeySize.w || sankeyEl.clientWidth || 760,
      sankeySize.h || sankeyEl.clientHeight || 440,
      `400 11px ${fontFamily.sans}`,
      { targetChars: 86, referenceWidth: 760, referenceHeight: 440, maxScale: 1.55 },
    )
    const data: Partial<PlotData>[] = [
      {
        type: 'sankey',
        orientation: 'h',
        arrangement: 'snap',
        node: {
          label: s.nodes.map((n) => n.label),
          color: s.nodes.map((n) => n.color),
          pad: scalePx(11, scale, { min: 10, max: 20 }),
          thickness: scalePx(13, scale, { min: 12, max: 24 }),
          line: { color: neutral.hairline, width: scalePx(0.5, scale, { min: 0.5, max: 1 }) },
          hovertemplate: '%{label}: %{value} loci<extra></extra>',
        },
        link: {
          source: s.links.map((l) => l.source),
          target: s.links.map((l) => l.target),
          value: s.links.map((l) => l.value),
          color: s.links.map((l) => l.color),
          hovertemplate: '%{source.label} → %{target.label}: %{value} loci<extra></extra>',
        },
      },
    ]
    const layout = {
      autosize: true,
      margin: {
        l: scalePx(6, scale, { min: 6, max: 14 }),
        r: scalePx(6, scale, { min: 6, max: 14 }),
        t: scalePx(6, scale, { min: 6, max: 14 }),
        b: scalePx(6, scale, { min: 6, max: 14 }),
      },
      font: { family: fontFamily.sans, size: scalePx(11, scale, { min: 10, max: 17 }), color: neutral.text },
      paper_bgcolor: neutral.surface,
      plot_bgcolor: neutral.surface,
    }
    void plotly.react(sankeyEl, data, layout, CONFIG)
  })

  onMount(() => {
    let disposed = false
    let teardown: (() => void) | null = null
    const unobserveBar = barEl
      ? observeElementSize(barEl, (s) => (barSize = s), { fontsReady: true })
      : () => {}
    const unobserveSankey = sankeyEl
      ? observeElementSize(sankeyEl, (s) => (sankeySize = s), { fontsReady: true })
      : () => {}
    void import('plotly.js-dist-min').then((mod) => {
      if (disposed) return
      plotly = mod.default ?? (mod as unknown as PlotlyStatic)
      teardown = fitOnResize(plotly, [barEl, sankeyEl].filter(Boolean))
    })
    return () => {
      disposed = true
      unobserveBar()
      unobserveSankey()
      teardown?.()
    }
  })
</script>

{#snippet typeChips()}
  <!-- Regulation type — shown as chips, not a toggle (§2.2/§9③) -->
  <div class="mb-4 flex flex-wrap items-center gap-2">
    <span class="text-small text-muted">Regulation type:</span>
    {#each types as t (t.type)}
      {@const active = store.filter.type.has(t.type)}
      <button
        type="button"
        class="inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-caption font-medium transition-colors duration-150 ease-standard {active
          ? 'border-brand bg-surface-subtle font-semibold text-ink'
          : 'border-hairline bg-surface-subtle text-body hover:bg-surface'}"
        title="Filter by regulation mode ({t.type})"
        onclick={() => toggleType(t.type)}
      >
        {t.type}
        <span class="font-mono text-muted">{t.count}</span>
      </button>
    {/each}
  </div>
{/snippet}

{#snippet loading()}
  {#if store.status !== 'ready'}
    <div class="absolute inset-0 grid place-items-center">
      {#if store.status === 'error'}
        <p class="text-small text-muted">Locus data unavailable.</p>
      {:else}
        <Spinner label="Loading loci…" />
      {/if}
    </div>
  {/if}
{/snippet}

{#snippet barNotes()}
  <p class="mb-2 max-w-measure text-caption text-muted">
    Function of the regulated gene (from its EC number or text annotation):
    <span class="font-mono">aaRS</span> = aminoacyl-tRNA synthetase · biosynthesis = biosynthetic
    enzyme (transferase/lyase) · transporter = membrane transporter/permease · oxidoreductase =
    oxidation–reduction (redox) enzyme · unknown = no annotation.
  </p>
  <p class="mb-2 max-w-measure text-caption text-muted">
    Classification source: backed by an EC (Enzyme Commission) number · inferred from the gene's
    text annotation (<span class="font-mono">*</span>lower confidence) · or no annotation. Click a
    bar to cross-filter.
  </p>
  <!-- Provenance key (custom HTML — Plotly's own legend renders the per-point
       patterned bars white-on-transparent, i.e. invisible). The neutral swatches
       show the solid/hatched/dotted SHAPE; the bars carry the same shapes, tinted
       per func_class. -->
  <div class="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-caption text-muted">
    {#each TIERS as tier (tier.key)}
      <span class="inline-flex items-center gap-1.5">
        <span style={swatchStyle(tier.kind)} aria-hidden="true"></span>
        {tier.name}
      </span>
    {/each}
  </div>
{/snippet}

{#snippet barPanel()}
  <div class="min-w-0 {solo ? 'grid gap-x-8 gap-y-3 lg:grid-cols-[minmax(0,1fr)_18rem]' : 'lg:col-span-2'}">
    {#if !solo}
      <div>
        <div class="mb-1 flex items-center gap-1">
          <h3 class="text-small font-medium text-ink">By function class</h3>
          <InfoTip term="func_class" />
        </div>
        {@render barNotes()}
      </div>
    {/if}
    <div class="relative w-full {solo ? 'h-[clamp(18rem,52vh,34rem)]' : 'h-[clamp(14rem,34vh,18rem)]'}">
      <div bind:this={barEl} class="h-full w-full"></div>
      {@render loading()}
    </div>
    {#if solo}<div>{@render barNotes()}</div>{/if}
  </div>
{/snippet}

{#snippet sankeyPanel()}
  <div class="min-w-0 {solo ? 'grid gap-x-8 gap-y-3 lg:grid-cols-[minmax(0,1fr)_18rem]' : 'lg:col-span-3'}">
    {#if !solo}
      <h3 class="mb-1 text-small font-medium text-ink">Specifier → function coupling</h3>
    {/if}
    <div class="relative w-full {solo ? 'h-[clamp(22rem,64vh,46rem)] lg:order-first' : 'order-last h-[clamp(20rem,50vh,30rem)]'}">
      <div bind:this={sankeyEl} class="h-full w-full"></div>
      {@render loading()}
      {#if store.status === 'ready' && empty}
        <div class="absolute inset-0 grid place-items-center">
          <p class="text-small text-muted">No loci match the current filter.</p>
        </div>
      {/if}
    </div>
    <p class="mb-2 max-w-measure text-caption text-muted">
      Each band counts the loci whose specifier amino acid (left, colored by amino acid) regulates a
      given function class (right, in muted function-class colors). Width = number of loci, an observed
      association, not a cause.
    </p>
  </div>
{/snippet}

{#if view === 'bar'}
  <Card>{@render typeChips()}{@render barPanel()}</Card>
{:else if view === 'sankey'}
  <Card>{@render typeChips()}{@render sankeyPanel()}</Card>
{:else}
  <Card
    title="Regulated-operon breakdown"
    subtitle="Each T-box sits in the leader of a downstream gene or operon and toggles its expression by sensing the charging state of one cognate tRNA: uncharged tRNA, which builds up when its amino acid is scarce, flips the switch. Loci are grouped here by the function class of that regulated gene or operon (split by classification source). Observed associations only, no evolutionary direction is implied."
  >
    {@render typeChips()}
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-5">
      {@render barPanel()}
      {@render sankeyPanel()}
    </div>
  </Card>
{/if}
