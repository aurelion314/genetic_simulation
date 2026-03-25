<script setup>
import { inject } from 'vue'
const sim = inject('sim')

function pct(v) { return (v * 100).toFixed(0) + '%' }
</script>

<template>
  <div class="panel">
    <h3 class="panel-title">Parameters</h3>

    <div class="ctrl-list">
      <div class="ctrl-item">
        <div class="ctrl-header">
          <span>Offspring per pair</span>
          <span class="ctrl-val">{{ sim.config.offspringPerPair }}</span>
        </div>
        <div class="ctrl-hint">= sibling group size; more siblings → more kin to protect</div>
        <input type="range" v-model.number="sim.config.offspringPerPair" min="2" max="12" step="1" />
      </div>

      <div class="ctrl-item">
        <div class="ctrl-header">
          <span>Base survival (no altruist)</span>
          <span class="ctrl-val">{{ pct(sim.config.baseSurvivalChance) }}</span>
        </div>
        <input type="range" v-model.number="sim.config.baseSurvivalChance" min="0" max="1" step="0.05" />
      </div>

      <div class="ctrl-item">
        <div class="ctrl-header">
          <span>Altruist-group survival</span>
          <span class="ctrl-val">{{ pct(sim.config.altruistSurvivalChance) }}</span>
        </div>
        <input type="range" v-model.number="sim.config.altruistSurvivalChance" min="0" max="1" step="0.05" />
      </div>

      <div class="ctrl-item">
        <div class="ctrl-header">
          <span>Altruist reproduction</span>
          <span class="ctrl-val">{{ pct(sim.config.altruistReproductionChance) }}</span>
        </div>
        <div class="ctrl-hint">0% = always sterile (extreme case)</div>
        <input type="range" v-model.number="sim.config.altruistReproductionChance" min="0" max="1" step="0.05" />
      </div>

      <div class="ctrl-item">
        <div class="ctrl-header">
          <span>Initial A frequency</span>
          <span class="ctrl-val">{{ pct(sim.config.initialAFrequency) }}</span>
        </div>
        <input type="range" v-model.number="sim.config.initialAFrequency" min="0.01" max="0.5" step="0.01" />
      </div>

      <div class="ctrl-item">
        <div class="ctrl-header">
          <span>Population cap</span>
          <span class="ctrl-val">{{ sim.config.populationCap.toLocaleString() }}</span>
        </div>
        <input type="range" v-model.number="sim.config.populationCap" min="100" max="5000" step="100" />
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
  margin-bottom: 0.85rem;
  padding-bottom: 0.6rem;
  border-bottom: 1px solid var(--border);
}

.ctrl-list {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.ctrl-item {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.ctrl-header {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-size: 0.83rem;
}

.ctrl-val {
  font-weight: 600;
  color: var(--accent);
  font-size: 0.82rem;
  min-width: 36px;
  text-align: right;
}

.ctrl-hint {
  font-size: 0.74rem;
  color: var(--text-muted);
  line-height: 1.3;
}

input[type="range"] {
  width: 100%;
  accent-color: var(--accent);
  cursor: pointer;
  height: 4px;
  margin-top: 0.1rem;
}
</style>
