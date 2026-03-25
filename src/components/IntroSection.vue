<template>
  <header class="intro">
    <div class="intro-badge">Evolution · Kin Selection</div>
    <h1 class="intro-title">When Dying for Your Family Makes Genetic Sense</h1>
    <p class="intro-lead">
      Can a gene that prevents its carrier from reproducing still spread through a population?
      The answer is yes — as long as it benefits the right relatives.
    </p>

    <div class="intro-cards">
      <div class="intro-card">
        <div class="card-icon">🧬</div>
        <h3>The Gene</h3>
        <p>
          Allele <strong class="a-color">A</strong> is recessive. Only individuals with two copies
          (<strong class="aa-color">AA</strong>) express the trait. Whatever that trait is —
          fighting off predators, hoarding resources, intimidating rivals — it raises their
          group's survival odds while preventing the carrier from reproducing.
        </p>
      </div>

      <div class="intro-card">
        <div class="card-icon">👨‍👩‍👧‍👦</div>
        <h3>The Mechanism</h3>
        <p>
          Siblings share ~50% of their genes. When an <strong class="aa-color">AA</strong>
          individual's trait improves sibling group survival, it boosts the odds that copies of
          <strong class="a-color">A</strong> — carried by those siblings — make it to the
          next generation.
        </p>
      </div>

      <div class="intro-card">
        <div class="card-icon">📐</div>
        <h3>Hamilton's Rule</h3>
        <p>
          A gene spreads when <strong>rB &gt; C</strong> — relatedness × benefit exceeds cost.
          With full siblings (r ≈ 0.5), raising a few relatives' survival chances can overcome
          even a 100% reproductive cost to the carrier.
        </p>
      </div>

      <div class="intro-card">
        <div class="card-icon">💡</div>
        <h3>The Key Insight</h3>
        <p>
          The carrier doesn't have to be noble or selfless. They could be aggressive, antisocial,
          or simply infertile as a side-effect. What matters is the <em>gene's</em> net effect
          across all copies — including those hiding in relatives.
        </p>
      </div>
    </div>
  </header>
</template>

<style scoped>
.intro {
  padding: 3rem 0 2.5rem;
  border-bottom: 1px solid var(--border);
}

.intro-badge {
  display: inline-block;
  background: rgba(99, 102, 241, 0.12);
  color: var(--accent);
  border: 1px solid rgba(99, 102, 241, 0.3);
  border-radius: 100px;
  padding: 0.2rem 0.85rem;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  margin-bottom: 1.1rem;
}

.intro-title {
  font-size: clamp(1.6rem, 3.5vw, 2.4rem);
  font-weight: 700;
  line-height: 1.2;
  margin-bottom: 0.9rem;
  max-width: 680px;
}

.intro-lead {
  font-size: 1.05rem;
  color: var(--text-muted);
  max-width: 580px;
  margin-bottom: 2rem;
  line-height: 1.75;
}

.intro-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 1rem;
}

.intro-card {
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: 10px;
  padding: 1.25rem;
}

.card-icon {
  font-size: 1.6rem;
  margin-bottom: 0.6rem;
  line-height: 1;
}

.intro-card h3 {
  font-size: 0.92rem;
  font-weight: 600;
  margin-bottom: 0.5rem;
}

.intro-card p {
  font-size: 0.84rem;
  color: var(--text-muted);
  line-height: 1.65;
}

.a-color  { color: var(--color-Aa); }
.aa-color { color: var(--color-AA); }
</style>
