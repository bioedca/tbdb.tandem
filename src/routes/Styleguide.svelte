<script lang="ts">
  // DEV-ONLY design-system review surface. Renders the tokens (DESIGN.md: sage paper and
  // forest ink), the palettes, every shared component with its states, the measured text
  // contrast on each surface, and the live chrome⟂data disjointness proof. Not registered
  // in production (see router.ts).
  import { brand, neutral } from '../lib/design/tokens'
  import {
    SPECIFIER_GROUPS,
    SPECIFIER_COLORS,
    UNKNOWN_SPECIFIER_COLOR,
    PHYLUM_COLORS,
    PHYLUM_DEFAULT_COLOR,
    swatchBackground,
    assertChromeDataDisjoint,
    contrastRatio,
  } from '../lib/color'
  import Card from '../lib/components/Card.svelte'
  import PageHeader from '../lib/components/PageHeader.svelte'
  import Button from '../lib/components/Button.svelte'
  import Badge from '../lib/components/Badge.svelte'
  import FacetChip from '../lib/components/FacetChip.svelte'
  import Kpi from '../lib/components/Kpi.svelte'
  import KpiStrip from '../lib/components/KpiStrip.svelte'
  import FacetTable from '../lib/components/FacetTable.svelte'
  import InfoTip from '../lib/components/InfoTip.svelte'
  import Spinner from '../lib/components/Spinner.svelte'
  import TbdbLink from '../lib/components/TbdbLink.svelte'
  import NoPolarityBanner from '../lib/components/NoPolarityBanner.svelte'
  import TandemArchitecture from '../lib/components/architecture/TandemArchitecture.svelte'
  import ElementComparison from '../lib/components/ElementComparison.svelte'
  import { store } from '../lib/stores/filters.svelte'

  const proof = assertChromeDataDisjoint()

  // Architecture / comparison showcase (S2.1). Reads real loci from the store and
  // lazily pulls identity.json so the panel's %-identity populates. Covers a pair,
  // a triple, a mixed two-tone locus, and a collapse-recovered shared-leader locus.
  $effect(() => {
    void store.ensureIdentity()
  })
  // pair · triple · mixed shared-leader · mixed ILE;LEU · nested overlap (+ normal
  // spacer) · mixed partial overlap · loop-only member (s1 absent, s1_loop present).
  const ARCH_SHOWCASE = ['T0001', 'T0062', 'T0342', 'T0003', 'T0079', 'T0210', 'T0395']
  const archCases = $derived(
    ARCH_SHOWCASE.map((id) => ({
      id,
      locus: store.loci.find((l) => l.tandem_id === id) ?? null,
      members: store.membersByLocus.get(id) ?? [],
      pairs: store.identityByLocus?.get(id) ?? [],
    })).filter((c) => c.locus && c.members.length > 0),
  )

  // The ramp, top → bottom (mirrors app.css @theme + tokens.ts `type`): one page-title
  // tier (hero) and one section-title tier (h2); `display` is the big mono data number.
  const typeRamp = [
    { cls: 'text-hero text-ink', label: 'hero', spec: '28–38 / 600 / 1.12', sample: 'Similarity map' },
    { cls: 'text-display font-mono text-ink', label: 'display', spec: '26–34 / 500 / 1.05', sample: '470 · 949 · 488' },
    { cls: 'text-h2 text-ink', label: 'h2', spec: '18–21 / 600 / 1.25', sample: 'Regulated-operon breakdown' },
    { cls: 'text-lead text-muted', label: 'lead', spec: '17–18 / 400 / 1.6', sample: 'A tandem locus stacks two or more T-box elements in one leader.' },
    // base default size (no text-body size utility)
    { cls: 'text-body', label: 'body', spec: '16 / 400 / 1.5', sample: 'Each element senses one amino acid through the specifier codon in its Stem I.' },
    { cls: 'text-small text-body', label: 'small', spec: '14 / 400 / 1.43', sample: 'Showing 470 of 470 loci' },
    { cls: 'text-caption text-muted', label: 'caption', spec: '12 / 400 / 1.33', sample: 'Elements numbered in 5′→3′ order.' },
    {
      cls: 'font-mono text-caption font-medium uppercase tracking-[0.06em] text-muted',
      label: 'data label',
      spec: '12 / 500 / caps',
      sample: 'Intra-locus pairs',
    },
  ]

  // Interactive ink (the proof's "brand accents") and the neutral paper base.
  const inks = [
    { name: 'brand', hex: brand.accent, role: 'links, primary fill, active state, focus ring' },
    { name: 'brand-strong', hex: brand.accentStrong, role: 'hover and pressed' },
    { name: 'brand-subtle', hex: brand.accentSubtle, role: 'pressed and selected wells' },
    { name: 'brand-on-dark', hex: brand.onDark, role: 'marks on an ink surface' },
  ]
  const neutrals = [
    { name: 'ink', hex: neutral.ink, role: 'headings, strong text, numbers' },
    { name: 'body', hex: neutral.text, role: 'body text' },
    { name: 'muted', hex: neutral.muted, role: 'secondary text, labels' },
    { name: 'control', hex: neutral.control, role: 'input and button outlines' },
    { name: 'hairline-strong', hex: neutral.hairlineStrong, role: 'chip and badge outlines' },
    { name: 'hairline', hex: neutral.hairline, role: 'rules and panel borders' },
    { name: 'surface-subtle', hex: neutral.surfaceSubtle, role: 'table heads, control strips' },
    { name: 'page', hex: neutral.page, role: 'page background' },
    { name: 'surface-raised', hex: neutral.surfaceRaised, role: 'row hover, inner wells' },
    { name: 'surface', hex: neutral.surface, role: 'panels; charts live here' },
  ]

  // Measured WCAG contrast of each text colour on each surface it can sit on. AA needs
  // 4.5:1 for text; the control outline needs 3:1 as a non-text boundary.
  const surfaces = [
    { name: 'surface', hex: neutral.surface },
    { name: 'surface-raised', hex: neutral.surfaceRaised },
    { name: 'page', hex: neutral.page },
    { name: 'surface-subtle', hex: neutral.surfaceSubtle },
  ]
  const foregrounds = [
    { name: 'ink / brand', hex: neutral.ink, min: 4.5 },
    { name: 'body', hex: neutral.text, min: 4.5 },
    { name: 'muted', hex: neutral.muted, min: 4.5 },
    { name: 'control (outline)', hex: neutral.control, min: 3 },
  ]
  const onInk = [
    { name: 'page on ink', ratio: contrastRatio(neutral.chromeFg, neutral.ink) },
    { name: 'brand-on-dark on ink', ratio: contrastRatio(brand.onDark, neutral.ink) },
    { name: 'page on brand-strong', ratio: contrastRatio(neutral.page, brand.accentStrong) },
  ]

  const phyla = [...Object.entries(PHYLUM_COLORS), ['(unassigned)', PHYLUM_DEFAULT_COLOR]] as [
    string,
    string,
  ][]

  let removed = $state(false)
  let segment = $state<'locus' | 'element'>('locus')
</script>

<div class="space-y-8">
  <PageHeader title="Design system">
    <p class="max-w-measure text-lead text-muted">
      Sage paper and forest ink: hairlines in place of shadows, IBM Plex Sans for the interface, mono
      reserved for data. A dev-only review surface at <code class="font-mono text-small text-ink"
        >/styleguide</code
      >.
    </p>
  </PageHeader>

  <Card
    title="Chrome and data stay apart"
    subtitle="The proof in color.ts, run live. Interactive ink is gated by hue; every neutral is gated by saturation."
  >
    <dl class="grid items-end gap-x-10 gap-y-6 text-small sm:grid-cols-3">
      <div>
        <dt class="text-muted">Ink hue gap to the nearest specifier (20° required)</dt>
        <dd class="mt-1 font-mono text-display text-ink">{proof.minHueGap.toFixed(1)}°</dd>
      </div>
      <div>
        <dt class="text-muted">Most saturated neutral against the least saturated specifier</dt>
        <dd class="mt-1 font-mono text-display text-ink">
          {proof.maxNeutralSaturation.toFixed(2)} &lt; {proof.minDataSaturation.toFixed(2)}
        </dd>
      </div>
      <div>
        <dt class="text-muted">Nearest chrome to specifier distance in sRGB (not gated)</dt>
        <dd class="mt-1 font-mono text-display text-ink">{proof.minRgbDistance.toFixed(0)}</dd>
      </div>
    </dl>
    <p class="mt-5 flex items-center gap-2 border-t border-hairline pt-4 text-small text-body">
      <Badge variant="high">passes</Badge>
      All three clauses hold: no shared hex, the hue gate and the saturation gate.
    </p>
  </Card>

  <Card title="Typography" subtitle="IBM Plex Sans for the interface, IBM Plex Mono for data. Both self-hosted.">
    <div class="space-y-3">
      {#each typeRamp as t (t.label)}
        <div class="grid items-baseline gap-x-4 gap-y-0.5 sm:grid-cols-[13rem_1fr]">
          <span class="font-mono text-caption text-muted"
            >{t.label} <span class="text-body">{t.spec}</span></span
          >
          <span class="{t.cls} min-w-0">{t.sample}</span>
        </div>
      {/each}
      <div class="grid items-baseline gap-x-4 gap-y-0.5 sm:grid-cols-[13rem_1fr]">
        <span class="font-mono text-caption text-muted">mono <span class="text-body">16 / 400 / 1.5</span></span>
        <span class="min-w-0 font-mono text-ink">CP045927:1984088–1984287 · GYROCCC · ΔΔG −15.0</span>
      </div>
    </div>
  </Card>

  <Card
    title="Ink and paper"
    subtitle="There is no chromatic accent. Interaction is marked by ink, weight, underline, border or fill."
  >
    <div class="space-y-6">
      {#each [{ title: 'Interactive ink', list: inks }, { title: 'Neutral base', list: neutrals }] as group (group.title)}
        <div>
          <h3 class="mb-2 text-small font-semibold text-ink">{group.title}</h3>
          <ul class="grid gap-x-6 gap-y-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
            {#each group.list as c (c.name)}
              <li class="flex items-center gap-3">
                <span
                  class="size-10 shrink-0 rounded-md border border-hairline-strong"
                  style:background={c.hex}
                ></span>
                <span class="min-w-0">
                  <span class="block text-small font-semibold text-ink"
                    >{c.name} <span class="font-mono text-caption font-normal text-muted">{c.hex}</span></span
                  >
                  <span class="block text-caption text-muted">{c.role}</span>
                </span>
              </li>
            {/each}
          </ul>
        </div>
      {/each}
    </div>
  </Card>

  <Card
    title="Text contrast on every surface"
    subtitle="WCAG ratios, measured live. Text needs 4.5:1; the control outline needs 3:1."
  >
    <div class="overflow-x-auto">
      <table class="w-full min-w-[32rem] border-collapse text-small">
        <thead>
          <tr class="border-b border-hairline text-left text-caption text-muted">
            <th scope="col" class="py-2 pr-4 font-medium">Foreground</th>
            {#each surfaces as sf (sf.name)}
              <th scope="col" class="px-3 py-2 font-medium">{sf.name}</th>
            {/each}
          </tr>
        </thead>
        <tbody>
          {#each foregrounds as fg (fg.name)}
            <tr class="border-b border-hairline">
              <th scope="row" class="py-2 pr-4 text-left font-medium text-ink">
                <span class="mr-2 inline-block size-3 rounded-sm align-[-1px]" style:background={fg.hex} aria-hidden="true"></span>{fg.name}
              </th>
              {#each surfaces as sf (sf.name)}
                {@const r = contrastRatio(fg.hex, sf.hex)}
                <td class="px-3 py-2" style:background={sf.hex}>
                  <span class="font-mono text-ink">{r.toFixed(2)}</span>
                  <span class="ml-1 text-caption text-muted">{r >= fg.min ? 'passes' : 'fails'}</span>
                </td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
    <p class="mt-3 text-caption text-muted">
      On ink:
      {#each onInk as o, i (o.name)}{i ? ' · ' : ' '}{o.name} <span class="font-mono text-ink">{o.ratio.toFixed(2)}</span>{/each}
    </p>
  </Card>

  <Card title="Specifier data palette" subtitle="Twenty amino acids grouped by biochemistry, grey for unknown, a two-tone split for mixed loci. Untouched by the restyle.">
    <div class="space-y-4">
      {#each SPECIFIER_GROUPS as group (group.name)}
        <div>
          <h3 class="mb-1.5 text-caption font-medium text-muted">{group.name}</h3>
          <div class="flex flex-wrap gap-2">
            {#each group.members as aa (aa)}
              <div class="w-16">
                <div
                  class="h-10 rounded-sm ring-1 ring-ink/10"
                  style:background={SPECIFIER_COLORS[aa]}
                ></div>
                <div class="mt-1 font-mono text-caption text-ink">{aa}</div>
              </div>
            {/each}
          </div>
        </div>
      {/each}
      <div class="flex flex-wrap items-end gap-2 border-t border-hairline pt-3">
        <div class="w-16">
          <div class="h-10 rounded-sm ring-1 ring-ink/10" style:background={UNKNOWN_SPECIFIER_COLOR}></div>
          <div class="mt-1 font-mono text-caption text-ink">?</div>
        </div>
        <div class="w-16">
          <div class="h-10 rounded-sm ring-1 ring-ink/10" style:background={swatchBackground('ILE;LEU')}></div>
          <div class="mt-1 font-mono text-caption text-ink">ILE;LEU</div>
        </div>
        <div class="w-16">
          <div class="h-10 rounded-sm ring-1 ring-ink/10" style:background={swatchBackground('GLY;TRP')}></div>
          <div class="mt-1 font-mono text-caption text-ink">GLY;TRP</div>
        </div>
      </div>
    </div>
  </Card>

  <Card title="Phylum context ramp" subtitle="A separate, quiet scale for the tree's phylum ring. It never competes with the specifier colours.">
    <div class="flex flex-wrap gap-3">
      {#each phyla as [name, hex] (name)}
        <div class="w-32">
          <div class="h-10 rounded-sm border border-hairline" style:background={hex}></div>
          <div class="mt-1 text-caption text-ink">{name}</div>
        </div>
      {/each}
    </div>
  </Card>

  <section class="space-y-5">
    <div>
      <h2 class="text-h2 text-ink">Components</h2>
      <p class="mt-1 text-small text-muted">The shared set, with its states.</p>
    </div>
    <div class="space-y-7 border-t border-hairline pt-6">
      <div>
        <h3 class="mb-2 text-small font-semibold text-ink">Buttons and links</h3>
        <div class="flex flex-wrap items-center gap-3">
          <Button>Download script</Button>
          <Button variant="ghost">Export CSV</Button>
          <Button disabled>Primary, disabled</Button>
          <Button variant="ghost" disabled>Ghost, disabled</Button>
          <TbdbLink href="https://tbdb.io/tboxes/GYROCCC.html">tbdb.io / GYROCCC</TbdbLink>
          <Spinner />
        </div>
      </div>

      <div>
        <h3 class="mb-2 text-small font-semibold text-ink">Segmented control</h3>
        <!-- The pattern the tree and cloud controls use: a sage strip, the active tab an ink pill. -->
        <div class="inline-flex gap-0.5 rounded-md bg-surface-subtle p-0.5" role="group" aria-label="View">
          {#each ['locus', 'element'] as const as v (v)}
            <button
              type="button"
              aria-pressed={segment === v}
              onclick={() => (segment = v)}
              class="rounded-sm px-3 py-1.5 text-small font-semibold capitalize transition-colors duration-150 ease-standard {segment === v
                ? 'bg-brand text-page'
                : 'text-body hover:bg-ink/10 hover:text-ink'}"
            >{v}</button>
          {/each}
        </div>
      </div>

      <div>
        <h3 class="mb-2 text-small font-semibold text-ink">Navigation and input</h3>
        <!-- Static specimens of states the live header and table only show in use. -->
        <div class="flex flex-wrap items-center gap-x-6 gap-y-3">
          <div class="flex items-center gap-1 text-small font-semibold">
            <span class="rounded-md bg-surface-subtle px-2.5 py-1.5 text-ink">Current page</span>
            <span class="rounded-md px-2.5 py-1.5 text-muted">Other page</span>
          </div>
          <label class="flex items-center gap-2 text-small text-muted">
            Text input
            <input
              type="text"
              value="Bacillus"
              class="w-44 rounded-md border border-control bg-surface px-3 py-2 text-small font-medium text-ink"
            />
          </label>
          <span class="rounded-md border border-brand bg-surface-subtle px-3 py-2 text-small font-semibold text-ink"
            >Active facet <span class="ml-1 rounded-sm bg-brand px-1.5 py-0.5 font-mono text-caption text-page">2</span></span
          >
        </div>
        <p class="mt-3 text-small text-muted">No loci match the current filters.</p>
      </div>

      <div>
        <h3 class="mb-2 text-small font-semibold text-ink">Badges</h3>
        <div class="flex flex-wrap items-center gap-2">
          <Badge variant="high" />
          <Badge variant="low" />
          <Badge variant="unknown" />
          <Badge variant="inferred" />
        </div>
      </div>

      <div>
        <h3 class="mb-2 text-small font-semibold text-ink">Facet chips</h3>
        <div class="flex flex-wrap items-center gap-2">
          <FacetChip label="Specifier" value="TRP" swatch={swatchBackground('TRP')} onremove={() => {}} />
          <FacetChip label="Specifier" value="ILE;LEU" swatch={swatchBackground('ILE;LEU')} onremove={() => {}} />
          <FacetChip label="Phylum" value="Firmicutes" onremove={() => {}} />
          {#if !removed}
            <FacetChip label="Confidence" value="high" onremove={() => (removed = true)} />
          {:else}
            <span class="text-small text-muted">Chip removed.</span>
          {/if}
        </div>
      </div>

      <div>
        <h3 class="mb-2 flex items-center gap-1.5 text-small font-semibold text-ink">
          Definition tip <InfoTip term="specifier" />
        </h3>
        <p class="max-w-measure text-small text-muted">
          Hover, focus or tap the mark beside a term. The definition opens on an ink surface.
        </p>
      </div>

      <div>
        <h3 class="mb-2 text-small font-semibold text-ink">KPI cells</h3>
        <div class="overflow-hidden rounded-panel border border-hairline">
          <div class="grid grid-cols-2 gap-px bg-hairline sm:grid-cols-4">
            <Kpi label="Loci" value={470} hint="tandem T-box loci" term="locus" />
            <Kpi label="Members" value={949} hint="individual T-box elements" term="element" />
            <Kpi label="Intra-locus pairs" value={488} hint="within a locus" />
            <Kpi label="Similarity-map tips" value={847} hint="Stem I length-gated" />
          </div>
        </div>
      </div>

      <div>
        <h3 class="mb-2 text-small font-semibold text-ink">Note</h3>
        <NoPolarityBanner />
      </div>
    </div>
  </section>

  <section class="space-y-3">
    <h2 class="text-h2 text-ink">KPI strip</h2>
    <KpiStrip />
  </section>

  <section class="space-y-3">
    <h2 class="text-h2 text-ink">Faceted table</h2>
    <FacetTable />
  </section>

  <Card
    title="Tandem architecture + element comparison"
    subtitle="The signature view, drawn to scale, biological 5′→3′. Each element is tinted by its own specifier."
  >
    <div class="space-y-8">
      {#each archCases as c (c.id)}
        {@const l = c.locus!}
        <div class="space-y-2">
          <div class="flex flex-wrap items-center gap-2 text-small">
            <span class="font-mono font-medium text-ink">{c.id}</span>
            <span class="inline-flex items-center gap-1.5">
              <span class="size-3 rounded-sm ring-1 ring-ink/10" style:background={swatchBackground(l.specifier_aa)} aria-hidden="true"></span>
              <span class="font-mono text-ink">{l.specifier_aa ?? '?'}</span>
            </span>
            <span class="text-muted">· {l.same_specifier ? 'same' : 'mixed'} · {l.strand} strand · {l.n_cores} elements · {l.type}</span>
          </div>
          <TandemArchitecture
            members={c.members}
            strand={l.strand}
            funcClass={l.func_class}
            funcSource={l.func_source}
            downstreamGene={l.downstream_gene}
          />
          <ElementComparison members={c.members} pairs={c.pairs} />
        </div>
      {/each}
      {#if archCases.length === 0}
        <Spinner label="Loading loci…" />
      {/if}
    </div>
  </Card>
</div>
