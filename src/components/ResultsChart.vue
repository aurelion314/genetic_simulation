<template>
  <section class="chart-section">
    <div class="chart-header">
      <h2 class="chart-title">A Allele Frequency Over Time</h2>
      <p class="chart-sub">
        Live chart showing how the altruism allele rises, falls, or stabilizes across generations.
        Coming in Phase 5.
      </p>
    </div>
    <div class="chart-placeholder">
      <div class="chart-ph-inner">
        <div class="ph-axis-y">
          <span>100%</span>
          <span>75%</span>
          <span>50%</span>
          <span>25%</span>
          <span>0%</span>
        </div>
        <div class="ph-graph">
          <!-- Decorative SVG placeholder curve -->
          <svg viewBox="0 0 400 120" preserveAspectRatio="none" class="ph-svg">
            <polyline
              points="0,110 40,95 80,72 120,55 160,48 200,44 240,42 280,41 320,40 360,40 400,40"
              fill="none"
              stroke="rgba(99,102,241,0.35)"
              stroke-width="2"
              stroke-dasharray="6 4"
            />
          </svg>
          <div class="ph-label">Chart will render here</div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.chart-section {
  margin-top: 0.5rem;
}

.chart-header {
  margin-bottom: 1rem;
}

.chart-title {
  font-size: 1.2rem;
  font-weight: 600;
  margin-bottom: 0.3rem;
}

.chart-sub {
  font-size: 0.84rem;
  color: var(--text-muted);
}

.chart-placeholder {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 1.5rem;
  height: 200px;
  display: flex;
  align-items: stretch;
}

.chart-ph-inner {
  display: flex;
  gap: 0.75rem;
  width: 100%;
}

.ph-axis-y {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  font-size: 0.72rem;
  color: var(--text-muted);
  text-align: right;
  min-width: 30px;
}

.ph-graph {
  flex: 1;
  position: relative;
  border-left: 1px solid var(--border);
  border-bottom: 1px solid var(--border);
}

.ph-svg {
  width: 100%;
  height: 100%;
  position: absolute;
  inset: 0;
}

.ph-label {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.82rem;
  color: var(--text-muted);
  font-style: italic;
}
</style>
