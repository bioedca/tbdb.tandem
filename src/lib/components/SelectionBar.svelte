<script lang="ts">
  // The shared selection, shown on every chart page: how many loci the current filter keeps,
  // the active filters as removable chips, and the way back to the table. The charts filter
  // the ONE shared store (§7.3), so a selection made here is what the dataset table shows.
  import { link } from 'svelte-spa-router'
  import { store } from '../stores/filters.svelte'
  import { swatchBackground } from '../color'
  import { FACET_LABEL } from '../facets'
  import FacetChip from './FacetChip.svelte'
  import Button from './Button.svelte'
</script>

<div
  class="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-panel border border-hairline bg-surface-subtle px-4 py-2.5"
  aria-live="polite"
  data-selection-bar
>
  <p class="text-small text-muted">
    {#if store.isFiltered}Selection:{:else}No filter:{/if}
    <strong class="font-mono tabular-nums text-ink">{store.selected.length}</strong>
    of <span class="font-mono tabular-nums">{store.loci.length}</span> loci
  </p>
  {#if store.isFiltered}
    <div class="flex flex-wrap items-center gap-2">
      {#each store.activeFilters as f (f.facet + ':' + f.value)}
        <FacetChip
          label={FACET_LABEL[f.facet]}
          value={f.value}
          swatch={f.facet === 'specifier' ? swatchBackground(f.value) : undefined}
          onremove={() => store.toggleFacet(f.facet, f.value)}
        />
      {/each}
      <Button variant="ghost" onclick={() => store.reset()}>Clear all</Button>
    </div>
  {/if}
  <a
    use:link
    href="/"
    class="ml-auto text-small font-medium text-ink underline decoration-ink/35 underline-offset-[3px] transition-colors duration-150 ease-standard hover:decoration-ink"
  >
    {store.isFiltered ? `See these ${store.selected.length} loci in the table` : 'Open the dataset table'}
    <span aria-hidden="true">→</span>
  </a>
</div>
