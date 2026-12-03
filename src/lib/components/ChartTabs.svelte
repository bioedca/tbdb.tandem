<script lang="ts">
  // The chart switcher: one tab per dedicated chart page, shown under every chart masthead.
  import { link } from 'svelte-spa-router'
  import { CHART_PAGES, chartPath } from '../charts'

  let { current }: { current: string } = $props()
</script>

<nav
  class="tv-no-scrollbar -mx-1 flex items-center gap-1 overflow-x-auto border-b border-hairline px-1 text-small font-semibold"
  aria-label="Charts"
>
  {#each CHART_PAGES as c (c.slug)}
    <a
      use:link
      href={chartPath(c.slug)}
      class="-mb-px shrink-0 whitespace-nowrap border-b-2 px-2.5 py-2 transition-colors duration-150 ease-standard hover:text-ink {c.slug ===
      current
        ? 'border-ink text-ink'
        : 'border-transparent text-muted'}"
      aria-current={c.slug === current ? 'page' : undefined}
    >
      {c.label}
    </a>
  {/each}
</nav>
