<script setup>
/**
 * SimulationCanvas — survival outcome viewer
 *
 * After each generation step, shows every sibling group that was formed,
 * split into two rows:
 *   • "With AA expressed"  — groups where the trait was present
 *   • "Without AA"         — all other groups
 *
 * Within each row, groups are sorted survived-first (bright colors) then
 * died (gray), making the difference in survival rates immediately visible.
 *
 * Each group icon is a mini cluster of colored dots — one per sibling:
 *   red  = AA  (trait expressed)
 *   orange = Aa (carrier)
 *   blue   = aa (normal)
 *   gray   = any member of a group that died
 */
import { inject, ref, watch, onMounted, onUnmounted } from 'vue'

const sim     = inject('sim')
const wrapRef = ref(null)
const cvs     = ref(null)
let ctx  = null
let robs = null

// ─── Layout constants ─────────────────────────────────────────────────────
const P     = 16    // outer padding
const LW    = 72    // left-label column width
const GW    = 36    // group cell width  (includes gap)
const GH    = 36    // group cell height (includes gap)
const CR    = 10    // radius of the member cluster
const MR    = 3.2   // radius of each member dot
const HDRH  = 42    // section header height
const SLBH  = 15    // sub-row label height
const SGAP  = 18    // gap between the two main sections
const RGAP  = 6     // gap between survived / died sub-rows
const MAXG  = 54    // max groups displayed per sub-row

const ALIVE = { AA: '#ef4444', Aa: '#f97316', aa: '#3b82f6' }
const DCOL  = 'rgba(100,116,139,0.4)'

// ─── Height calculation ───────────────────────────────────────────────────
function numCols(w) {
  return Math.max(1, Math.floor((w - P * 2 - LW) / GW))
}

function subH(n, cols) {
  if (n <= 0) return 0
  return SLBH + Math.ceil(Math.min(n, MAXG) / cols) * GH
}

function secH(groups, cols) {
  const ns = Math.min(groups.filter(g =>  g.survived).length, MAXG)
  const nd = Math.min(groups.filter(g => !g.survived).length, MAXG)
  return HDRH + subH(ns, cols) + RGAP + subH(nd, cols) + P
}

function totalH(frame, w) {
  if (!frame?.groups?.length) return 180
  const cols = numCols(w)
  const wAA  = frame.groups.filter(g => g.hadAA)
  const noAA = frame.groups.filter(g => !g.hadAA)
  return P + secH(wAA, cols) + SGAP + secH(noAA, cols) + P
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

  const cols = numCols(W)
  const wAA  = frame.groups.filter(g =>  g.hadAA)
  const noAA = frame.groups.filter(g => !g.hadAA)

  let y = P
  y = drawSection(W, y, cols, wAA,  'With AA expressed', '#ef4444')
  y += SGAP
      drawSection(W, y, cols, noAA, 'Without AA',        '#3b82f6')
}

// ─── Section (one of the two halves) ─────────────────────────────────────
function drawSection(W, y0, cols, groups, title, accent) {
  if (groups.length === 0) return y0

  const survived = groups.filter(g =>  g.survived)
  const died     = groups.filter(g => !g.survived)
  const pct      = Math.round(survived.length / groups.length * 100)
  const sh       = secH(groups, cols)

  // Tinted section background
  ctx.fillStyle = accent + '0c'
  ctx.beginPath()
  ctx.roundRect(P / 2, y0, W - P, sh, 8)
  ctx.fill()

  // Title
  ctx.font         = 'bold 12px "Segoe UI", system-ui, sans-serif'
  ctx.fillStyle    = '#e2e8f0'
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(title, P, y0 + 16)

  // Survival rate badge (right-aligned)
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
  if (survived.length > 0) y = drawSubRow(W, y, cols, survived, '✓ survived', true)
  y += RGAP
  if (died.length > 0)     y = drawSubRow(W, y, cols, died,     '✗ died',     false)

  return y0 + sh
}

// ─── Sub-row (survived or died) ───────────────────────────────────────────
function drawSubRow(W, y0, cols, groups, label, alive) {
  const disp = groups.slice(0, MAXG)
  const rows = Math.ceil(disp.length / cols)

  // Row label
  ctx.font         = '10px "Segoe UI", system-ui, sans-serif'
  ctx.fillStyle    = alive ? 'rgba(255,255,255,0.55)' : 'rgba(255,255,255,0.28)'
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(label, P, y0 + 11)

  // Group icons
  const x0 = P + LW
  disp.forEach((group, i) => {
    const col = i % cols
    const row = Math.floor(i / cols)
    drawGroupIcon(
      x0 + col * GW + GW / 2,
      y0 + SLBH + row * GH + GH / 2,
      group,
      alive,
    )
  })

  return y0 + SLBH + rows * GH
}

// ─── Group icon (cluster of member dots) ─────────────────────────────────
function drawGroupIcon(cx, cy, group, alive) {
  const members = group.members.slice(0, 6)
  const n       = members.length

  members.forEach((m, i) => {
    const angle = n === 1 ? -Math.PI / 2 : (i / n) * Math.PI * 2 - Math.PI / 2
    const r     = n === 1 ? 0 : CR
    ctx.beginPath()
    ctx.arc(cx + r * Math.cos(angle), cy + r * Math.sin(angle), MR, 0, Math.PI * 2)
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

    <!-- Genotype color legend -->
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
  position: relative;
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
