<script lang="ts">
  // Badge (PLAN §8.5): confidence high/low · `?` (unknown) · text-inferred `*`.
  // Deliberately CHROME-only colors (neutral + brand) — never a specifier hue —
  // so a flag never reads as a data swatch (§8.2 invariant). Children override
  // the default label text.
  import type { Snippet } from 'svelte'

  let {
    variant,
    title,
    children,
  }: {
    variant: 'high' | 'low' | 'unknown' | 'inferred'
    title?: string
    children?: Snippet
  } = $props()

  // Token-backed chrome only (no specifier hue): a caution amber/orange would
  // collide with MET/THR, so low/unknown stay on the neutral surface tokens.
  const styles = {
    // high confidence — the one filled badge: sage tint, ink text
    high: 'bg-surface-subtle text-ink border-hairline-strong',
    // low confidence — outline only, body text
    low: 'bg-transparent text-body border-hairline-strong',
    // unknown specifier `?` — outline only, muted
    unknown: 'bg-transparent text-muted border-hairline-strong',
    // text-inferred `func_class` — outline only, paired with the `*` marker
    inferred: 'bg-transparent text-muted border-hairline-strong',
  } as const

  const defaultLabel = {
    high: 'high',
    low: 'low',
    unknown: '?',
    inferred: 'inferred*',
  } as const

  const defaultTitle = {
    high: 'High-confidence locus',
    low: 'Low-confidence locus',
    unknown: 'Unknown / unresolved specifier',
    inferred: "Function class inferred from downstream annotation text, not an EC (Enzyme Commission) number",
  } as const
</script>

<span
  class="inline-flex items-center gap-1 rounded-sm border px-1.5 py-0.5 text-caption font-semibold {styles[
    variant
  ]}"
  title={title ?? defaultTitle[variant]}
>
  {#if children}{@render children()}{:else}{defaultLabel[variant]}{/if}
</span>
