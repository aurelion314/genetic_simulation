<script setup>
import { inject, computed } from 'vue'

const sim = inject('sim')

function pct(v) { return (v * 100).toFixed(1) + '%' }

const totalBorn = computed(() => {
  const s = sim.currentStats.value
  if (!s) return 0
  return s.altruistsBorn + s.Aa + s.AA + s.aa
})

function barWidth(count) {
  if (!totalBorn.value) return '0%'
  return (count / totalBorn.value * 100).toFixed(1) + '%'
}
</script>

<template>
  <div class="panel" v-if="sim.currentStats.value">
    <!-- Viability badge -->
    <div class="viability" :class="sim.hamilton.value.passes ? 'ok' : 'fail'">
      <span class="viability-icon">{{ sim.hamilton.value.passes ? '✓' : '✗' }}</span>
      <span v-if="sim.hamilton.value.passes">Gene can persist with these settings</span>
      <span v-else-if="!sim.hamilton.value.necessaryPasses">Gene will die out — survival rates too low</span>
      <span v-else>Gene will die out — need ≥{{ sim.hamilton.value.nMinNumeric }} offspring per pair</span>
    </div>

    <h3 class="panel-title" style="margin-top: 0.85rem;">A Allele Frequency</h3>

    <!-- A freq bar -->
    <div class="freq-section">
      <div class="freq-row">
        <div class="freq-bar-wrap">
          <div class="freq-bar-fill" :style="{ width: pct(sim.currentStats.value.aFreq) }"></div>
        </div>
        <span class="freq-val">{{ pct(sim.currentStats.value.aFreq) }}</span>
      </div>
      <div class="freq-eq" v-if="sim.equilibrium.value.valid">
        <span class="eq-label">Predicted equilibrium</span>
        <span class="eq-val">{{ pct(sim.equilibrium.value.aFreq) }}</span>
      </div>
    </div>

    <h3 class="panel-title" style="margin-top: 0.85rem;">Genotype Breakdown</h3>

    <!-- Genotype bars -->
    <div class="geno-list">
      <div class="geno-row">
        <span class="geno-label geno-AA">AA born</span>
        <div class="geno-bar-wrap">
          <div class="geno-bar geno-bar-AA" :style="{ width: barWidth(sim.currentStats.value.altruistsBorn) }"></div>
        </div>
        <span class="geno-count">{{ sim.currentStats.value.altruistsBorn }}</span>
      </div>
      <div class="geno-row">
        <span class="geno-label geno-Aa">Aa carrier</span>
        <div class="geno-bar-wrap">
          <div class="geno-bar geno-bar-Aa" :style="{ width: barWidth(sim.currentStats.value.Aa) }"></div>
        </div>
        <span class="geno-count">{{ sim.currentStats.value.Aa }}</span>
      </div>
      <div class="geno-row">
        <span class="geno-label geno-aa">aa normal</span>
        <div class="geno-bar-wrap">
          <div class="geno-bar geno-bar-aa" :style="{ width: barWidth(sim.currentStats.value.aa) }"></div>
        </div>
        <span class="geno-count">{{ sim.currentStats.value.aa }}</span>
      </div>
    </div>

    <!-- Group survival summary -->
    <div class="groups">
      <div class="group-stat">
        <span class="group-n">{{ sim.currentStats.value.groupsWithAltruist }}</span>
        <span class="group-label">groups with AA</span>
      </div>
      <div class="group-divider">|</div>
      <div class="group-stat">
        <span class="group-n">{{ sim.currentStats.value.groupsSaved }}</span>
        <span class="group-label">survived</span>
      </div>
      <div class="group-divider">|</div>
      <div class="group-stat">
        <span class="group-n lost">{{ sim.currentStats.value.groupsLost }}</span>
        <span class="group-label">lost</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.panel {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 1rem 1.1rem;
}

.panel-title {
  font-size: 0.78rem;
  font-weight: 500;
  color: var(--text-muted);
  margin-bottom: 0.6rem;
  padding-bottom: 0.4rem;
  border-bottom: 1px solid var(--border);
}

/* Viability */
.viability {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-size: 0.83rem;
  padding: 0.45rem 0.7rem;
  border-radius: 6px;
  font-weight: 500;
}

.viability.ok   { background: rgba(34,197,94,0.1);  border: 1px solid rgba(34,197,94,0.3);  color: #22c55e; }
.viability.fail { background: rgba(239,68,68,0.1);  border: 1px solid rgba(239,68,68,0.3);  color: #ef4444; }

.viability-icon { font-weight: 700; font-size: 0.9rem; }

/* A freq bar */
.freq-section {
  margin-bottom: 0.25rem;
}

.freq-row {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.3rem;
}

.freq-bar-wrap {
  flex: 1;
  height: 8px;
  background: var(--bg);
  border-radius: 100px;
  overflow: hidden;
  border: 1px solid var(--border);
}

.freq-bar-fill {
  height: 100%;
  background: var(--accent);
  border-radius: 100px;
  transition: width 0.4s ease;
}

.freq-val {
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--accent);
  min-width: 42px;
  text-align: right;
}

.freq-eq {
  display: flex;
  justify-content: space-between;
  font-size: 0.78rem;
  color: var(--text-muted);
}

.eq-val { color: #facc15; font-weight: 600; }

/* Genotype bars */
.geno-list {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.geno-row {
  display: grid;
  grid-template-columns: 72px 1fr 36px;
  align-items: center;
  gap: 0.4rem;
}

.geno-label {
  font-size: 0.78rem;
  font-weight: 600;
}

.geno-AA { color: var(--color-AA); }
.geno-Aa { color: var(--color-Aa); }
.geno-aa { color: var(--color-aa); }

.geno-bar-wrap {
  height: 6px;
  background: var(--bg);
  border-radius: 100px;
  overflow: hidden;
  border: 1px solid var(--border);
}

.geno-bar {
  height: 100%;
  border-radius: 100px;
  transition: width 0.4s ease;
}

.geno-bar-AA { background: var(--color-AA); }
.geno-bar-Aa { background: var(--color-Aa); }
.geno-bar-aa { background: var(--color-aa); }

.geno-count {
  font-size: 0.78rem;
  color: var(--text-muted);
  text-align: right;
}

/* Group stats */
.groups {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-top: 0.85rem;
  padding-top: 0.75rem;
  border-top: 1px solid var(--border);
  font-size: 0.8rem;
}

.group-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.1rem;
}

.group-n {
  font-size: 1rem;
  font-weight: 600;
}

.group-n.lost { color: #ef4444; }

.group-label {
  font-size: 0.7rem;
  color: var(--text-muted);
  text-align: center;
}

.group-divider {
  color: var(--border);
  font-size: 1.2rem;
}
</style>
