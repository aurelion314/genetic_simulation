import { ref, reactive, computed } from 'vue'

/**
 * Kin Selection Simulation
 *
 * Gene model: A is the altruism allele (recessive expression)
 *   - AA: expresses the trait — protects their sibling group during survival phase
 *         survives to breed only with probability `altruistReproductionChance` (default 0)
 *   - Aa: carrier — no expression, breeds normally
 *   - aa: normal — no altruism, breeds normally
 *
 * Generation flow (this order is critical for kin selection to work):
 *   1. Adults pair up randomly and breed → each pair produces `offspringPerPair` siblings
 *   2. Each sibling group faces a survival challenge TOGETHER
 *      - Has an AA member? → group survives with `altruistSurvivalChance`
 *        AA then survives to breed only with probability `altruistReproductionChance`
 *      - No AA? → group survives with `baseSurvivalChance`
 *   3. Survivors become the next generation of adults
 *   4. Population is capped at `populationCap`
 *
 * Why siblings matter: when AA protects its group it's protecting brothers/sisters
 * who have ~50% chance of carrying the A allele themselves. This is kin selection.
 * If families were random strangers the gene would provide no benefit to itself.
 */

export function useSimulation() {

  // ─── Config ────────────────────────────────────────────────────────────────

  const config = reactive({
    initialPopulation:          100,
    initialAFrequency:          0.15,  // starting frequency of A allele
    populationCap:              300,
    baseSurvivalChance:         0.5,   // sibling group survival with no altruist
    altruistSurvivalChance:     1.0,   // sibling group survival with altruist present
    altruistReproductionChance: 0.0,   // chance AA survives to breed (0 = always sterile)
    offspringPerPair:           4,     // also = sibling group size
  })

  // ─── State ─────────────────────────────────────────────────────────────────

  const generation = ref(0)
  const agents     = ref([])
  const history    = ref([])

  let nextId = 0

  // ─── Helpers ───────────────────────────────────────────────────────────────

  function createAgent(genotype) {
    return { id: nextId++, genotype }
  }

  /** Sample a genotype from Hardy-Weinberg equilibrium given allele freq p(A) */
  function randomGenotype(aFreq) {
    const p = aFreq, q = 1 - p, r = Math.random()
    if (r < p * p)              return 'AA'
    if (r < p * p + 2 * p * q)  return 'Aa'
    return 'aa'
  }

  function shuffle(arr) {
    const a = [...arr]
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }

  // ─── Genetics ──────────────────────────────────────────────────────────────

  function inheritAllele(genotype) {
    if (genotype === 'AA') return 'A'
    if (genotype === 'aa') return 'a'
    return Math.random() < 0.5 ? 'A' : 'a'
  }

  function breed(p1, p2) {
    const a1 = inheritAllele(p1.genotype)
    const a2 = inheritAllele(p2.genotype)
    const genotype = a1 === 'A' && a2 === 'A' ? 'AA'
                   : a1 === 'a' && a2 === 'a' ? 'aa'
                   : 'Aa'
    return createAgent(genotype)
  }

  // ─── Stats ─────────────────────────────────────────────────────────────────

  function countGenotypes(list) {
    const counts = { AA: 0, Aa: 0, aa: 0 }
    for (const a of list) counts[a.genotype]++
    return counts
  }

  function aAlleleFreq(list) {
    if (list.length === 0) return 0
    const c = countGenotypes(list)
    return (2 * c.AA + c.Aa) / (2 * list.length)
  }

  function recordStats(meta = {}) {
    const breeders = agents.value
    const c = countGenotypes(breeders)

    // True A freq includes AA altruists born this gen (who aren't in the breeding pool)
    const altruistsBorn = meta.altruistsBorn ?? 0
    const totalBorn     = breeders.length + altruistsBorn
    const trueAFreq     = totalBorn === 0 ? 0
      : (2 * altruistsBorn + c.Aa + 2 * c.AA) / (2 * totalBorn)

    history.value.push({
      generation:     generation.value,
      total:          breeders.length,
      altruistsBorn,              // AA produced before they were consumed
      AA:             c.AA,       // AA in breeding pool (only >0 if altruistReproductionChance > 0)
      Aa:             c.Aa,
      aa:             c.aa,
      aFreq:          aAlleleFreq(breeders),   // A freq among breeders
      trueAFreq,                               // A freq including born-but-consumed altruists
      groupsTotal:    meta.groupsTotal  ?? 0,
      groupsSaved:    meta.groupsSaved  ?? 0,
      groupsLost:     meta.groupsLost   ?? 0,
    })
  }

  // ─── Core Step ─────────────────────────────────────────────────────────────

  function step() {
    if (agents.value.length === 0) return

    // 1. Pair up adults randomly and breed
    //    Each pair produces a sibling group of `offspringPerPair` offspring
    const parents = shuffle(agents.value)
    const siblingGroups = []

    for (let i = 0; i + 1 < parents.length; i += 2) {
      const siblings = []
      for (let k = 0; k < config.offspringPerPair; k++) {
        siblings.push(breed(parents[i], parents[i + 1]))
      }
      siblingGroups.push(siblings)
    }

    // 2. Survival phase — each sibling group faces a challenge together
    const nextGenPool = []
    let groupsSaved = 0, groupsLost = 0, altruistsBorn = 0

    for (const group of siblingGroups) {
      const altruist = group.find(a => a.genotype === 'AA')
      if (altruist) altruistsBorn++
      const survivalChance = altruist
        ? config.altruistSurvivalChance
        : config.baseSurvivalChance

      if (Math.random() < survivalChance) {
        groupsSaved++
        for (const a of group) {
          if (a.genotype === 'AA') {
            // Altruist survives to breed only by chance
            if (Math.random() < config.altruistReproductionChance) {
              nextGenPool.push(a)
            }
            // else: altruist is consumed by the act of protecting
          } else {
            nextGenPool.push(a)
          }
        }
      } else {
        groupsLost++
        // Entire sibling group perishes
      }
    }

    // 3. Population cap — randomly trim if needed
    const nextGen = nextGenPool.length > config.populationCap
      ? shuffle(nextGenPool).slice(0, config.populationCap)
      : nextGenPool

    // 4. Advance state
    generation.value++
    agents.value = nextGen
    recordStats({
      groupsTotal:   siblingGroups.length,
      groupsSaved,
      groupsLost,
      altruistsBorn,
    })
  }

  // ─── Public API ────────────────────────────────────────────────────────────

  function init() {
    nextId = 0
    generation.value = 0
    history.value    = []
    agents.value     = Array.from(
      { length: config.initialPopulation },
      () => createAgent(randomGenotype(config.initialAFrequency))
    )
    recordStats()
  }

  const currentStats = computed(() =>
    history.value[history.value.length - 1] ?? null
  )

  const isExtinct = computed(() =>
    generation.value > 0 && agents.value.length === 0
  )

  const aAlleleGone = computed(() => {
    if (!currentStats.value) return false
    return currentStats.value.aFreq === 0
  })

  return {
    config,
    generation,
    agents,
    history,
    currentStats,
    isExtinct,
    aAlleleGone,
    init,
    step,
  }
}
