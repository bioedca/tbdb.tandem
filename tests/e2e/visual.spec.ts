import { test, expect } from '@playwright/test'
import { gotoRoute } from './_helpers'

// Visual regression (PLAN §10.5): pixel-snapshot the DETERMINISTIC surfaces only —
// the dataset entry page and a chart page (chrome/layout), the architecture diagram
// (deterministic SVG), and the tree (fixed FastTree seed + fixed equal-angle layout).
// EXCLUDED: the force-directed fornac RNA (non-deterministic — asserted by
// presence/fallback in locus.spec.ts, not pixels); Plotly chart internals are
// masked here and asserted via DOM/cross-filter checks elsewhere. Baselines are
// generated + compared in the CI Linux container with the self-hosted fonts; a
// small maxDiffPixelRatio (playwright.config.ts) absorbs sub-pixel AA noise.

async function fontsReady(page: import('@playwright/test').Page): Promise<void> {
  await page.evaluate(async () => {
    await document.fonts.ready
  })
}

test.describe('Visual regression', () => {
  test('architecture diagram (T0342)', async ({ page }) => {
    await gotoRoute(page, '/locus/T0342')
    const arch = page.locator('figure.tv-arch')
    // The main diagram svg carries role="img"; the legend glyph svgs are aria-hidden.
    await expect(arch.locator('svg[role="img"]')).toBeVisible({ timeout: 30_000 })
    // T0342 resolves trpE → the downstream gene draws TO SCALE once the NCBI context loads. Wait for
    // that settled state (not the first schematic frame) so the pixel baseline is deterministic.
    await expect(arch).toHaveAttribute('data-arch-scale', 'to-scale', { timeout: 30_000 })
    await fontsReady(page)
    await expect(arch).toHaveScreenshot('architecture-T0342.png')
  })

  test('similarity tree (main, locus-collapse)', async ({ page }) => {
    await gotoRoute(page, '/tree')
    const tips = page.locator('.tv-phylotree circle.tv-tip')
    await expect(tips.first()).toBeVisible({ timeout: 30_000 })
    // Let the (deterministic) equal-angle layout settle to its full tip set.
    await expect.poll(async () => tips.count(), { timeout: 30_000 }).toBeGreaterThan(100)
    await fontsReady(page)
    await expect(page.locator('.tv-phylotree')).toHaveScreenshot('tree-main.png')
  })

  test('dataset entry page chrome/layout (table body masked)', async ({ page }) => {
    await gotoRoute(page, '/')
    await expect(page.locator('.tabulator-row').first()).toBeVisible({ timeout: 30_000 })
    await fontsReady(page)
    // The PageHeader hero (`use:fitText`) sizes itself with pretext once fonts settle; await its
    // `data-fitted` settle signal so the snapshot captures the final size, never a mid-fit frame.
    // The intro lead + helper hold a static reading measure (no fit), so fonts-ready covers them.
    await expect(page.getByRole('heading', { level: 1, name: 'Dataset' })).toHaveAttribute(
      'data-fitted',
      '',
    )
    await expect(page).toHaveScreenshot('dataset.png', {
      fullPage: true,
      mask: [page.locator('.tabulator-tableholder')],
    })
  })

  test('chart page chrome/layout (chart masked)', async ({ page }) => {
    await gotoRoute(page, '/charts/pairs')
    // Members ready (three-element panel) and the matrix rendered, so the masked region is
    // stable (no spinner→chart shift behind the mask).
    await expect(page.getByRole('heading', { name: 'Three-element loci' })).toBeVisible({
      timeout: 30_000,
    })
    await expect(page.locator('.js-plotly-plot')).toHaveCount(1)
    await fontsReady(page)
    await expect(
      page.getByRole('heading', { level: 1, name: 'Element-pair matrix' }),
    ).toHaveAttribute('data-fitted', '')
    await expect(page).toHaveScreenshot('chart-pairs.png', {
      fullPage: true,
      mask: [page.locator('.js-plotly-plot')],
    })
  })
})
