import { test, expect } from '@playwright/test'
import {
  gotoRoute,
  clickMatrixCell,
  readMatrixCell,
  selectionCount,
  shownCount,
} from './_helpers'

// Chart pages (PLAN §10.4): one graph per page under /charts, all on the ONE shared
// cross-filter store (§7.3). Selecting the ILE×LEU cell in the symmetric matrix narrows
// the selection to the 10 branched-chain loci, and that selection is what the dataset
// table (the entry page) and every other chart page then show.

const CHARTS = [
  { slug: 'specifier', title: 'Loci by specifier' },
  { slug: 'pairs', title: 'Element-pair matrix' },
  { slug: 'phylum', title: 'Specifier × phylum' },
  { slug: 'function', title: 'Regulated function' },
  { slug: 'coupling', title: 'Specifier → function' },
]

test.describe('Chart pages', () => {
  test('each chart has its own page with exactly one graph', async ({ page }) => {
    for (const c of CHARTS) {
      await gotoRoute(page, `/charts/${c.slug}`)
      await expect(page.getByRole('heading', { level: 1, name: c.title })).toBeVisible()
      await expect(page.locator('.js-plotly-plot')).toHaveCount(1)
      await expect(selectionCount(page)).toHaveText('470')
    }
  })

  test('the chart tabs switch pages; Charts in the nav and bare /charts open the first chart', async ({
    page,
  }) => {
    await gotoRoute(page, '/')
    await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Charts' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Loci by specifier' })).toBeVisible()

    const tabs = page.getByRole('navigation', { name: 'Charts' })
    await tabs.getByRole('link', { name: 'Element pairs' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Element-pair matrix' })).toBeVisible()
    await expect(tabs.getByRole('link', { name: 'Element pairs' })).toHaveAttribute(
      'aria-current',
      'page',
    )

    await gotoRoute(page, '/charts')
    await expect(page.getByRole('heading', { level: 1, name: 'Loci by specifier' })).toBeVisible()
  })

  test('selecting ILE×LEU in the matrix narrows the table and the Sankey to 10 loci', async ({
    page,
  }) => {
    await gotoRoute(page, '/charts/pairs')
    await expect(selectionCount(page)).toHaveText('470')

    // The matrix needs members.json; the three-element panel appears once it's ready,
    // and the matrix Plotly graph is rendered by then.
    await expect(page.getByRole('heading', { name: 'Three-element loci' })).toBeVisible()
    await expect(page.locator('[data-chart="matrix"] .js-plotly-plot')).toBeVisible()

    // The rendered chart actually shows the ILE×LEU = 10 focal cell (so a matrix-
    // data regression fails here, not just a click-wiring one).
    await expect.poll(() => readMatrixCell(page, 'ILE', 'LEU'), { timeout: 15_000 }).toBe(10)

    // Drive the cell's plotly_click. The handler binds inside plotly.react().then(),
    // which can resolve a tick after the graph div appears; re-emit until the store
    // narrows. The guard (only emit while ≠ '10') prevents a toggle-back to 470.
    await expect
      .poll(
        async () => {
          const txt = (await selectionCount(page).textContent())?.trim()
          if (txt !== '10') await clickMatrixCell(page, 'ILE', 'LEU', 10)
          return txt
        },
        { timeout: 15_000 },
      )
      .toBe('10')

    // … a Specifier filter chip appears in the selection bar (the folded value "ILE;LEU") …
    await expect(page.getByRole('button', { name: 'Remove Specifier filter' })).toBeVisible()

    // … the selection carries to another chart page (the Sankey responds, not "No loci match") …
    await page.getByRole('navigation', { name: 'Charts' }).getByRole('link', { name: 'Specifier → function' }).click()
    await expect(selectionCount(page)).toHaveText('10')
    await expect(page.locator('[data-chart="sankey"] .js-plotly-plot')).toBeVisible()
    await expect(page.getByText('No loci match the current filter.')).toHaveCount(0)

    // … and the selection bar's link opens the dataset table narrowed to the same 10 loci.
    await page.getByRole('link', { name: /See these 10 loci in the table/ }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Dataset' })).toBeVisible()
    await expect(shownCount(page)).toHaveText('10')
    await expect(page.getByRole('button', { name: 'Remove Specifier filter' })).toBeVisible()
  })

  test('Clear all on a chart page resets the shared selection', async ({ page }) => {
    await gotoRoute(page, '/')
    await page.locator('input[type="search"]').fill('Ktedonobacter')
    await expect(shownCount(page)).toHaveText('1')

    // A filter set on the table (here a search) is what the chart pages show.
    await gotoRoute(page, '/charts/function')
    await expect(selectionCount(page)).toHaveText('1')
    await page.getByRole('button', { name: 'Clear all' }).click()
    await expect(selectionCount(page)).toHaveText('470')

    // … and the table is back to the full set.
    await gotoRoute(page, '/')
    await expect(shownCount(page)).toHaveText('470')
  })
})
