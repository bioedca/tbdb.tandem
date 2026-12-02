<script lang="ts">
  // Card / panel — the single surface treatment: the lightest surface, a 9px radius and
  // a 1px hairline. No shadow; depth is the hairline and the paper around it. Used for KPI tiles, viz panels, detail
  // blocks. Optional title/subtitle header and a top-right `actions` snippet.
  import type { Snippet } from 'svelte'

  let {
    title,
    subtitle,
    actions,
    children,
    class: klass = '',
    titleClass = 'text-h2',
  }: {
    title?: string
    subtitle?: string
    actions?: Snippet
    children?: Snippet
    class?: string
    /** Heading size class. Defaults to `text-h2` — the single, gently-fluid section/card
     *  title tier used app-wide. Override only for a deliberately different surface. */
    titleClass?: string
  } = $props()
</script>

<section
  class="rounded-panel border border-hairline bg-surface {klass}"
>
  {#if title || subtitle || actions}
    <header class="flex items-start justify-between gap-4 border-b border-hairline px-5 py-4 sm:px-6">
      <div class="min-w-0">
        {#if title}<h2 class="{titleClass} text-ink">{title}</h2>{/if}
        <!-- Cap the subtitle at the shared reading measure so long explanatory lines
             wrap to a comfortable length instead of running the full panel width. -->
        {#if subtitle}<p class="mt-1 max-w-measure text-small text-muted">{subtitle}</p>{/if}
      </div>
      {#if actions}<div class="shrink-0">{@render actions()}</div>{/if}
    </header>
  {/if}
  <div class="px-5 py-5 sm:px-6">
    {@render children?.()}
  </div>
</section>
