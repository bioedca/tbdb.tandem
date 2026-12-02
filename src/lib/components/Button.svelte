<script lang="ts">
  // Primary / ghost button. Primary = ink fill with paper text; ghost = a 1px outline
  // at control contrast that firms up to ink on hover. No shadows (DESIGN.md). Motion is brief (§8.4) and neutralized under prefers-reduced-motion
  // by the global rule in app.css. Focus ring comes from the global :focus-visible.
  import type { Snippet } from 'svelte'

  let {
    variant = 'primary',
    type = 'button',
    disabled = false,
    title,
    onclick,
    children,
    class: klass = '',
  }: {
    variant?: 'primary' | 'ghost'
    type?: 'button' | 'submit' | 'reset'
    disabled?: boolean
    title?: string
    onclick?: (e: MouseEvent) => void
    children?: Snippet
    class?: string
  } = $props()

  const base =
    'inline-flex items-center justify-center gap-2 rounded-md border px-3.5 py-2 text-small font-semibold ' +
    'transition-colors duration-200 ease-standard disabled:cursor-not-allowed disabled:opacity-45'
  const variants = {
    primary:
      'border-brand bg-brand text-page enabled:hover:border-brand-strong enabled:hover:bg-brand-strong enabled:hover:underline underline-offset-[3px]',
    ghost:
      'border-control bg-transparent text-ink enabled:hover:border-brand enabled:hover:bg-surface-subtle',
  } as const
</script>

<button {type} {disabled} {title} {onclick} class="{base} {variants[variant]} {klass}">
  {@render children?.()}
</button>
