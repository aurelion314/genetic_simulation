<script setup>
import { ref, inject } from 'vue'

const sim = inject('sim')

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
      if (sim.isExtinct.value || sim.aAlleleGone.value) {
        clearInterval(autoInterval)
        autoRunning.value = false
        return
      }
      sim.step()
    }, 120)
  }
}

function reset() {
  if (autoRunning.value) toggleAuto()
  sim.init()
}
</script>

<template>
  <div class="panel">
    <div class="gen-row">
      <div>
        <div class="gen-number">Generation {{ sim.generation.value }}</div>
        <div class="gen-pop" v-if="sim.currentStats.value">
          {{ sim.currentStats.value.total.toLocaleString() }} individuals
        </div>
      </div>
      <div
        class="status-indicator"
        :class="{
          'status-running': autoRunning,
          'status-extinct': sim.isExtinct.value,
          'status-lost':    !sim.isExtinct.value && sim.aAlleleGone.value,
        }"
        :title="autoRunning ? 'Running' : sim.isExtinct.value ? 'Extinct' : 'Paused'"
      ></div>
    </div>

    <div v-if="sim.isExtinct.value" class="status-msg msg-extinct">
      Population extinct
    </div>
    <div v-else-if="sim.aAlleleGone.value" class="status-msg msg-lost">
      A allele lost — gene died out
    </div>

    <div class="btn-row">
      <button class="btn-reset" @click="reset">Reset</button>
      <button @click="stepOnce" :disabled="sim.isExtinct.value || sim.aAlleleGone.value">Step</button>
      <button @click="runN(10)"  :disabled="sim.isExtinct.value || sim.aAlleleGone.value">×10</button>
      <button @click="runN(50)"  :disabled="sim.isExtinct.value || sim.aAlleleGone.value">×50</button>
      <button
        class="btn-play"
        @click="toggleAuto"
        :class="{ active: autoRunning }"
        :disabled="sim.isExtinct.value || sim.aAlleleGone.value"
      >
        {{ autoRunning ? '⏸ Pause' : '▶ Run' }}
      </button>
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

.gen-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.6rem;
}

.gen-number {
  font-size: 1rem;
  font-weight: 600;
}

.gen-pop {
  font-size: 0.8rem;
  color: var(--text-muted);
  margin-top: 0.1rem;
}

.status-indicator {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--border);
  transition: background 0.3s;
}

.status-running { background: #22c55e; box-shadow: 0 0 6px #22c55e88; }
.status-extinct { background: #ef4444; }
.status-lost    { background: #f97316; }

.status-msg {
  font-size: 0.82rem;
  padding: 0.3rem 0.6rem;
  border-radius: 4px;
  margin-bottom: 0.6rem;
}

.msg-extinct {
  background: rgba(239, 68, 68, 0.12);
  border: 1px solid rgba(239, 68, 68, 0.3);
  color: #ef4444;
}

.msg-lost {
  background: rgba(249, 115, 22, 0.12);
  border: 1px solid rgba(249, 115, 22, 0.3);
  color: #f97316;
}

.btn-row {
  display: flex;
  gap: 0.4rem;
  flex-wrap: wrap;
}

button {
  background: var(--bg);
  border: 1px solid var(--border);
  color: var(--text);
  border-radius: 6px;
  padding: 0.35rem 0.75rem;
  cursor: pointer;
  font-size: 0.84rem;
  transition: border-color 0.15s, background 0.15s;
  white-space: nowrap;
}

button:hover:not(:disabled) {
  border-color: var(--accent);
  background: rgba(99, 102, 241, 0.08);
}

button:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.btn-reset {
  color: var(--text-muted);
}

.btn-play {
  margin-left: auto;
}

.btn-play.active {
  border-color: var(--accent);
  color: var(--accent);
  background: rgba(99, 102, 241, 0.1);
}
</style>
