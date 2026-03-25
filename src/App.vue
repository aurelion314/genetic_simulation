<script setup>
import { provide } from 'vue'
import { useSimulation } from './composables/useSimulation.js'
import IntroSection from './components/IntroSection.vue'
import ControlPanel from './components/ControlPanel.vue'
import GenerationStepper from './components/GenerationStepper.vue'
import StatsDisplay from './components/StatsDisplay.vue'
import ResultsChart from './components/ResultsChart.vue'
import SimulationCanvas from './components/SimulationCanvas.vue'
import GenerationFlow from './components/GenerationFlow.vue'
// DebugPanel kept for dev use — import DebugPanel from './components/DebugPanel.vue'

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
        <SimulationCanvas />
      </div>
    </div>

    <GenerationFlow />

    <ResultsChart />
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
