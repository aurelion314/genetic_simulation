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

    <section class="section mechanics">
      <h3>Model Mechanics (what this simulation actually does)</h3>
      <ul>
        <li>Adults pair randomly; each pair produces <strong>n offspring</strong> ("Offspring per pair").</li>
        <li>Each sibling group then faces one shared survival event.</li>
        <li>If the group has <strong>at least one AA</strong>, group survival chance is <code>altruistSurvivalChance</code>.</li>
        <li>If no AA appears, group survival chance is <code>baseSurvivalChance</code>.</li>
        <li>After a group survives, each AA survives to breed only with <code>altruistReproductionChance</code> (0 means always fatal).</li>
      </ul>
      <div class="mechanics-note">
        This means AA does not directly "save everyone for sure" unless <code>altruistSurvivalChance = 1</code>.
        It only switches the group from the base survival regime to the altruist survival regime.
      </div>
    </section>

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
        <label>Offspring per pair (also = sibling group size — affects both equilibrium level and minimum family size)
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

    <!-- Viability checks -->
    <section class="section hamilton" :class="sim.hamilton.value.passes ? 'passes' : 'fails'">
      <h3>Gene &amp; Population Viability</h3>

      <div class="condition-row" :class="sim.hamilton.value.necessaryPasses ? 'ok' : 'bad'">
        <strong>1. Can altruist groups beat baseline deaths (rate check)?</strong>
        <template v-if="sim.hamilton.value.ra > 0">
          Effective altruist advantage &gt; baseline damage:
          {{ (sim.hamilton.value.s1 * (1 + sim.hamilton.value.ra)).toFixed(2) }}
          {{ sim.hamilton.value.necessaryPasses ? '>' : '≤' }}
          {{ (2 * sim.hamilton.value.s0).toFixed(2) }}
          (includes AA reproduction factor rₐ={{ sim.hamilton.value.ra.toFixed(2) }})
        </template>
        <template v-else>
          Altruist-group survival must exceed twice baseline survival:
          {{ sim.hamilton.value.s1.toFixed(2) }} {{ sim.hamilton.value.necessaryPasses ? '>' : '≤' }} {{ (2 * sim.hamilton.value.s0).toFixed(2) }}
        </template>
        <span v-if="!sim.hamilton.value.necessaryPasses"> — fails: no family size can rescue the allele under these rates</span>
      </div>

      <div class="condition-row" :class="sim.hamilton.value.numericPasses ? 'ok' : 'bad'">
        <strong>2. Does A increase when rare? (primary numeric test)</strong>
        Starting at A={{ pct(sim.hamilton.value.rareInitialP) }}, one deterministic step gives
        p′={{ pct(sim.hamilton.value.rareNextP) }}
        (growth {{ sim.hamilton.value.rareGrowthFactor.toFixed(3) }}×,
        Δp={{ sim.hamilton.value.rareDeltaP.toFixed(4) }})
        <span v-if="sim.hamilton.value.numericPasses"> — grows when rare</span>
        <span v-else> — declines when rare</span>
      </div>

      <div class="condition-row" :class="sim.hamilton.value.numericPasses ? 'ok' : 'bad'">
        <strong>3. Practical minimum family size (numeric search):</strong>
        <span v-if="sim.hamilton.value.nMinNumeric !== Infinity">n_min = {{ sim.hamilton.value.nMinNumeric }} (searched n=2..30)</span>
        <span v-else>no invading family size found in n=2..30</span>
      </div>

      <div class="condition-row" :class="sim.hamilton.value.demographicPasses === undefined ? 'warn' : (sim.hamilton.value.demographicPasses ? 'ok' : 'bad')">
        <strong>4. Is total population self-sustaining?</strong>
        <template v-if="sim.hamilton.value.replacementPerPairStart !== undefined">
          Need expected breeders per parent pair to stay at or above 2.
          Start: {{ sim.hamilton.value.replacementPerPairStart.toFixed(2) }}
          <span v-if="sim.hamilton.value.replacementPerPairEq !== undefined">; near equilibrium: {{ sim.hamilton.value.replacementPerPairEq.toFixed(2) }}</span>
          <span v-if="sim.hamilton.value.demographicPasses"> — sustainable</span>
          <span v-else> — below replacement, so population can crash before gene equilibrium is reached</span>
        </template>
        <template v-else>
          Replacement check is unavailable in the current model output.
        </template>
      </div>

      <div v-if="sim.hamilton.value.genePasses" class="condition-row"
           :class="sim.hamilton.value.driftRisk === 'low' ? 'ok' : sim.hamilton.value.driftRisk === 'moderate' ? 'warn' : 'bad'">
        <strong>5. Drift stability — <span :class="'risk-' + sim.hamilton.value.driftRisk">{{ sim.hamilton.value.driftRisk }} overall risk</span></strong>
        <div class="drift-subrow"
             :class="sim.hamilton.value.invasionRelevant ? ('risk-' + sim.hamilton.value.invasionRisk) : 'risk-neutral'">
          <span class="drift-label">Invasion from rarity (p≈1%)</span>
          selection/drift = {{ sim.hamilton.value.invasionRatio.toFixed(2) }}×
          —
          <strong v-if="sim.hamilton.value.invasionRelevant">{{ sim.hamilton.value.invasionRisk }} risk</strong>
          <strong v-else>context-only check</strong>
          <span v-if="sim.hamilton.value.invasionRelevant" class="drift-hint">
            this matters because initial A is low; increase pop cap, offspring, or start higher
          </span>
          <span v-else class="drift-hint">
            not currently limiting because initial A is already {{ pct(sim.config.initialAFrequency) }}
          </span>
        </div>
        <div class="drift-subrow" :class="'risk-' + sim.hamilton.value.persistRisk">
          <span class="drift-label">Persistence</span>
          at equilibrium: ~{{ sim.hamilton.value.expectedCarriers }} Aa carriers
          ({{ pct(sim.hamilton.value.eqAFreq * 2) }} of {{ sim.config.populationCap }})
          — <strong>{{ sim.hamilton.value.persistRisk }} risk</strong>
          <span v-if="sim.hamilton.value.persistRisk !== 'low'" class="drift-hint">
            raise population cap or family size to increase carrier count
          </span>
        </div>
      </div>

      <div class="hamilton-verdict">
        <template v-if="sim.hamilton.value.passes">
          ✓ Gene <strong>should persist</strong> and population replacement is viable
        </template>
        <template v-else-if="sim.hamilton.value.genePasses && !sim.hamilton.value.demographicPasses">
          ⚠ Gene can be favored in frequency terms, but <strong>population is below replacement</strong>
          (expected breeders per pair &lt; 2), so extinction is likely before equilibrium
        </template>
        <template v-else-if="!sim.hamilton.value.necessaryPasses">
          ✗ Gene <strong>cannot persist at any family size</strong> — increase altruist survival or decrease base survival
        </template>
        <template v-else>
          ✗ Gene <strong>dies due to small family size</strong>
          <span v-if="sim.hamilton.value.nMinNumeric !== Infinity"> — need n ≥ {{ sim.hamilton.value.nMinNumeric }}</span>
        </template>
      </div>

      <div v-if="sim.equilibrium.value.valid" class="equilibrium">
        <strong>Predicted equilibrium A freq: {{ pct(sim.equilibrium.value.aFreq) }}</strong>
        <span v-if="sim.currentStats.value" class="eq-actual">
          (current: {{ pct(sim.currentStats.value.aFreq) }})
        </span>
        <span v-if="sim.equilibrium.value.note" class="eq-note"> — {{ sim.equilibrium.value.note }}</span>
      </div>
      <div class="drift-note">
        ⚠ Even above threshold, the gene will eventually go extinct by <strong>genetic drift</strong>
        in a finite population — this is expected. Larger populations drift more slowly.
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
        <tr>
          <th>Groups with vs without AA</th>
          <td>{{ sim.currentStats.value.groupsWithAltruist }} with AA,
              {{ sim.currentStats.value.groupsWithoutAltruist }} without AA</td>
        </tr>
        <tr>
          <th>Altruists consumed this gen</th>
          <td>{{ sim.currentStats.value.altruistsConsumed }}</td>
        </tr>
        <tr>
          <th>Survivors before cap</th>
          <td>{{ sim.currentStats.value.survivorsBeforeCap }}</td>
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

.hamilton { transition: border-color 0.3s; }
.hamilton.passes { border-color: #22c55e; }
.hamilton.fails  { border-color: #ef4444; }

.hamilton-verdict {
  font-size: 0.9rem;
  margin-top: 0.25rem;
}
.hamilton.passes .hamilton-verdict { color: #22c55e; }
.hamilton.fails  .hamilton-verdict { color: #ef4444; }

.condition-row {
  font-size: 0.88rem;
  padding: 0.3rem 0.5rem;
  border-radius: 4px;
  margin: 0.3rem 0;
  border-left: 3px solid transparent;
}
.condition-row.ok   { border-left-color: #22c55e; background: rgba(34,197,94,0.07); }
.condition-row.warn { border-left-color: #facc15; background: rgba(250,204,21,0.07); }
.condition-row.bad  { border-left-color: #ef4444; background: rgba(239,68,68,0.07); }

.drift-subrow {
  margin-top: 0.25rem;
  margin-left: 0.5rem;
  font-size: 0.85rem;
}
.drift-label {
  font-weight: 600;
  margin-right: 0.15rem;
}
.drift-hint {
  color: var(--text-muted);
  font-style: italic;
  font-size: 0.82rem;
}
.risk-low      { color: #22c55e; }
.risk-moderate { color: #facc15; }
.risk-high     { color: #ef4444; }
.risk-neutral  { color: var(--text-muted); }

.equilibrium {
  margin-top: 0.5rem;
  font-size: 0.9rem;
  color: #facc15;
}
.eq-actual { color: var(--text-muted); margin-left: 0.25rem; }
.eq-note   { color: var(--text-muted); font-style: italic; }

.drift-note {
  margin-top: 0.4rem;
  font-size: 0.8rem;
  color: var(--text-muted);
}

.mechanics ul {
  margin: 0.4rem 0 0;
  padding-left: 1.1rem;
  font-size: 0.88rem;
}

.mechanics li {
  margin: 0.25rem 0;
}

.mechanics-note {
  margin-top: 0.45rem;
  font-size: 0.82rem;
  color: var(--text-muted);
}

.table-scroll {
  overflow-x: auto;
  max-height: 400px;
  overflow-y: auto;
}
</style>
