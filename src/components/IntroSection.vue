<template>
  <header class="intro">
    <p class="intro-eyebrow">Evolution &middot; Kin Selection</p>

    <h1 class="intro-title">
      When <span class="title-accent">dying for your family</span><br>makes genetic sense
    </h1>

    <p class="intro-lead">
      Can a gene that prevents its carrier from reproducing still spread through a population?
      The answer is yes — as long as it benefits the right relatives.
    </p>

    <div class="intro-cards">
      <div class="intro-card">
        <h3>The Gene</h3>
        <p>
          Allele <strong class="a-color">A</strong> is recessive. Only individuals with two copies
          (<strong class="aa-color">AA</strong>) express the trait — whatever it is. Fighting off
          predators, dominating rivals, hoarding resources. It raises the group's survival odds
          while preventing the carrier from reproducing.
        </p>
      </div>

      <div class="intro-card">
        <h3>The Mechanism</h3>
        <p>
          Siblings share ~50% of their genes. When an <strong class="aa-color">AA</strong>
          individual's trait improves sibling group survival, it boosts the odds that copies of
          <strong class="a-color">A</strong> — hiding in those siblings — make it to the
          next generation.
        </p>
      </div>

      <div class="intro-card">
        <h3>Hamilton's Rule</h3>
        <p>
          A gene spreads when <strong>rB &gt; C</strong> — relatedness × benefit exceeds cost.
          With full siblings (r&nbsp;≈&nbsp;0.5), raising a few relatives' survival chances
          can overcome even a 100% reproductive cost to the carrier.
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

.intro-eyebrow {
  font-size: 0.72rem;
  font-weight: 600;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--text-muted);
  margin-bottom: 1.1rem;
}

.intro-title {
  font-size: clamp(1.75rem, 4vw, 2.6rem);
  font-weight: 700;
  line-height: 1.15;
  margin-bottom: 1rem;
  letter-spacing: -0.02em;
}

.title-accent {
  color: var(--accent);
}

.intro-lead {
  font-size: 1rem;
  color: var(--text-muted);
  max-width: 560px;
  margin-bottom: 2.25rem;
  line-height: 1.75;
}

.intro-cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 0;
}

.intro-card {
  padding: 1.4rem 1.5rem 1.4rem 1.25rem;
  border-left: 2px solid var(--border);
  transition: border-color 0.2s;
}

.intro-card:hover {
  border-left-color: var(--accent);
}


.intro-card h3 {
  font-size: 0.92rem;
  font-weight: 600;
  margin-bottom: 0.5rem;
  color: var(--text);
}

.intro-card p {
  font-size: 0.84rem;
  color: var(--text-muted);
  line-height: 1.7;
}

.a-color  { color: var(--color-Aa); }
.aa-color { color: var(--color-AA); }
</style>
