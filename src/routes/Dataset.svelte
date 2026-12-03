<script lang="ts">
  // Entry page — the dataset table and nothing else (the full faceted table + CSV export,
  // PLAN §7.2). Every chart lives on its own page under /charts; they all filter the ONE
  // shared store (§7.3), so a selection made on a chart page is what this table lists.
  import { link } from 'svelte-spa-router'
  import FacetTable from '../lib/components/FacetTable.svelte'
  import PageHeader from '../lib/components/PageHeader.svelte'
  import { CHART_PAGES, chartPath } from '../lib/charts'
</script>

<section class="space-y-6">
  <PageHeader title="Dataset">
    <p class="max-w-measure text-lead text-body">
      A <strong class="font-medium text-ink">T-box riboswitch</strong> is a regulatory RNA in a bacterial
      mRNA leader that senses whether its cognate tRNA is charged with its amino acid, switching the
      downstream gene on when that amino acid is scarce. A
      <strong class="font-medium text-ink">tandem</strong> locus stacks two or more T-box elements in one
      leader. This table lists all 470 such loci.
    </p>
    {#snippet aside()}
      <p class="max-w-measure text-small text-muted">
        Sort any column, stack filters, search, and export the current selection as CSV. Click a row
        for its locus detail. A filter set here carries over to the
        <a
          use:link
          href={chartPath(CHART_PAGES[0].slug)}
          class="font-medium text-brand underline decoration-brand/35 underline-offset-[3px] transition-colors duration-150 ease-standard hover:decoration-brand"
          >charts</a
        >, and a selection made in a chart narrows this table. New here? Start with
        <a
          use:link
          href="/about"
          class="font-medium text-brand underline decoration-brand/35 underline-offset-[3px] transition-colors duration-150 ease-standard hover:decoration-brand"
          >About &amp; method</a
        >.
      </p>
    {/snippet}
  </PageHeader>

  <FacetTable height="clamp(26rem, 72vh, 56rem)" />
</section>
