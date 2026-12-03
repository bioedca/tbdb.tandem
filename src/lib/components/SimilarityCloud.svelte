<script lang="ts">
  // The 3D Stem-I similarity cloud (PLAN /cloud) — a WebGL companion to `/tree`.
  //
  // EXPLORATORY similarity map, displayed with NO POLARITY (PLAN §6, §13): a point's
  // position is a 3D PCoA embedding of patristic distance — "these sequences resemble
  // each other," never lineage or order of appearance. The honest tension (you cannot
  // both de-overlap a crowded core AND preserve metric distance — overlap of
  // near-identical sequences IS the data) is resolved with an anchored-repulsion
  // "spread" (pure `cloud/relax.ts`) that de-piles for clickability while staying
  // anchored to truth and fully reversible. Every distortion is surfaced; the locus
  // detail pages remain the source of truth. A navigation aid, never a measurement.
  //
  // `three` is heavy, so it is dynamically import()-ed (exactly as PhyloTree does with
  // `phylotree`) — it never enters the boot bundle (§7.1). `cloud.json` is lazy-fetched
  // through the shared store (`ensureCloud`), so the dashboard cross-filter stays
  // centralized. All point logic (embedding join, spread, encodings, aggregation,
  // orbit math) lives in pure, unit-tested `lib/cloud/*` modules; this component only
  // wires them to WebGL + the DOM controls.
  import { onMount } from 'svelte'
  import { push } from 'svelte-spa-router'

  import { store } from '../stores/filters.svelte'
  import { fontFamily } from '../design/tokens'
  import { observeElementSize } from '../responsive'
  import { graphPrimitiveScale, scalePx } from '../text/graphScale'
  import {
    aggregatePoints,
    pointAction,
    type CloudRenderPoint,
  } from '../cloud/aggregate'
  import {
    PRESET_ORDER,
    PRESETS,
    pointColor,
    sizeFactor,
  } from '../cloud/encodings'
  import {
    cameraPosition,
    cloudMetrics,
    dampOrbit,
    DEFAULT_BOUNDS,
    defaultOrbit,
    distanceClamp,
    framePoints,
    orbitPan,
    orbitRotate,
    orbitZoomToCursor,
    type DistanceBounds,
    type Orbit,
  } from '../cloud/orbit'
  import {
    anchorOffsetAt,
    createRelaxState,
    isSettled,
    meanAnchorOffset,
    reheat,
    step,
    type RelaxState,
  } from '../cloud/relax'
  import { pickNearest, pickRadiusPx, type ScreenPoint } from '../cloud/picking'
  import {
    dampScalar,
    HIGHLIGHT_COLOR,
    HIGHLIGHT_EASE,
    highlightTargets,
    POP_DURATION_MS,
    popScale,
  } from '../cloud/highlight'
  import type { ColorMode, PresetKey, SizeMode, WhichTree } from '../cloud/types'
  import {
    filterCloudTreeForVisualization,
    VISUALIZATION_EXCLUSION_NOTE,
  } from '../visualizationExclusions'
  import Card from './Card.svelte'
  import InfoTip from './InfoTip.svelte'
  import Spinner from './Spinner.svelte'

  /* eslint-disable @typescript-eslint/no-explicit-any */
  type ThreeNS = typeof import('three')

  // ── Props (mirror PhyloTree for dashboard-panel reuse, §6.4) ─────────────────────
  interface Props {
    /** Dashboard panel: a point click narrows the shared store by its specifier
     *  (toggle-clear) instead of opening the detail page. */
    selectable?: boolean
    /** Canvas height (inline; e.g. a tall value on /cloud, shorter on a panel). */
    height?: string
  }
  let { selectable = false, height = 'clamp(28rem, 70vh, 56rem)' }: Props = $props()

  // ── Controls (local to this view; the dashboard cross-filter is the store) ───────
  let which = $state<WhichTree>('main')
  let granularity = $state<'locus' | 'element'>('locus')
  let presetKey = $state<PresetKey>('specifier')
  let advanced = $state(false)
  let advColor = $state<ColorMode>('specifier')
  let advSize = $state<SizeMode>('uniform')
  // Opens lightly de-piled so the crowded core is clickable; 0 restores true distances.
  let spread = $state(0.12)
  let constellation = $state(false)
  let highlightNonFirm = $state(false)
  const reducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  // Idle rotation defaults ON, but OFF under reduced motion (respected on first paint).
  let idleRotate = $state(!reducedMotion)

  // ── Lazy deps ────────────────────────────────────────────────────────────────────
  let THREE = $state<ThreeNS | null>(null)
  let webglFailed = $state(false)
  let containerEl: HTMLDivElement
  const ready = $derived(store.cloudStatus === 'ready' && THREE !== null && !webglFailed)

  // PHASE 2 (not built): a second, explicitly NON-METRIC "neighbourhood" layout
  // (UMAP on the patristic matrix, emitted as `tree.umap` by build_cloud.py behind a
  // guarded import) plus an animated MORPH between it and the PCoA layout. The anchored
  // `relax` stepper is already a per-frame position interpolator, so a morph would
  // lerp each point's anchor between the two layouts (instantaneous under reduced
  // motion) and the layout toggle would be labelled non-metric and never the default.

  // ── Derived render inputs (pure) ─────────────────────────────────────────────────
  const activeTree = $derived(store.cloud ? filterCloudTreeForVisualization(store.cloud[which]) : null)
  const renderPoints = $derived<CloudRenderPoint[]>(
    activeTree ? aggregatePoints(activeTree.points, granularity) : [],
  )
  const colorMode = $derived<ColorMode>(advanced ? advColor : PRESETS[presetKey].color)
  const sizeMode = $derived<SizeMode>(advanced ? advSize : PRESETS[presetKey].size)
  const emphasizeNonFirm = $derived(
    highlightNonFirm || (!advanced && !!PRESETS[presetKey].emphasizeNonFirmicutes),
  )
  const tipCount = $derived(renderPoints.length)

  // Honest variance readout (PLAN §6.5): % of pairwise distance captured by 3 / 2 axes.
  const pct3D = $derived(activeTree ? Math.round(100 * (activeTree.var[0] + activeTree.var[1] + activeTree.var[2])) : 0)
  const pct2D = $derived(activeTree ? Math.round(100 * (activeTree.var[0] + activeTree.var[1])) : 0)
  let meanOffset = $state(0) // updated (throttled) from the relax loop

  // Cross-filter (PLAN §9): when the dashboard is filtered, dim out-of-selection loci.
  const selectedTandemIds = $derived(new Set(store.selected.map((l) => l.tandem_id)))
  const crossFiltered = $derived(store.isFiltered)

  // ── three scene (non-reactive holder so large objects aren't proxied) ────────────
  interface Scene {
    renderer: any
    scene: any
    camera: any
    pointsObj: any
    pointsGeom: any
    pointsMat: any
    linesObj: any
    linesGeom: any
    linesMat: any
    pointBase: number
    positions: Float32Array
    /** Data-derived size / alpha (restyle's output); the highlight composes OVER these. */
    baseSize: Float32Array
    baseAlpha: Float32Array
    relax: RelaxState | null
    count: number
    settled: boolean
    raf: number
    /** dispose all GPU resources */
    dispose: () => void
  }
  let sc: Scene | null = null
  // Two-orbit damping: `targetOrbit` is what input drives (drag/zoom/pan/idle); `orbit`
  // is the rendered camera that eases toward it each frame (OrbitControls "damping").
  // Under reduced motion the ease is instantaneous (DAMP_ALPHA = 1).
  let orbit: Orbit = defaultOrbit()
  let targetOrbit: Orbit = defaultOrbit()
  let framed = false // becomes true after the first auto-frame (then reframes ease)
  // Once the user drags / zooms / pans, the camera is "theirs": auto-framing stops
  // chasing the viewport so a resize never yanks an in-progress exploration. Reset
  // clears it (back to the viewport-tracking default).
  let userAdjusted = false
  // Post-release spin: a flick leaves a little decaying rotational velocity (rotate
  // only) so the cloud glides to a stop instead of halting dead. Off under reduced
  // motion; cancelled the instant a new grab starts.
  let momentum = { dAz: 0, dPolar: 0 }
  const DAMP_ALPHA = reducedMotion ? 1 : 0.22
  const ROT_PER_PX = 0.005 // radians of orbit per pixel dragged
  const MOMENTUM_FRICTION = 0.88 // per-frame decay of the glide
  const MOMENTUM_MAX = 0.12 // rad/frame cap, so even a hard flick glides gently
  let lastOffsetTick = 0

  // ── Geometry-derived view scale ───────────────────────────────────────────────────
  // Point size, zoom clamps and the camera frustum are all derived from the MEASURED
  // cloud geometry each rebuild (see `cloudMetrics`), so the view adapts when the
  // embedding's extent changes — a dense tree, the spread-out fallback, or a future
  // `cloud.json` regenerated at a different scale all render at a consistent on-screen
  // size and frame correctly. `uBase` (world-radius per unit point) is set so a point is
  // a sensible fraction of the core radius. Picking is done in SCREEN pixels (see `pick`
  // + `../cloud/picking`), so the clickable target matches the visible sprite at any zoom.
  const POINT_WORLD_FRACTION = 0.12 // point base world-radius as a fraction of core radius
  // The active geometry-matched zoom window (recomputed per rebuild; the fixed fallback
  // rails until the first build). Read by `frameView` + the wheel handler.
  let viewBounds: DistanceBounds = { ...DEFAULT_BOUNDS }

  // Re-centre the pivot on the rendered cloud's centre of mass and pick a distance that
  // fills the view with its dense core (a robust radius — a lone far-divergence outlier
  // can't shrink everything to a speck). `instant` snaps the live camera too (first
  // frame / reset); otherwise the rendered orbit eases over to the new framing.
  function frameView(pts: CloudRenderPoint[], instant: boolean): void {
    if (!sc) return
    const aspect = sc.camera.aspect || 1
    const { target, distance } = framePoints(pts, 45, aspect, {
      pct: 0.95,
      margin: 1.4,
      bounds: viewBounds,
    })
    targetOrbit = { ...targetOrbit, target, distance }
    if (instant || reducedMotion) orbit = { ...orbit, target, distance }
    framed = true
  }

  // ── Selection highlight ──────────────────────────────────────────────────────────
  // The render-point index under the cursor (hover) and the last clicked one (a lock that
  // persists in the dashboard panel; transient before the full-page navigation). Index-
  // based, so the highlighted node keeps its identity as Spread slides its position. Both
  // reset on a topology rebuild (the render set re-orders). `highlightLevels` holds the
  // per-index eased highlight amount; `popStart` the start time of a one-shot pop.
  let hoveredIndex = $state(-1)
  let selectedIndex = $state(-1)
  const highlightLevels = new Map<number, number>()
  const popStart = new Map<number, number>()
  let lastHlActive = -1

  // ── Tooltip ──────────────────────────────────────────────────────────────────────
  let tip = $state<{ visible: boolean; x: number; y: number; lines: string[] }>({
    visible: false,
    x: 0,
    y: 0,
    lines: [],
  })
  function showTipFor(p: CloudRenderPoint, ev: PointerEvent | MouseEvent, idx = -1): void {
    const lines = [
      granularity === 'locus' && p.memberCount > 1
        ? `${p.tandem_id} · ${p.memberCount} elements`
        : `${p.tandem_id} · ${p.member_id}`,
      `Specifier: ${p.spec ?? '?'}`,
      `Phylum: ${p.phylum ?? 'unassigned'}`,
      `Function: ${p.func ?? 'unknown'} · ${p.type ?? 'n/a'} · ${p.conf ?? 'n/a'} conf`,
      `ΔΔG: ${p.ddg ?? 'n/a'} · identity: ${p.ident ?? 'n/a'}`,
    ]
    // When Spread has inflated the layout, name THIS node's personal offset from its true
    // position — turning the abstract global mean-offset caveat into a per-node readout.
    if (spread > 0.001 && sc?.relax && idx >= 0 && idx < sc.count) {
      lines.push(`Spread offset: ${anchorOffsetAt(sc.relax, idx).toFixed(1)} units from true position`)
    }
    tip = { visible: true, x: ev.clientX + 14, y: ev.clientY + 14, lines }
  }
  function hideTip(): void {
    tip = { ...tip, visible: false }
  }

  // ── Shaders: round, depth-attenuated sprites; per-vertex color + size + alpha ─────
  const VERT = `
    attribute float asize;
    attribute float aalpha;
    attribute vec3 acolor;
    attribute float aHighlight;
    varying vec3 vColor;
    varying float vAlpha;
    varying float vHighlight;
    uniform float uScale;
    uniform float uBase;
    uniform float uScreen;
    void main() {
      vColor = acolor;
      vAlpha = aalpha;
      vHighlight = aHighlight;
      vec4 mv = modelViewMatrix * vec4(position, 1.0);
      gl_PointSize = max(2.0 * uScreen, asize * uBase * uScreen * (uScale / -mv.z));
      gl_Position = projectionMatrix * mv;
    }`
  const FRAG = `
    precision mediump float;
    varying vec3 vColor;
    varying float vAlpha;
    varying float vHighlight;
    uniform vec3 uHighlightColor;
    void main() {
      vec2 d = gl_PointCoord - vec2(0.5);
      float r = dot(d, d);
      if (r > 0.25) discard;                 // round sprite
      float edge = smoothstep(0.25, 0.16, r); // soft antialiased rim
      vec3 col = vColor;
      float a = vAlpha * edge;
      // Highlight: a bold teal halo annulus in the outer band of the (enlarged) sprite,
      // data colour kept in the core. Zero-cost when aHighlight == 0, so the
      // un-highlighted render path is byte-identical to before.
      if (vHighlight > 0.001) {
        float rr = sqrt(r) * 2.0;             // 0 at centre, 1 at rim
        float ring = smoothstep(0.55, 0.70, rr) * (1.0 - smoothstep(0.88, 1.0, rr));
        ring = clamp(ring, 0.0, 1.0) * vHighlight;
        col = mix(col, uHighlightColor, ring);
        a = max(a, ring);
      }
      gl_FragColor = vec4(col, a);
    }`

  // ── Lifecycle ──────────────────────────────────────────────────────────────────
  onMount(() => {
    void store.ensureCloud()
    let disposed = false
    void import('three')
      .then((mod) => {
        if (!disposed) THREE = mod
      })
      .catch(() => {
        if (!disposed) webglFailed = true
      })
    return () => {
      disposed = true
      teardown()
    }
  })

  function teardown(): void {
    if (sc) {
      cancelAnimationFrame(sc.raf)
      sc.dispose()
      sc = null
    }
  }

  /** True iff a WebGL context can be created (jsdom / blocked GPUs → false → fallback). */
  function webglAvailable(canvas: HTMLCanvasElement): boolean {
    try {
      return !!(canvas.getContext('webgl2') || canvas.getContext('webgl'))
    } catch {
      return false
    }
  }

  // Build (or rebuild) the whole scene when three + the container are ready. A
  // topology change (tree / granularity → different point count) rebuilds geometry;
  // pure restyle (preset / cross-filter) only rewrites attributes (see below).
  $effect(() => {
    void THREE
    void ready
    if (!THREE || !containerEl || webglFailed || store.cloudStatus !== 'ready') return
    if (!sc) initScene()
  })

  function initScene(): void {
    if (!THREE || !containerEl) return
    const canvas = document.createElement('canvas')
    if (!webglAvailable(canvas)) {
      webglFailed = true
      return
    }
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
    renderer.setPixelRatio(Math.min(typeof window !== 'undefined' ? window.devicePixelRatio : 1, 2))
    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 5000)

    // uBase is a base world-radius (≈4.5 units on the ±100 canvas); uScale is half the
    // DRAWING-BUFFER height (device px), so gl_PointSize comes out in real pixels with
    // depth attenuation. Both are (re)set in resize().
    const hl = hexToRgb01(HIGHLIGHT_COLOR) // teal halo, in the same raw-RGB space as acolor
    const pointsMat = new THREE.ShaderMaterial({
      uniforms: {
        uScale: { value: 600 },
        uBase: { value: 4.5 },
        uScreen: { value: 1 },
        uHighlightColor: { value: new THREE.Vector3(hl.r, hl.g, hl.b) },
      },
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
    })
    const linesMat = new THREE.LineBasicMaterial({ transparent: true, opacity: 0.18, color: 0x8aa0b2 })

    sc = {
      renderer,
      scene,
      camera,
      pointsObj: null,
      pointsGeom: null,
      pointsMat,
      linesObj: null,
      linesGeom: null,
      linesMat,
      pointBase: 0,
      positions: new Float32Array(0),
      baseSize: new Float32Array(0),
      baseAlpha: new Float32Array(0),
      relax: null,
      count: 0,
      settled: true,
      raf: 0,
      dispose: () => {
        pointsMat.dispose()
        linesMat.dispose()
        sc?.pointsGeom?.dispose()
        sc?.linesGeom?.dispose()
        renderer.dispose()
        canvas.remove()
      },
    }
    canvas.style.width = '100%'
    canvas.style.height = '100%'
    canvas.style.display = 'block'
    canvas.style.touchAction = 'none'
    // The accessible name + role live on the labelled container div (below), so a
    // screen reader exposes the honest description; a bare canvas role here would be
    // an unnamed image (ARIA does not expose aria-label on a role-less <div>).
    containerEl.replaceChildren(canvas)
    wireInteraction(canvas)
    resize()
    buildGeometry()
    loop()
  }

  // Topology rebuild: allocate the points + edges geometry for the current render set.
  function buildGeometry(): void {
    if (!THREE || !sc) return
    const pts = renderPoints
    const n = pts.length
    const positions = new Float32Array(n * 3)
    const anchors = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      positions[i * 3] = anchors[i * 3] = pts[i].x
      positions[i * 3 + 1] = anchors[i * 3 + 1] = pts[i].y
      positions[i * 3 + 2] = anchors[i * 3 + 2] = pts[i].z
    }
    const geom = new THREE.BufferGeometry()
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    geom.setAttribute('acolor', new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    geom.setAttribute('asize', new THREE.BufferAttribute(new Float32Array(n), 1))
    geom.setAttribute('aalpha', new THREE.BufferAttribute(new Float32Array(n), 1))
    geom.setAttribute('aHighlight', new THREE.BufferAttribute(new Float32Array(n), 1))
    geom.computeBoundingSphere()

    // Edges (constellation): only meaningful at element granularity (indices reference
    // the embedding's element order); for the locus view we skip the overlay.
    let linesGeom: any = null
    let linesObj: any = null
    if (granularity === 'element' && activeTree) {
      const edges = activeTree.edges
      const ep = new Float32Array(edges.length * 6)
      for (let e = 0; e < edges.length; e++) {
        const [a, b] = edges[e]
        ep[e * 6] = positions[a * 3]
        ep[e * 6 + 1] = positions[a * 3 + 1]
        ep[e * 6 + 2] = positions[a * 3 + 2]
        ep[e * 6 + 3] = positions[b * 3]
        ep[e * 6 + 4] = positions[b * 3 + 1]
        ep[e * 6 + 5] = positions[b * 3 + 2]
      }
      linesGeom = new THREE.BufferGeometry()
      linesGeom.setAttribute('position', new THREE.BufferAttribute(ep, 3))
      linesObj = new THREE.LineSegments(linesGeom, sc.linesMat)
      linesObj.visible = constellation
    }

    // Swap in the new objects, disposing the old.
    sc.pointsGeom?.dispose()
    sc.linesGeom?.dispose()
    if (sc.pointsObj) sc.scene.remove(sc.pointsObj)
    if (sc.linesObj) sc.scene.remove(sc.linesObj)
    const pointsObj = new THREE.Points(geom, sc.pointsMat)
    pointsObj.frustumCulled = false
    sc.scene.add(pointsObj)
    if (linesObj) sc.scene.add(linesObj)

    sc.pointsObj = pointsObj
    sc.pointsGeom = geom
    sc.linesObj = linesObj
    sc.linesGeom = linesGeom
    sc.positions = positions
    sc.baseSize = new Float32Array(n)
    sc.baseAlpha = new Float32Array(n)
    sc.relax = createRelaxState(anchors)
    sc.count = n
    sc.settled = spread <= 0.001
    // The render set re-ordered: drop any stale highlight so an index can't point elsewhere.
    hoveredIndex = -1
    selectedIndex = -1
    highlightLevels.clear()
    popStart.clear()
    lastHlActive = -1

    // Derive every scale-dependent view constant from the MEASURED geometry of this
    // point set (true anchors, so Spread never rescales the view): the point base size,
    // the pick radius, the zoom window and the camera frustum all adapt — keeping points
    // a consistent on-screen size and clicks honest across any embedding scale.
    const metrics = cloudMetrics(pts)
    viewBounds = distanceClamp(metrics)
    const uBase = metrics.radius * POINT_WORLD_FRACTION
    sc.pointBase = uBase
    sc.pointsMat.uniforms.uBase.value = uBase
    // Frustum sized to the geometry: near comfortably inside the closest legal approach,
    // far past the fullest zoom-out, so nothing clips at any scale.
    sc.camera.near = Math.max(viewBounds.min * 0.5, 0.05)
    sc.camera.far = (viewBounds.max + metrics.extent) * 2
    sc.camera.updateProjectionMatrix()

    // Frame the new point set: snap on the first build (no swoop from the default
    // framing), ease on later tree/granularity switches. Uses the TRUE (anchor)
    // coordinates, so dialing Spread never yanks the camera.
    frameView(pts, !framed)
    restyle()
  }

  // Restyle only: rewrite per-vertex color / size / alpha (no geometry rebuild),
  // exactly as PhyloTree separates topology-rebuild from styling-refresh.
  function restyle(): void {
    if (!sc || !sc.pointsGeom) return
    const pts = renderPoints
    const colAttr = sc.pointsGeom.getAttribute('acolor')
    const sizeAttr = sc.pointsGeom.getAttribute('asize')
    const alphaAttr = sc.pointsGeom.getAttribute('aalpha')
    if (!colAttr || pts.length !== sc.count) return
    const col = colAttr.array as Float32Array
    const size = sizeAttr.array as Float32Array
    const alpha = alphaAttr.array as Float32Array
    // Write the data-derived size/alpha into the BASE arrays (the truth the highlight
    // composes over), then mirror them into the live attributes — so the per-frame
    // highlight (a multiplier on the base) survives every restyle. Mirrors the relax
    // anchors↔positions split: a stable truth array + a live render array.
    const locusBump = granularity === 'locus' ? 1.25 : 1
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i]
      const hex = pointColor(p, colorMode)
      const { r, g, b } = hexToRgb01(hex)
      const out = crossFiltered && !selectedTandemIds.has(p.tandem_id)
      const dim = out || (emphasizeNonFirm && p.phylum === 'Firmicutes')
      // dim toward, not to, zero so a dimmed point is still faintly placeable
      col[i * 3] = r
      col[i * 3 + 1] = g
      col[i * 3 + 2] = b
      sc.baseSize[i] = sizeFactor(p, sizeMode, { highlightNonFirmicutes: emphasizeNonFirm }) * locusBump * (dim ? 0.6 : 1)
      sc.baseAlpha[i] = dim ? 0.12 : 0.92
      size[i] = sc.baseSize[i]
      alpha[i] = sc.baseAlpha[i]
    }
    colAttr.needsUpdate = true
    sizeAttr.needsUpdate = true
    alphaAttr.needsUpdate = true
    if (sc.linesObj) sc.linesObj.visible = constellation && granularity === 'element'
  }

  // Rebuild geometry when the point SET changes (tree / granularity).
  $effect(() => {
    void which
    void granularity
    if (sc) buildGeometry()
  })

  // Restyle when an encoding / cross-filter input changes (no rebuild).
  $effect(() => {
    void colorMode
    void sizeMode
    void emphasizeNonFirm
    void constellation
    void selectedTandemIds
    void crossFiltered
    if (sc) restyle()
  })

  // A spread change re-energizes the layout (so it relaxes to the NEW equilibrium, or
  // eases back to the anchors at 0) and wakes the loop; it then cools and settles.
  $effect(() => {
    void spread
    if (!sc) return
    if (sc.relax) reheat(sc.relax)
    sc.settled = false
  })

  function hexToRgb01(hex: string): { r: number; g: number; b: number } {
    let h = hex.replace('#', '')
    if (h.length === 3) h = h.split('').map((c) => c + c).join('')
    return {
      r: parseInt(h.slice(0, 2), 16) / 255,
      g: parseInt(h.slice(2, 4), 16) / 255,
      b: parseInt(h.slice(4, 6), 16) / 255,
    }
  }

  // ── Render loop: relax + idle-rotate + draw ──────────────────────────────────────
  function loop(): void {
    if (!sc || !THREE) return
    if (typeof requestAnimationFrame === 'function') sc.raf = requestAnimationFrame(loop)
    const s = sc
    // Step the spread relaxation while not settled, then push positions to the GPU.
    if (s.relax && !s.settled) {
      step(s.relax, spread)
      s.positions.set(s.relax.positions)
      const posAttr = s.pointsGeom.getAttribute('position')
      posAttr.needsUpdate = true
      updateEdgePositions()
      // Stop stepping once the cooled layout reaches rest — at non-zero spread the force
      // field has no exact fixed point, so without this the dots jiggle forever.
      if (isSettled(s.relax, spread)) {
        s.settled = true
        meanOffset = meanAnchorOffset(s.relax) // final, exact honesty readout
      } else {
        // throttle the honesty readout (~5/s) while still relaxing
        const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
        if (now - lastOffsetTick > 180) {
          lastOffsetTick = now
          const mo = meanAnchorOffset(s.relax)
          if (Math.abs(mo - meanOffset) > 0.05) meanOffset = mo
        }
      }
    }
    // Post-release momentum glide (rotate only) decays each frame; cancelled on grab.
    if (!reducedMotion && (momentum.dAz !== 0 || momentum.dPolar !== 0)) {
      targetOrbit = orbitRotate(targetOrbit, momentum.dAz, momentum.dPolar)
      momentum = { dAz: momentum.dAz * MOMENTUM_FRICTION, dPolar: momentum.dPolar * MOMENTUM_FRICTION }
      if (Math.hypot(momentum.dAz, momentum.dPolar) < 1e-4) momentum = { dAz: 0, dPolar: 0 }
    }
    // Idle auto-rotation (off under reduced motion / after interaction) nudges the
    // INPUT orbit; the rendered camera eases toward it below.
    if (idleRotate && !reducedMotion) targetOrbit = orbitRotate(targetOrbit, 0.0016, 0)
    // Ease the rendered camera toward the input orbit (snaps under reduced motion).
    orbit = dampOrbit(orbit, targetOrbit, DAMP_ALPHA)
    applyCamera()
    applyHighlight(s)
    s.renderer.render(s.scene, s.camera)
  }

  // Animate the hover/selection highlight: ease each tracked point's level toward its
  // target (1 for the active node, 0 otherwise), compose a teal ring + size bump +
  // brightness over the data-derived base, and fire a one-shot pop on each new active
  // node. Only touches tracked indices (the active one + any fading back), so it is O(1)
  // per frame in practice. Under reduced motion every transition snaps (no ease, no pop).
  function applyHighlight(s: Scene): void {
    if (!s.pointsGeom || s.count === 0) return
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const active =
      selectedIndex >= 0 && selectedIndex < s.count
        ? selectedIndex
        : hoveredIndex >= 0 && hoveredIndex < s.count
          ? hoveredIndex
          : -1
    // A change in the active node starts (or re-starts) its pop and ensures it is tracked.
    if (active !== lastHlActive) {
      if (active >= 0) {
        if (!highlightLevels.has(active)) highlightLevels.set(active, 0)
        if (!reducedMotion) popStart.set(active, now)
      }
      lastHlActive = active
    }
    if (highlightLevels.size === 0) return
    const sizeAttr = s.pointsGeom.getAttribute('asize')
    const alphaAttr = s.pointsGeom.getAttribute('aalpha')
    const ringAttr = s.pointsGeom.getAttribute('aHighlight')
    const size = sizeAttr.array as Float32Array
    const alpha = alphaAttr.array as Float32Array
    const ring = ringAttr.array as Float32Array
    for (const [i, lvl] of highlightLevels) {
      const target = i === active ? 1 : 0
      const next = reducedMotion ? target : dampScalar(lvl, target, HIGHLIGHT_EASE)
      if (next <= 0.001 && target === 0) {
        // Faded out: restore the base and stop tracking this index.
        size[i] = s.baseSize[i]
        alpha[i] = s.baseAlpha[i]
        ring[i] = 0
        highlightLevels.delete(i)
        popStart.delete(i)
        continue
      }
      highlightLevels.set(i, next)
      const t = highlightTargets(next)
      let pop = 1
      const ps = popStart.get(i)
      if (ps != null && !reducedMotion) {
        pop = popScale(now - ps)
        if (now - ps >= POP_DURATION_MS) popStart.delete(i)
      }
      size[i] = s.baseSize[i] * t.sizeMul * pop
      alpha[i] = s.baseAlpha[i] + (1 - s.baseAlpha[i]) * t.alphaLift
      ring[i] = t.ring
    }
    sizeAttr.needsUpdate = true
    alphaAttr.needsUpdate = true
    ringAttr.needsUpdate = true
  }

  function updateEdgePositions(): void {
    if (!sc || !sc.linesGeom || !activeTree) return
    const edges = activeTree.edges
    const ep = sc.linesGeom.getAttribute('position').array as Float32Array
    const P = sc.positions
    for (let e = 0; e < edges.length; e++) {
      const [a, b] = edges[e]
      ep[e * 6] = P[a * 3]
      ep[e * 6 + 1] = P[a * 3 + 1]
      ep[e * 6 + 2] = P[a * 3 + 2]
      ep[e * 6 + 3] = P[b * 3]
      ep[e * 6 + 4] = P[b * 3 + 1]
      ep[e * 6 + 5] = P[b * 3 + 2]
    }
    sc.linesGeom.getAttribute('position').needsUpdate = true
  }

  function applyCamera(): void {
    if (!sc) return
    const pos = cameraPosition(orbit)
    sc.camera.position.set(pos.x, pos.y, pos.z)
    sc.camera.lookAt(orbit.target.x, orbit.target.y, orbit.target.z)
  }

  function resize(): void {
    if (!sc || !containerEl) return
    const w = Math.max(containerEl.clientWidth || 800, 50)
    const h = Math.max(containerEl.clientHeight || 600, 50)
    sc.renderer.setSize(w, h, false)
    sc.camera.aspect = w / h
    sc.camera.updateProjectionMatrix()
    // gl_PointSize is in device pixels, so scale by the drawing-buffer height
    // (CSS height × pixel ratio), not the CSS height — otherwise points render
    // ~DPR× too small (near-invisible on a HiDPI display).
    const dpr = typeof sc.renderer.getPixelRatio === 'function' ? sc.renderer.getPixelRatio() : 1
    sc.pointsMat.uniforms.uScale.value = (h * dpr) / 2
    const primitiveScale = graphPrimitiveScale(w, h, `400 12px ${fontFamily.sans}`, {
      targetChars: 130,
      referenceWidth: 960,
      referenceHeight: 640,
      maxScale: 1.75,
    })
    sc.pointsMat.uniforms.uScreen.value = primitiveScale
    sc.linesMat.opacity = scalePx(0.18, primitiveScale, { min: 0.16, max: 0.3 })
    sc.linesMat.needsUpdate = true
  }

  // ── Pointer interaction (orbit / pan / zoom / hover / click) ─────────────────────
  function wireInteraction(canvas: HTMLCanvasElement): void {
    let dragging = false
    let panning = false
    let lastX = 0
    let lastY = 0
    let moved = 0
    // Last rotate delta + when it happened, to seed the release momentum from a flick.
    let flingAz = 0
    let flingPolar = 0
    let flingTime = 0
    const nowMs = (): number => (typeof performance !== 'undefined' ? performance.now() : Date.now())

    canvas.addEventListener('pointerdown', (ev) => {
      dragging = true
      panning = ev.button === 1 || ev.shiftKey
      lastX = ev.clientX
      lastY = ev.clientY
      moved = 0
      momentum = { dAz: 0, dPolar: 0 } // grabbing the cloud cancels any glide
      flingAz = 0
      flingPolar = 0
      idleRotate = false // auto-disable idle rotation on interaction
      try {
        canvas.setPointerCapture(ev.pointerId)
      } catch {
        /* jsdom / unsupported — ignore */
      }
    })
    canvas.addEventListener('pointermove', (ev) => {
      if (dragging) {
        const dx = ev.clientX - lastX
        const dy = ev.clientY - lastY
        lastX = ev.clientX
        lastY = ev.clientY
        moved += Math.abs(dx) + Math.abs(dy)
        // Below the click/drag threshold this is still a (shaky) tap: leave the camera
        // and auto-framing alone so a jittery click doesn't nudge the view or disable
        // viewport-tracking. lastX/lastY are already advanced, so the first real drag
        // frame starts smoothly from here.
        if (moved < 4) return
        userAdjusted = true // a real drag → the camera is now the user's
        if (panning) {
          const k = targetOrbit.distance * 0.0016
          targetOrbit = orbitPan(targetOrbit, dx * k, dy * k)
        } else {
          // −dy on the polar: drag DOWN tilts the camera UP and over the cloud (look
          // from above), matching three.js OrbitControls / every other 3D viewer.
          // The previous +dy inverted the vertical axis ("feels flipped").
          flingAz = dx * ROT_PER_PX
          flingPolar = -dy * ROT_PER_PX
          flingTime = nowMs()
          targetOrbit = orbitRotate(targetOrbit, flingAz, flingPolar)
        }
      } else {
        handleHover(ev, canvas)
      }
    })
    const endDrag = (ev: PointerEvent) => {
      if (dragging && moved < 4) {
        handleClick(ev, canvas) // a tap, not a drag
      } else if (dragging && !reducedMotion && nowMs() - flingTime < 60) {
        // Released mid-motion → carry the last rotate delta as a capped glide.
        const mag = Math.hypot(flingAz, flingPolar)
        const s = mag > MOMENTUM_MAX ? MOMENTUM_MAX / mag : 1
        momentum = { dAz: flingAz * s, dPolar: flingPolar * s }
      }
      dragging = false
      try {
        canvas.releasePointerCapture(ev.pointerId)
      } catch {
        /* ignore */
      }
    }
    canvas.addEventListener('pointerup', endDrag)
    canvas.addEventListener('pointerleave', () => {
      hoveredIndex = -1
      hideTip()
    })
    canvas.addEventListener(
      'wheel',
      (ev) => {
        ev.preventDefault()
        idleRotate = false
        userAdjusted = true
        // Zoom toward the cursor: the point under the pointer stays put as you dolly.
        const rect = canvas.getBoundingClientRect()
        let ndcX = ((ev.clientX - rect.left) / rect.width) * 2 - 1
        let ndcY = -(((ev.clientY - rect.top) / rect.height) * 2 - 1)
        if (!(rect.width > 0) || !Number.isFinite(ndcX) || !Number.isFinite(ndcY)) {
          ndcX = 0 // no usable cursor (jsdom / odd layout) → zoom about the centre
          ndcY = 0
        }
        const aspect = sc?.camera.aspect || 1
        targetOrbit = orbitZoomToCursor(targetOrbit, ev.deltaY > 0 ? 1.1 : 0.9, ndcX, ndcY, 45, aspect, viewBounds)
      },
      { passive: false },
    )
  }

  /**
   * Pick the render-point nearest the cursor in SCREEN space — within a forgiving pixel
   * radius, frontmost on a genuine overlap. Projects the LIVE position buffer, so the
   * candidate tracks the spread relaxation frame-to-frame. Returns the index or -1.
   */
  function pick(ev: PointerEvent | MouseEvent, canvas: HTMLCanvasElement): number {
    if (!sc || !THREE || !sc.pointsObj || sc.count === 0) return -1
    const rect = canvas.getBoundingClientRect()
    if (!(rect.width > 0) || !(rect.height > 0)) return -1
    const screen = projectPoints(rect)
    return pickNearest(screen, ev.clientX - rect.left, ev.clientY - rect.top, pickRadius(rect)).index
  }

  /** Project the live positions to canvas pixels (one scratch vector, reused per call). */
  function projectPoints(rect: DOMRect): ScreenPoint[] {
    const s = sc!
    const cam = s.camera
    cam.updateMatrixWorld?.() // a pointer event can land between frames — match the render
    const P = s.positions
    const v = new THREE!.Vector3()
    const out: ScreenPoint[] = new Array(s.count)
    for (let i = 0; i < s.count; i++) {
      v.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2])
      v.project(cam) // → NDC (−1..1): applies the view + projection transform + divide
      const ndcZ = v.z
      out[i] = {
        sx: (v.x * 0.5 + 0.5) * rect.width,
        sy: (1 - (v.y * 0.5 + 0.5)) * rect.height,
        depth: ndcZ,
        visible: Number.isFinite(v.x) && Number.isFinite(v.y) && ndcZ > -1 && ndcZ < 1,
      }
    }
    return out
  }

  /** Screen-pixel pick radius from the representative on-screen sprite size. */
  function pickRadius(rect: DOMRect): number {
    const u = sc!.pointsMat.uniforms
    const depthRep = Math.max(orbit.distance, 1e-3)
    // gl_PointSize (device px) = asize·uBase·uScreen·(uScale/−mv.z) with uScale = (h·dpr)/2,
    // so a unit sprite's CSS-pixel diameter at the representative depth is
    // uBase·uScreen·(rect.height/2)/depth — no DPR factor needed.
    const spritePx = (u.uBase.value * u.uScreen.value * (rect.height / 2)) / depthRep
    return pickRadiusPx(spritePx)
  }

  function handleHover(ev: PointerEvent, canvas: HTMLCanvasElement): void {
    const i = pick(ev, canvas)
    hoveredIndex = i >= 0 && i < renderPoints.length ? i : -1
    if (hoveredIndex >= 0) showTipFor(renderPoints[hoveredIndex], ev, hoveredIndex)
    else hideTip()
  }

  function handleClick(ev: PointerEvent | MouseEvent, canvas: HTMLCanvasElement): void {
    const i = pick(ev, canvas)
    if (i < 0 || i >= renderPoints.length) return
    selectedIndex = i // lock the highlight on the clicked node (persists in selectable mode)
    const action = pointAction(renderPoints[i], selectable)
    if (action.kind === 'navigate') {
      push(`/locus/${action.tandem_id}`)
    } else if (action.kind === 'facet') {
      const cur = store.filter.specifier
      if (cur.size === 1 && cur.has(action.specifier)) {
        store.clearFacet('specifier')
        selectedIndex = -1 // toggled the filter OFF → drop the lock too
      } else {
        store.setFacet('specifier', [action.specifier])
      }
    }
  }

  function resetView(): void {
    // Default orientation, then re-centre + re-frame on the current point set (instant).
    // Hand the camera back to viewport-tracking auto-framing; stop any glide.
    userAdjusted = false
    momentum = { dAz: 0, dPolar: 0 }
    targetOrbit = defaultOrbit()
    orbit = defaultOrbit()
    frameView(renderPoints, true)
  }

  // ── Resize observer (debounced, jsdom-guarded like PhyloTree) ────────────────────
  onMount(() => {
    return observeElementSize(
      containerEl,
      () => {
        resize()
        // The framing distance is aspect-dependent (a portrait viewport sits the
        // camera further back), so re-fit for the new aspect on resize / device
        // rotation — but only while auto-framing still owns the camera, and eased
        // (never an instant snap mid-resize). A user-adjusted camera is left alone.
        if (framed && !userAdjusted) frameView(renderPoints, false)
      },
      { fontsReady: true },
    )
  })

  const presetList = $derived(PRESET_ORDER.map((k) => PRESETS[k]))
</script>

<Card>
  {#snippet children()}
    <div class="flex flex-col gap-4 lg:flex-row">
      <!-- ── Left HUD: controls ───────────────────────────────────────────────── -->
      <div class="flex shrink-0 flex-col gap-4 lg:w-60">
        <fieldset class="flex flex-col gap-1.5">
          <legend class="text-small font-semibold text-ink">Tree</legend>
          <div class="inline-flex gap-0.5 rounded-md bg-surface-subtle p-0.5 text-small">
            <button
              type="button"
              class="flex-1 rounded-sm px-2.5 py-1 font-semibold whitespace-nowrap transition-colors duration-150 ease-standard {which === 'main' ? 'bg-brand text-page' : 'text-body hover:bg-ink/10 hover:text-ink'}"
              aria-pressed={which === 'main'}
              onclick={() => (which = 'main')}>Main · Stem I</button
            >
            <button
              type="button"
              class="flex-1 rounded-sm px-2.5 py-1 font-semibold whitespace-nowrap transition-colors duration-150 ease-standard {which === 'fallback' ? 'bg-brand text-page' : 'text-body hover:bg-ink/10 hover:text-ink'}"
              aria-pressed={which === 'fallback'}
              onclick={() => (which = 'fallback')}>Fallback</button
            >
          </div>
        </fieldset>

        <fieldset class="flex flex-col gap-1.5">
          <legend class="flex items-center gap-1 text-small font-semibold text-ink">
            View <InfoTip label="View" tip="Locus shows one dot per locus (at the centroid of its elements); Element shows every T-box element separately, and enables the nearest-neighbour overlay." />
          </legend>
          <div class="inline-flex gap-0.5 rounded-md bg-surface-subtle p-0.5 text-small">
            <button
              type="button"
              class="flex-1 rounded-sm px-2.5 py-1 font-semibold whitespace-nowrap transition-colors duration-150 ease-standard {granularity === 'locus' ? 'bg-brand text-page' : 'text-body hover:bg-ink/10 hover:text-ink'}"
              aria-pressed={granularity === 'locus'}
              onclick={() => (granularity = 'locus')}>Locus</button
            >
            <button
              type="button"
              class="flex-1 rounded-sm px-2.5 py-1 font-semibold whitespace-nowrap transition-colors duration-150 ease-standard {granularity === 'element' ? 'bg-brand text-page' : 'text-body hover:bg-ink/10 hover:text-ink'}"
              aria-pressed={granularity === 'element'}
              onclick={() => (granularity = 'element')}>Element</button
            >
          </div>
        </fieldset>

        <fieldset class="flex flex-col gap-1.5">
          <legend class="flex items-center gap-1 text-small font-semibold text-ink">
            Color preset <InfoTip label="Preset" tip="Vetted color + size encodings. Switch to Advanced to set color and size independently." />
          </legend>
          <div class="flex flex-col gap-1">
            {#each presetList as p (p.key)}
              <button
                type="button"
                class="rounded-md border px-2.5 py-1 text-left text-small {!advanced && presetKey === p.key ? 'border-brand bg-surface-subtle font-semibold text-ink' : 'border-control bg-surface text-body hover:border-brand'}"
                aria-pressed={!advanced && presetKey === p.key}
                onclick={() => {
                  advanced = false
                  presetKey = p.key
                }}
                title={p.blurb}>{p.label}</button
              >
            {/each}
            <button
              type="button"
              class="rounded-md border px-2.5 py-1 text-left text-small {advanced ? 'border-brand bg-surface-subtle font-semibold text-ink' : 'border-control bg-surface text-body hover:border-brand'}"
              aria-pressed={advanced}
              onclick={() => (advanced = !advanced)}>Advanced…</button
            >
          </div>
          {#if advanced}
            <div class="mt-1 flex flex-col gap-2 rounded-md border border-hairline bg-surface-subtle p-2 text-small">
              <label class="flex items-center justify-between gap-2">
                Color
                <select bind:value={advColor} class="rounded border border-hairline bg-surface px-1 py-0.5">
                  <option value="specifier">Specifier</option>
                  <option value="ddg">ΔΔG</option>
                  <option value="func">Function</option>
                  <option value="conf">Confidence</option>
                  <option value="type">Type</option>
                  <option value="phylum">Phylum</option>
                </select>
              </label>
              <label class="flex items-center justify-between gap-2">
                Size
                <select bind:value={advSize} class="rounded border border-hairline bg-surface px-1 py-0.5">
                  <option value="uniform">Uniform</option>
                  <option value="absDdg">|ΔΔG|</option>
                  <option value="divergence">Divergence</option>
                </select>
              </label>
            </div>
          {/if}
        </fieldset>

        <div class="flex flex-col gap-1.5">
          <label for="cloud-spread" class="flex items-center gap-1 text-small font-semibold text-ink">
            Spread <InfoTip label="Spread" tip="De-piles the crowded core for clickability by repelling nearby points, while springing each toward its true position. 0 = exact distances; higher = more readable but inflated. Fully reversible." />
            <span class="ml-auto font-mono text-muted">{spread.toFixed(2)}</span>
          </label>
          <input
            id="cloud-spread"
            type="range"
            min="0"
            max="1"
            step="0.02"
            bind:value={spread}
            class="accent-brand"
          />
        </div>

        <div class="flex flex-col gap-1.5 text-small text-body">
          <label class="flex items-center gap-2">
            <input type="checkbox" bind:checked={constellation} class="accent-brand" disabled={granularity !== 'element'} />
            Constellation
            <InfoTip label="Constellation" tip="Overlay each element's two nearest neighbours (by sequence distance) as faint links. Available in the Element view." />
          </label>
          <label class="flex items-center gap-2">
            <input type="checkbox" bind:checked={highlightNonFirm} class="accent-brand" />
            Highlight non-Firmicutes
            <InfoTip label="Highlight non-Firmicutes" tip="Emphasize the non-Firmicutes minority (by size, not color alone) and dim the Firmicutes majority." />
          </label>
          <label class="flex items-center gap-2">
            <input type="checkbox" bind:checked={idleRotate} class="accent-brand" disabled={reducedMotion} />
            Idle rotation
            {#if reducedMotion}<span class="text-caption text-muted">(off · reduced motion)</span>{/if}
          </label>
        </div>

        <button
          type="button"
          class="rounded-md border border-control bg-surface px-2.5 py-1 text-small font-semibold text-ink transition-colors duration-150 ease-standard hover:border-brand hover:bg-surface-subtle"
          onclick={resetView}>Reset view</button
        >
      </div>

      <!-- ── Canvas + honesty readouts ────────────────────────────────────────── -->
      <div class="min-w-0 flex-1">
        <div
          class="relative w-full overflow-hidden rounded-md border border-hairline bg-ink/95"
          style:height
        >
          <div
            bind:this={containerEl}
            class="h-full w-full"
            role="img"
            aria-label="3D Stem I similarity cloud, an exploratory, unrooted embedding; {tipCount} {granularity === 'locus' ? 'loci' : 'elements'} positioned by sequence similarity, not ancestry."
          ></div>
          {#if !ready}
            <div class="absolute inset-0 grid place-items-center bg-surface">
              {#if store.cloudStatus === 'error'}
                <p class="max-w-measure px-6 text-center text-small text-muted">
                  The similarity-cloud data could not be loaded. The
                  <a href="#/tree" class="font-medium text-brand underline decoration-brand/35 underline-offset-[3px] transition-colors duration-150 ease-standard hover:decoration-brand">2D similarity map</a> and the locus detail pages remain available.
                </p>
              {:else if webglFailed}
                <p class="max-w-measure px-6 text-center text-small text-muted">
                  This browser can't display the 3D cloud (WebGL unavailable). The
                  <a href="#/tree" class="font-medium text-brand underline decoration-brand/35 underline-offset-[3px] transition-colors duration-150 ease-standard hover:decoration-brand">2D similarity map</a> shows the same Stem I relationships.
                </p>
              {:else}
                <Spinner label="Loading the 3D similarity cloud…" />
              {/if}
            </div>
          {/if}
        </div>

        <!-- Honest readouts (PLAN §6.5) — always visible -->
        <p class="mt-2 text-small text-body">
          <span class="font-medium">{tipCount}</span>
          {granularity === 'locus' ? 'loci' : 'elements'} ·
          3 PCoA axes capture <span class="font-medium">{pct3D}%</span> of pairwise distance
          <span class="text-muted">(a flat 2D layout: {pct2D}%)</span>
          {#if crossFiltered}<span class="font-medium text-ink"> · cross-filtered to {selectedTandemIds.size} loci</span>{/if}
        </p>
        {#if spread > 0.001}
          <p class="mt-1 text-caption text-muted">
            ⚠ Positions inflated for clarity: mean offset
            <span class="font-mono">{meanOffset.toFixed(1)}</span> units from true position. Set spread to 0 for true distances.
          </p>
        {/if}
        <p class="mt-1 max-w-measure text-caption text-muted">
          A navigation aid for spotting structure, not a measurement instrument. Distances are an
          imperfect 3D projection; the locus detail pages are the source of truth. Drag to orbit,
          scroll to zoom, shift-drag to pan; hover a point for its locus;
          {selectable ? 'click to filter the dashboard by its specifier.' : 'click to open its detail page.'}
        </p>
        {#if !selectable}
          <p class="mt-1 max-w-measure text-caption text-muted">{VISUALIZATION_EXCLUSION_NOTE}</p>
        {/if}
      </div>
    </div>
  {/snippet}
</Card>

{#if tip.visible}
  <div
    class="pointer-events-none fixed z-50 rounded-md bg-chrome px-2.5 py-1.5 text-caption text-chrome-fg"
    style:left="{tip.x}px"
    style:top="{tip.y}px"
  >
    {#each tip.lines as line, i (i)}
      <div class={i === 0 ? 'font-medium' : 'text-chrome-fg'}>{line}</div>
    {/each}
  </div>
{/if}
