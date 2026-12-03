<script lang="ts">
  // /charts/:chart — one graph per page. Every chart filters the ONE shared store (§7.3),
  // so the SelectionBar shows what the dataset table (the entry page) will list.
  import { replace } from 'svelte-spa-router'
  import { CHART_PAGES, chartPath } from '../lib/charts'
  import PageHeader from '../lib/components/PageHeader.svelte'
  import ChartTabs from '../lib/components/ChartTabs.svelte'
  import SelectionBar from '../lib/components/SelectionBar.svelte'
  import SpecificityChart from '../lib/components/SpecificityChart.svelte'
  import SpecPhylumHeatmap from '../lib/components/SpecPhylumHeatmap.svelte'
  import OperonBreakdown from '../lib/components/OperonBreakdown.svelte'
  import TripleLociPanel from '../lib/components/TripleLociPanel.svelte'

  let { params = {} }: { params?: { chart?: string } } = $props()
  const page = $derived(CHART_PAGES.find((c) => c.slug === params.chart))

  // `/charts` and unknown slugs land on the first chart.
  $effect(() => {
    if (!page) void replace(chartPath(CHART_PAGES[0].slug))
  })
</script>

{#if page}
  <section class="space-y-6">
    <ChartTabs current={page.slug} />
    {#key page.slug}
      <PageHeader title={page.title}>
        <p class="max-w-measure text-lead text-muted">{page.lead}</p>
      </PageHeader>
      <SelectionBar />
      {#if page.slug === 'specifier'}
        <SpecificityChart view="bar" />
      {:else if page.slug === 'pairs'}
        <SpecificityChart view="matrix" />
        <TripleLociPanel />
      {:else if page.slug === 'phylum'}
        <SpecPhylumHeatmap solo />
      {:else if page.slug === 'function'}
        <OperonBreakdown view="bar" />
      {:else if page.slug === 'coupling'}
        <OperonBreakdown view="sankey" />
      {/if}
    {/key}
  </section>
{/if}
