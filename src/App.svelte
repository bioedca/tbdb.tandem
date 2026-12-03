<script lang="ts">
  import { onMount } from 'svelte'
  import Router, { link, router } from 'svelte-spa-router'
  import { routes } from './router'
  import { store } from './lib/stores/filters.svelte'
  import { navOverflowFade } from './lib/actions/navOverflowFade'
  import Spinner from './lib/components/Spinner.svelte'

  // Real nav (PLAN §7.2 routes); detail pages are reached from the table.
  const nav: { path: string; label: string; prefix?: string }[] = [
    { path: '/', label: 'Dataset' },
    { path: '/charts/specifier', label: 'Charts', prefix: '/charts' },
    { path: '/tree', label: 'Similarity map' },
    { path: '/cloud', label: '3D cloud' },
    { path: '/about', label: 'About & method' },
  ]

  // Boot the staged data load (PLAN §7.3): loci.json + summary.json gate first
  // paint; members.json loads in parallel. The router mounts once core is ready.
  onMount(() => {
    store.boot()
  })
</script>

<div class="tv-app flex min-h-screen flex-col text-body">
  <!-- Flat paper header with one hairline underneath (DESIGN.md): no bar, no gradient.
       The mark = one RNA strand folding into two stem-loops in a row (a tandem locus),
       on an ink tile; the second loop takes the on-dark tint. Same drawing as the favicon. -->
  <header class="border-b border-hairline">
    <div
      class="mx-auto flex max-w-content flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:gap-x-6 sm:px-6 sm:py-3.5"
    >
      <a href="/" use:link class="group flex shrink-0 items-center gap-2.5" aria-label="tbdb.tandem, home">
        <svg viewBox="0 0 32 32" class="size-7 shrink-0" aria-hidden="true">
          <rect width="32" height="32" rx="6" fill="var(--color-ink)" />
          <g fill="none" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
            <path d="M16 23.5H19.2V16.2a3.9 3.9 0 1 1 4.6 0V23.5H28.5" stroke="var(--color-brand-on-dark)" />
            <path d="M3.5 23.5H8.2V16.2a3.9 3.9 0 1 1 4.6 0V23.5H16" stroke="var(--color-chrome-fg)" />
          </g>
        </svg>
        <span class="flex items-baseline gap-2">
          <!-- Emphasis by tone, not weight or hue: the suffix steps down to the muted ink. -->
          <span class="text-h2 font-bold text-ink">tbdb<span class="text-muted">.tandem</span></span>
          <span class="hidden text-caption font-medium text-muted sm:inline"
            >tandem T-box explorer</span
          >
        </span>
      </a>

      <!-- On phones the nav wraps to its own full-width row and scrolls horizontally
           (all five labels stay reachable); on ≥sm it sits inline beside the wordmark.
           `navOverflowFade` adds a directional edge fade when the row overflows (so the
           swiped-off "About & method" is discoverable), gated reflow-free with pretext. -->
      <nav
        use:navOverflowFade={{ font: '600 14px "IBM Plex Sans Variable"', gap: 4, itemPad: 20 }}
        class="tv-no-scrollbar -mx-1 flex w-full items-center gap-1 overflow-x-auto px-1 py-1.5 -my-1 text-small font-semibold sm:mx-0 sm:w-auto sm:overflow-visible sm:px-0"
        aria-label="Primary"
      >
        {#each nav as item (item.path)}
          {@const active = item.prefix
            ? router.location.startsWith(item.prefix)
            : router.location === item.path || (item.path === '/' && router.location === '/browse')}
          <a
            href={item.path}
            use:link
            class="shrink-0 whitespace-nowrap rounded-md px-2.5 py-1.5 transition-colors duration-150 ease-standard hover:text-ink"
            class:bg-surface-subtle={active}
            class:text-ink={active}
            class:text-muted={!active}
            aria-current={active ? 'page' : undefined}
          >
            {item.label}
          </a>
        {/each}
      </nav>
    </div>
  </header>

  <main class="mx-auto w-full max-w-content flex-1 px-4 py-6 sm:px-6 sm:py-8">
    {#if store.status === 'error'}
      <div
        role="alert"
        class="rounded-panel border border-hairline bg-surface p-6 text-small text-muted"
      >
        <p class="font-medium text-ink">Couldn't load the dataset.</p>
        <p class="mt-1">{store.error}</p>
      </div>
    {:else if store.status === 'ready'}
      <Router {routes} />
    {:else}
      <div class="flex min-h-[40vh] items-center justify-center">
        <Spinner size={28} label="Loading tbdb.tandem data…" />
      </div>
    {/if}
  </main>

  <!-- Per-page attribution footer (PLAN §11.4, §8): Data: TBDB → citing page. -->
  <footer class="border-t border-hairline text-muted">
    <div
      class="mx-auto flex max-w-content flex-wrap items-center justify-between gap-2 px-4 py-4 text-caption sm:px-6"
    >
      <span>tbdb.tandem, a companion to <span class="font-mono">tbdb.io</span></span>
      <span class="inline-flex items-center gap-1 whitespace-nowrap">
        Data:
        <a
          href="https://tbdb.io/citing.html"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-0.5 font-medium whitespace-nowrap text-ink underline decoration-ink/35 underline-offset-[3px] transition-colors duration-150 ease-standard hover:decoration-ink"
        >
          TBDB<span class="sr-only"> (opens in a new tab)</span>
          <svg viewBox="0 0 16 16" class="size-3 shrink-0" aria-hidden="true"
            ><path
              d="M6 3.5H4.5A1.5 1.5 0 0 0 3 5v6.5A1.5 1.5 0 0 0 4.5 13H11a1.5 1.5 0 0 0 1.5-1.5V10M9.5 3.5H13V7M13 3.5L7.5 9"
              stroke="currentColor"
              stroke-width="1.3"
              stroke-linecap="round"
              stroke-linejoin="round"
              fill="none"
            /></svg
          >
        </a>
      </span>
    </div>
  </footer>
</div>
