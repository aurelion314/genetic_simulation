<script setup>
import { inject } from 'vue'
const sim = inject('sim')
</script>

<template>
  <section class="flow-section">
    <p class="flow-eyebrow">How each generation works</p>

    <div class="flow-steps">
      <div class="flow-step">
        <div class="step-num">1</div>
        <div class="step-body">
          <h4>Pair &amp; breed</h4>
          <p>Adults pair up randomly. Each pair produces
            <strong>{{ sim.config.offspringPerPair }}</strong> offspring — a sibling group.</p>
        </div>
      </div>

      <div class="flow-arrow">→</div>

      <div class="flow-step">
        <div class="step-num">2</div>
        <div class="step-body">
          <h4>Survival challenge</h4>
          <p>The whole sibling group faces a single threat together. They survive or die as a unit.</p>
        </div>
      </div>

      <div class="flow-arrow">→</div>

      <div class="flow-step">
        <div class="step-num">3</div>
        <div class="step-body">
          <h4>AA raises the odds</h4>
          <p>Groups with at least one <strong class="c-AA">AA</strong> member survive at
            <strong>{{ (sim.config.altruistSurvivalChance * 100).toFixed(0) }}%</strong>.
            Groups without survive at
            <strong>{{ (sim.config.baseSurvivalChance * 100).toFixed(0) }}%</strong>.</p>
        </div>
      </div>

      <div class="flow-arrow">→</div>

      <div class="flow-step">
        <div class="step-num">4</div>
        <div class="step-body">
          <h4>AA is sterile</h4>
          <p>Even in a surviving group, <strong class="c-AA">AA</strong> individuals
            {{ sim.config.altruistReproductionChance === 0
              ? 'cannot reproduce'
              : `reproduce with ${(sim.config.altruistReproductionChance * 100).toFixed(0)}% chance` }}.
            Their siblings carry the allele forward.</p>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.flow-section {
  margin: 0.5rem 0 2rem;
  padding: 1.5rem 0;
  border-top: 1px solid var(--border);
}

.flow-eyebrow {
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--text-muted);
  margin-bottom: 1.1rem;
}

.flow-steps {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.flow-step {
  flex: 1;
  min-width: 180px;
  display: flex;
  gap: 0.75rem;
  align-items: flex-start;
}

.step-num {
  flex-shrink: 0;
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.7rem;
  font-weight: 700;
  color: var(--text-muted);
  margin-top: 1px;
}

.step-body h4 {
  font-size: 0.82rem;
  font-weight: 600;
  margin-bottom: 0.25rem;
  color: var(--text);
}

.step-body p {
  font-size: 0.79rem;
  color: var(--text-muted);
  line-height: 1.6;
}

.flow-arrow {
  color: var(--border);
  font-size: 1.1rem;
  padding-top: 2px;
  flex-shrink: 0;
  align-self: flex-start;
  margin-top: 3px;
}

.c-AA { color: var(--color-AA); }
</style>
