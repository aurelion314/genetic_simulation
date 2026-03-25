<script setup>
/**
 * SimulationCanvas — survival outcome viewer
 *
 * Shows every sibling group from the last step, split into two sections:
 *   "With AA expressed"  vs  "Without AA"
 *
 * Within each section, groups are sorted survived-first (colored) then died
 * (gray). Cell size scales down automatically to fit all groups; canvas
 * height grows as needed — no hard cap on displayed groups.
 */
import { inject, ref, watch, onMounted, onUnmounted } from 'vue'

const sim     = inject('sim')
const wrapRef = ref(null)
const cvs     = ref(null)
let ctx  = null
let robs = null

// ─── Fixed layout constants ───────────────────────────────────────────────
const P        = 16     // outer padding
const LW       = 74     // left-label column width
const HDRH     = 42     // section header height
const SLBH     = 15     // sub-row label height
const SGAP     = 18     // gap between the two main sections
const RGAP     = 8      // gap between survived / died sub-rows
const MIN_GW   = 20     // minimum group cell size (px)
const MAX_GW   = 40     // maximum group cell size (px)
const MAX_ROWS = 5      // target max rows per sub-row before cells shrink

const ALIVE = { AA: '#ef4444', Aa: '#f97316', aa: '#3b82f6' }
const DCOL  = 'rgba(100,116,139,0.4)'

// ─── Dynamic layout per sub-row ───────────────────────────────────────────
function availW(W) { return W - P * 2 - LW }

/**
 * Compute cell size, columns, rows, cluster radius, dot radius for N groups.
 * Cell size shrinks from MAX_GW down to MIN_GW to keep rows ≤ MAX_ROWS.
 * Below MIN_GW we just accept more rows rather than making dots illegible.
 */
function layout(n, W) {
  if (n <= 0) return { gw: MAX_GW, gh: MAX_GW, cols: 1, rows: 0, cr: 0, mr: 0 }
  const avail      = availW(W)
  const targetCols = Math.ceil(n / MAX_ROWS)
  const rawGW      = Math.floor(avail / targetCols)
  const gw         = Math.max(MIN_GW, Math.min(MAX_GW, rawGW))
  const cols       = Math.max(1, Math.floor(avail / gw))
  const rows       = Math.ceil(n / cols)
  const cr         = gw * 0.265          // cluster spread radius
  const mr         = Math.max(1.8, gw * 0.088)  // dot radius
  return { gw, gh: gw, cols, rows, cr, mr }
}

function subRowH(n, W) {
  if (n <= 0) return 0
  const { rows, gh } = layout(n, W)
  return SLBH + rows * gh
}

function sectionH(groups, W) {
  const ns = groups.filter(g =>  g.survived).length
  const nd = groups.filter(g => !g.survived).length
  return HDRH + subRowH(ns, W) + RGAP + subRowH(nd, W) + P
}

function totalH(frame, W) {
  if (!frame?.groups?.length) return 180
  const wAA  = frame.groups.filter(g =>  g.hadAA)
  const noAA = frame.groups.filter(g => !g.hadAA)
  return P + sectionH(wAA, W) + SGAP + sectionH(noAA, W) + P
}

// ─── Render entry ─────────────────────────────────────────────────────────
function rerender() {
  const c = cvs.value
  if (!c || !wrapRef.value) return
  const pr    = window.devicePixelRatio || 1
  const W     = wrapRef.value.clientWidth
  const frame = sim.lastVisualFrame.value
  const H     = totalH(frame, W)

  c.width        = W * pr
  c.height       = H * pr
  c.style.width  = W + 'px'
  c.style.height = H + 'px'

  ctx = c.getContext('2d')
  ctx.setTransform(pr, 0, 0, pr, 0, 0)
  drawAll(W, H, frame)
}

function drawAll(W, H, frame) {
  ctx.fillStyle = '#0f1117'
  ctx.fillRect(0, 0, W, H)

  if (!frame?.groups?.length) {
    ctx.fillStyle    = 'rgba(136,146,164,0.45)'
    ctx.font         = '13px "Segoe UI", system-ui, sans-serif'
    ctx.textAlign    = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('Step or Run the simulation to see survival outcomes', W / 2, H / 2)
    ctx.textAlign    = 'left'
    ctx.textBaseline = 'alphabetic'
    return
  }

  const wAA  = frame.groups.filter(g =>  g.hadAA)
  const noAA = frame.groups.filter(g => !g.hadAA)

  let y = P
  y = drawSection(W, y, wAA,  'With AA expressed', '#ef4444')
  y += SGAP
      drawSection(W, y, noAA, 'Without AA',        '#3b82f6')
}

// ─── Section ──────────────────────────────────────────────────────────────
function drawSection(W, y0, groups, title, accent) {
  if (groups.length === 0) return y0

  const survived = groups.filter(g =>  g.survived)
  const died     = groups.filter(g => !g.survived)
  const pct      = Math.round(survived.length / groups.length * 100)
  const sh       = sectionH(groups, W)

  // Tinted background
  ctx.fillStyle = accent + '0c'
  ctx.beginPath()
  ctx.roundRect(P / 2, y0, W - P, sh, 8)
  ctx.fill()

  // Title
  ctx.font         = 'bold 12px "Segoe UI", system-ui, sans-serif'
  ctx.fillStyle    = '#e2e8f0'
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(title, P, y0 + 16)

  // Survival rate badge
  const badgeText = `${pct}% survived  (${survived.length} / ${groups.length})`
  ctx.font = '11px "Segoe UI", system-ui, sans-serif'
  const tw     = ctx.measureText(badgeText).width
  const bColor = pct >= 70 ? '#22c55e' : pct >= 40 ? '#facc15' : '#ef4444'
  const bx     = W - P - tw - 14
  const by     = y0 + 4
  ctx.fillStyle = bColor + '22'
  ctx.beginPath()
  ctx.roundRect(bx - 2, by, tw + 16, 18, 9)
  ctx.fill()
  ctx.fillStyle = bColor
  ctx.fillText(badgeText, bx + 7, by + 13)

  let y = y0 + HDRH
  if (survived.length > 0) y = drawSubRow(W, y, survived, '✓ survived', true)
  y += RGAP
  if (died.length > 0)     y = drawSubRow(W, y, died,     '✗ died',     false)

  return y0 + sh
}

// ─── Sub-row ──────────────────────────────────────────────────────────────
function drawSubRow(W, y0, groups, label, alive) {
  const { gw, gh, cols, cr, mr } = layout(groups.length, W)
  const rows = Math.ceil(groups.length / cols)

  // Row label
  ctx.font         = '10px "Segoe UI", system-ui, sans-serif'
  ctx.fillStyle    = alive ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.28)'
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(label, P, y0 + 11)

  const x0 = P + LW
  groups.forEach((group, i) => {
    const col = i % cols
    const row = Math.floor(i / cols)
    drawGroupIcon(
      x0 + col * gw + gw / 2,
      y0 + SLBH + row * gh + gh / 2,
      group, alive, cr, mr,
    )
  })

  return y0 + SLBH + rows * gh
}

// ─── Group icon ───────────────────────────────────────────────────────────
function drawGroupIcon(cx, cy, group, alive, cr, mr) {
  const members = group.members.slice(0, 6)
  const n       = members.length
  members.forEach((m, i) => {
    const angle = n === 1 ? -Math.PI / 2 : (i / n) * Math.PI * 2 - Math.PI / 2
    const r     = n === 1 ? 0 : cr
    ctx.beginPath()
    ctx.arc(cx + r * Math.cos(angle), cy + r * Math.sin(angle), mr, 0, Math.PI * 2)
    ctx.fillStyle = alive ? ALIVE[m.genotype] : DCOL
    ctx.fill()
  })
}

// ─── Lifecycle ────────────────────────────────────────────────────────────
onMounted(() => {
  rerender()
  robs = new ResizeObserver(rerender)
  robs.observe(wrapRef.value)
})

onUnmounted(() => robs?.disconnect())

watch(() => sim.generation.value, rerender)
</script>

<template>
  <div ref="wrapRef" class="sim-wrap">
    <canvas ref="cvs"></canvas>

    <div class="legend">
      <span class="dot dot-AA"></span><span>AA — trait expressed</span>
      <span class="dot dot-Aa"></span><span>Aa — carrier</span>
      <span class="dot dot-aa"></span><span>aa — normal</span>
      <span class="dot dot-dead"></span><span>died</span>
    </div>
  </div>
</template>

<style scoped>
.sim-wrap {
  width: 100%;
  background: #0f1117;
  border: 1px solid #2a2d3a;
  border-radius: 10px;
  overflow: hidden;
}

.sim-wrap canvas {
  display: block;
}

.legend {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.5rem 1rem;
  border-top: 1px solid #2a2d3a;
  font-size: 0.74rem;
  color: #8892a4;
  flex-wrap: wrap;
}

.dot {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  flex-shrink: 0;
}

.dot-AA   { background: #ef4444; }
.dot-Aa   { background: #f97316; }
.dot-aa   { background: #3b82f6; }
.dot-dead { background: rgba(100,116,139,0.6); }
</style>
