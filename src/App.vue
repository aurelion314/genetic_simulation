<script setup>
import { provide } from 'vue'
import { useSimulation } from './composables/useSimulation.js'
import IntroSection from './components/IntroSection.vue'
import ControlPanel from './components/ControlPanel.vue'
import GenerationStepper from './components/GenerationStepper.vue'
import StatsDisplay from './components/StatsDisplay.vue'
import ResultsChart from './components/ResultsChart.vue'
import DebugPanel from './components/DebugPanel.vue'

const sim = useSimulation()
sim.init()
provide('sim', sim)
</script>

<template>
  <div class="app">
    <IntroSection />

    <div class="sim-section">
      <aside class="sim-sidebar">
        <ControlPanel />
        <GenerationStepper />
        <StatsDisplay />
      </aside>

      <div class="sim-main">
        <!-- Pixi canvas will replace this placeholder in Phase 6 -->
        <div class="canvas-placeholder">
          <div class="canvas-placeholder-inner">
            <div class="placeholder-icon">🧬</div>
            <p class="placeholder-label">Simulation visualization</p>
            <p class="placeholder-sub">Animated agents coming in Phase 6</p>
            <div class="genotype-legend">
              <span class="legend-dot dot-AA"></span><span>AA — altruist (sterile)</span>
              <span class="legend-dot dot-Aa"></span><span>Aa — carrier</span>
              <span class="legend-dot dot-aa"></span><span>aa — normal</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <ResultsChart />

    <details class="debug-section">
      <summary class="debug-summary">Developer debug panel</summary>
      <DebugPanel />
    </details>
  </div>
</template>

<style scoped>
.app {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 1.5rem 5rem;
}

.sim-section {
  display: grid;
  grid-template-columns: 300px 1fr;
  gap: 1.25rem;
  margin: 2rem 0;
  align-items: start;
}

.sim-sidebar {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  position: sticky;
  top: 1rem;
}

.canvas-placeholder {
  background: var(--surface);
  border: 2px dashed var(--border);
  border-radius: 12px;
  min-height: 520px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.canvas-placeholder-inner {
  text-align: center;
  color: var(--text-muted);
  padding: 2rem;
}

.placeholder-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
  opacity: 0.5;
}

.placeholder-label {
  font-size: 1.1rem;
  font-weight: 600;
  color: var(--text);
  margin-bottom: 0.4rem;
}

.placeholder-sub {
  font-size: 0.85rem;
  margin-bottom: 1.5rem;
}

.genotype-legend {
  display: inline-flex;
  flex-direction: column;
  gap: 0.4rem;
  text-align: left;
  font-size: 0.82rem;
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 0.75rem 1rem;
}

.genotype-legend span {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.legend-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  display: inline-block;
  flex-shrink: 0;
}

.dot-AA { background: var(--color-AA); }
.dot-Aa { background: var(--color-Aa); }
.dot-aa { background: var(--color-aa); }

.debug-section {
  margin-top: 3rem;
  border: 1px solid var(--border);
  border-radius: 8px;
  overflow: hidden;
}

.debug-summary {
  padding: 0.6rem 1rem;
  cursor: pointer;
  user-select: none;
  color: var(--text-muted);
  font-size: 0.82rem;
  list-style: none;
}

.debug-summary::-webkit-details-marker { display: none; }

.debug-summary::before {
  content: '▶ ';
  font-size: 0.7rem;
}

details[open] .debug-summary::before {
  content: '▼ ';
}

@media (max-width: 700px) {
  .sim-section {
    grid-template-columns: 1fr;
  }
  .sim-sidebar {
    position: static;
  }
}
</style>
