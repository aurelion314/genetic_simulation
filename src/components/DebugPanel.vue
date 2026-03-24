<script setup>
import { ref } from 'vue'
import { useSimulation } from '../composables/useSimulation.js'

const sim = useSimulation()
sim.init()

const autoRunning = ref(false)
let autoInterval = null

function stepOnce() {
  if (!sim.isExtinct.value) sim.step()
}

function runN(n) {
  for (let i = 0; i < n && !sim.isExtinct.value; i++) sim.step()
}

function toggleAuto() {
  if (autoRunning.value) {
    clearInterval(autoInterval)
    autoInterval = null
    autoRunning.value = false
  } else {
    autoRunning.value = true
    autoInterval = setInterval(() => {
      if (sim.isExtinct.value) {
        clearInterval(autoInterval)
        autoRunning.value = false
        return
      }
      sim.step()
    }, 100)
  }
}

function reset() {
  if (autoRunning.value) toggleAuto()
  sim.init()
}

function pct(v) {
  return (v * 100).toFixed(1) + '%'
}
</script>

<template>
  <div class="debug-panel">
    <h2>Simulation Debug Panel</h2>

    <!-- Config -->
    <section class="section">
      <h3>Config</h3>
      <div class="grid">
        <label>Initial population
          <input type="number" v-model.number="sim.config.initialPopulation" min="10" max="1000" />
        </label>
        <label>Initial A freq
          <input type="number" v-model.number="sim.config.initialAFrequency" min="0.01" max="0.99" step="0.01" />
        </label>
        <label>Population cap
          <input type="number" v-model.number="sim.config.populationCap" min="10" max="2000" />
        </label>
        <label>Offspring per pair (= sibling group size)
          <input type="number" v-model.number="sim.config.offspringPerPair" min="2" max="12" />
        </label>
        <label>Base survival chance (no altruist)
          <input type="number" v-model.number="sim.config.baseSurvivalChance" min="0" max="1" step="0.05" />
        </label>
        <label>Altruist survival chance
          <input type="number" v-model.number="sim.config.altruistSurvivalChance" min="0" max="1" step="0.05" />
        </label>
        <label>Altruist reproduction chance
          <input type="number" v-model.number="sim.config.altruistReproductionChance" min="0" max="1" step="0.05" />
        </label>
      </div>
    </section>

    <!-- Controls -->
    <section class="section controls">
      <button @click="reset">Reset</button>
      <button @click="stepOnce" :disabled="sim.isExtinct.value">Step ×1</button>
      <button @click="runN(10)" :disabled="sim.isExtinct.value">Run ×10</button>
      <button @click="runN(50)" :disabled="sim.isExtinct.value">Run ×50</button>
      <button @click="toggleAuto" :class="{ active: autoRunning }">
        {{ autoRunning ? 'Pause' : 'Auto Run' }}
      </button>
    </section>

    <!-- Current stats -->
    <section class="section" v-if="sim.currentStats.value">
      <h3>Generation {{ sim.currentStats.value.generation }}</h3>

      <div v-if="sim.isExtinct.value" class="extinct">Population extinct!</div>
      <div v-else-if="sim.aAlleleGone.value" class="extinct">A allele lost from population</div>

      <table class="stats-table">
        <tr>
          <th>Total population</th>
          <td>{{ sim.currentStats.value.total }}</td>
        </tr>
        <tr class="aa-row">
          <th>AA born (altruists this gen)</th>
          <td>{{ sim.currentStats.value.altruistsBorn }}</td>
        </tr>
        <tr class="aa-row">
          <th>AA in breeding pool</th>
          <td>{{ sim.currentStats.value.AA }} <span style="color:var(--text-muted);font-size:0.8em">(only &gt;0 if reproduction chance &gt; 0)</span></td>
        </tr>
        <tr class="carrier-row">
          <th>Aa (carrier)</th>
          <td>{{ sim.currentStats.value.Aa }}</td>
        </tr>
        <tr class="normal-row">
          <th>aa (normal)</th>
          <td>{{ sim.currentStats.value.aa }}</td>
        </tr>
        <tr>
          <th>A freq (breeders only)</th>
          <td>{{ pct(sim.currentStats.value.aFreq) }}</td>
        </tr>
        <tr>
          <th>A freq (all born incl. altruists)</th>
          <td>{{ pct(sim.currentStats.value.trueAFreq) }}</td>
        </tr>
        <tr>
          <th>Sibling groups this gen</th>
          <td>{{ sim.currentStats.value.groupsTotal }}
            ({{ sim.currentStats.value.groupsSaved }} survived,
             {{ sim.currentStats.value.groupsLost }} lost)</td>
        </tr>
      </table>
    </section>

    <!-- History table (last 100 rows) -->
    <section class="section">
      <h3>History (last 100 generations)</h3>
      <div class="table-scroll">
        <table class="history-table">
          <thead>
            <tr>
              <th>Gen</th>
              <th>Total</th>
              <th class="aa-col">AA born</th>
              <th class="carrier-col">Aa</th>
              <th class="normal-col">aa</th>
              <th>A freq</th>
              <th>Groups saved/lost</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in sim.history.value.slice(-100).reverse()" :key="row.generation">
              <td>{{ row.generation }}</td>
              <td>{{ row.total }}</td>
              <td class="aa-col">{{ row.altruistsBorn }}</td>
              <td class="carrier-col">{{ row.Aa }}</td>
              <td class="normal-col">{{ row.aa }}</td>
              <td>{{ pct(row.aFreq) }}</td>
              <td>{{ row.groupsSaved }} / {{ row.groupsLost }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<style scoped>
.debug-panel {
  padding: 1.5rem;
  max-width: 900px;
  margin: 0 auto;
}

h2 { margin-bottom: 1rem; font-size: 1.4rem; }
h3 { margin-bottom: 0.5rem; font-size: 1rem; color: var(--text-muted); }

.section {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 8px;
  padding: 1rem;
  margin-bottom: 1rem;
}

.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 0.75rem;
}

label {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  font-size: 0.85rem;
  color: var(--text-muted);
}

input[type="number"] {
  background: var(--bg);
  border: 1px solid var(--border);
  border-radius: 4px;
  color: var(--text);
  padding: 0.3rem 0.5rem;
  font-size: 0.9rem;
}

.controls {
  display: flex;
  gap: 0.5rem;
  flex-wrap: wrap;
}

button {
  background: var(--surface);
  border: 1px solid var(--border);
  color: var(--text);
  border-radius: 6px;
  padding: 0.4rem 0.9rem;
  cursor: pointer;
  font-size: 0.9rem;
  transition: border-color 0.2s;
}
button:hover:not(:disabled) { border-color: var(--accent); }
button:disabled { opacity: 0.4; cursor: not-allowed; }
button.active { border-color: var(--accent); color: var(--accent); }

.extinct {
  background: #7f1d1d;
  border: 1px solid #ef4444;
  border-radius: 4px;
  padding: 0.4rem 0.75rem;
  margin-bottom: 0.75rem;
  font-size: 0.9rem;
}

.stats-table, .history-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;
}
.stats-table th, .stats-table td,
.history-table th, .history-table td {
  padding: 0.3rem 0.6rem;
  border-bottom: 1px solid var(--border);
  text-align: left;
}
.stats-table th { color: var(--text-muted); width: 200px; }
.history-table th { color: var(--text-muted); }

.aa-row td, .aa-col     { color: var(--color-AA); }
.carrier-row td, .carrier-col { color: var(--color-Aa); }
.normal-row td, .normal-col  { color: var(--color-aa); }

.table-scroll {
  overflow-x: auto;
  max-height: 400px;
  overflow-y: auto;
}
</style>
