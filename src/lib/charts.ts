// The dedicated chart pages (one graph per page). `slug` is the `/charts/:chart` param;
// the order here is the order of the chart tabs.
export interface ChartPage {
  slug: string
  /** Tab label. */
  label: string
  /** Page title (the masthead hero). */
  title: string
  /** Lead: what the chart shows and how to read it. */
  lead: string
}

export const CHART_PAGES: ChartPage[] = [
  {
    slug: 'specifier',
    label: 'Specifier',
    title: 'Loci by specifier',
    lead: 'Each T-box element senses one amino acid via a specifier codon in its Stem I: the “specifier” shown here is that amino acid (3-letter code). The bars count loci by specifier. Click a bar to filter the dataset to those loci.',
  },
  {
    slug: 'pairs',
    label: 'Element pairs',
    title: 'Element-pair matrix',
    lead: 'Which two amino acids a tandem locus senses. Each cell counts the two-element loci whose two elements carry those two specifiers; the grid is folded, so every pair appears on both sides of the diagonal. Click a cell to filter the dataset to those loci.',
  },
  {
    slug: 'phylum',
    label: 'Specifier × phylum',
    title: 'Specifier × phylum',
    lead: 'Loci by specifier amino acid and phylum. The dataset is strongly Firmicutes-dominated (454 of 470 loci), so cells use a neutral ramp and the 16 non-Firmicutes loci stand out. Click a cell to filter the dataset to those loci.',
  },
  {
    slug: 'function',
    label: 'Function class',
    title: 'Regulated function',
    lead: 'Each T-box sits in the leader of a downstream gene or operon and switches it on when its amino acid is scarce. Loci are grouped here by the function class of that regulated gene or operon, split by how the class was assigned. Click a bar to filter the dataset to those loci.',
  },
  {
    slug: 'coupling',
    label: 'Specifier → function',
    title: 'Specifier → function',
    lead: 'Which amino acid signal regulates which kind of gene. Each band counts the loci whose specifier (left) regulates a given function class (right). Observed associations only: no cause and no evolutionary direction is implied.',
  },
]

export const chartPath = (slug: string): string => `/charts/${slug}`
