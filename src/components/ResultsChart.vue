<script setup>
import { inject, computed } from 'vue'
import { Line } from 'vue-chartjs'
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend)

const sim = inject('sim')

// Down-sample history for performance when there are many generations
const displayHistory = computed(() => {
  const h = sim.history.value
  if (h.length <= 300) return h
  // Keep every Nth point so we stay at ~300 points max
  const step = Math.ceil(h.length / 300)
  return h.filter((_, i) => i % step === 0 || i === h.length - 1)
})

const chartData = computed(() => {
  const h = displayHistory.value
  const eqFreq = sim.equilibrium.value.valid ? sim.equilibrium.value.aFreq * 100 : null

  return {
    labels: h.map(r => r.generation),
    datasets: [
      {
        label: 'A allele frequency',
        data: h.map(r => +(r.aFreq * 100).toFixed(2)),
        borderColor: '#6366f1',
        backgroundColor: 'rgba(99, 102, 241, 0.12)',
        fill: true,
        tension: 0.35,
        pointRadius: h.length > 80 ? 0 : 2,
        pointHoverRadius: 4,
        borderWidth: 2,
        order: 1,
      },
      {
        label: 'Aa carrier frequency',
        data: h.map(r => +((r.Aa / (r.total || 1)) * 100).toFixed(2)),
        borderColor: '#f97316',
        backgroundColor: 'transparent',
        fill: false,
        tension: 0.35,
        pointRadius: 0,
        pointHoverRadius: 4,
        borderWidth: 1.5,
        borderDash: [],
        order: 2,
      },
      ...(eqFreq !== null ? [{
        label: 'Predicted equilibrium',
        data: h.map(() => +eqFreq.toFixed(2)),
        borderColor: '#facc15',
        backgroundColor: 'transparent',
        fill: false,
        tension: 0,
        pointRadius: 0,
        borderWidth: 1.5,
        borderDash: [8, 5],
        order: 3,
      }] : []),
    ],
  }
})

const chartOptions = computed(() => ({
  responsive: true,
  maintainAspectRatio: false,
  animation: { duration: 0 },
  interaction: {
    mode: 'index',
    intersect: false,
  },
  scales: {
    x: {
      ticks: {
        color: '#8892a4',
        maxTicksLimit: 10,
        font: { size: 11 },
      },
      grid: { color: '#2a2d3a' },
      title: {
        display: true,
        text: 'Generation',
        color: '#8892a4',
        font: { size: 11 },
      },
    },
    y: {
      min: 0,
      max: 100,
      ticks: {
        color: '#8892a4',
        font: { size: 11 },
        callback: v => v + '%',
      },
      grid: { color: '#2a2d3a' },
      title: {
        display: true,
        text: 'Frequency',
        color: '#8892a4',
        font: { size: 11 },
      },
    },
  },
  plugins: {
    legend: {
      labels: {
        color: '#e2e8f0',
        font: { size: 12 },
        boxWidth: 16,
        padding: 16,
      },
    },
    tooltip: {
      backgroundColor: '#1a1d27',
      borderColor: '#2a2d3a',
      borderWidth: 1,
      titleColor: '#e2e8f0',
      bodyColor: '#8892a4',
      callbacks: {
        title: items => `Generation ${items[0].label}`,
        label: ctx => ` ${ctx.dataset.label}: ${ctx.parsed.y.toFixed(1)}%`,
      },
    },
  },
}))
</script>

<template>
  <section class="chart-section">
    <div class="chart-header">
      <div>
        <h2 class="chart-title">Gene Frequency Over Time</h2>
        <p class="chart-sub">
          Watch the <span class="label-a">A allele</span> rise toward equilibrium
          (or drift to extinction) as generations pass.
          <span class="label-eq">Dashed line</span> = predicted stable frequency.
        </p>
      </div>
      <div class="chart-meta" v-if="sim.currentStats.value">
        <span class="meta-item">
          <span class="meta-label">Generation</span>
          <strong>{{ sim.generation.value }}</strong>
        </span>
        <span class="meta-item">
          <span class="meta-label">Current A freq</span>
          <strong class="label-a">{{ (sim.currentStats.value.aFreq * 100).toFixed(1) }}%</strong>
        </span>
        <span class="meta-item" v-if="sim.equilibrium.value.valid">
          <span class="meta-label">Predicted eq.</span>
          <strong class="label-eq">{{ (sim.equilibrium.value.aFreq * 100).toFixed(1) }}%</strong>
        </span>
      </div>
    </div>

    <div class="chart-wrap">
      <Line :data="chartData" :options="chartOptions" />
    </div>
  </section>
</template>

<style scoped>
.chart-section {
  margin-top: 0.5rem;
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  margin-bottom: 1rem;
  flex-wrap: wrap;
}

.chart-title {
  font-size: 1.2rem;
  font-weight: 600;
  margin-bottom: 0.3rem;
}

.chart-sub {
  font-size: 0.83rem;
  color: var(--text-muted);
  line-height: 1.5;
}

.label-a  { color: #6366f1; font-weight: 500; }
.label-eq { color: #facc15; font-weight: 500; }

.chart-meta {
  display: flex;
  gap: 1.25rem;
  flex-shrink: 0;
}

.meta-item {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.1rem;
}

.meta-label {
  font-size: 0.72rem;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.meta-item strong {
  font-size: 1rem;
}

.chart-wrap {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 1.25rem 1rem 1rem;
  height: 260px;
}
</style>
