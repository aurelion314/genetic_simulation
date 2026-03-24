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

  /**
   * Threshold analysis for the current config.
   *
   * The A gene faces two conditions to persist:
   *
   * 1. NECESSARY (independent of family size):
   *    s₁ > 2·s₀
   *    If this fails, no family size can save the gene. Intuition: in any Aa×Aa
   *    family, 1/4 of offspring are AA (sterile "cost") and 1/2 are Aa (the
   *    gene's productive carriers). The survival boost must overcome this 2:1
   *    ratio, requiring the altruist group to survive at more than twice the rate
   *    of unprotected groups.
   *
   * 2. FAMILY SIZE (given condition 1 holds):
   *    Family size affects how often an altruist actually appears in a sibling group.
   *    α = 1 - (3/4)ⁿ  is the probability a sibling group from two Aa parents
   *    contains at least one altruist. With only one child, no siblings to save.
   *
   *    Full threshold: 3α·s₁ > 2·s₀·(1 + 2α)
   *
   *    Rearranged to find minimum α (and thus minimum n):
   *    α_min = 2·s₀ / (3·s₁ - 4·s₀)
   *    n_min = ⌈-ln(1 - α_min) / ln(4/3)⌉
   *
   *    As n→∞, α→1 and this collapses to the necessary condition s₁ > 2s₀.
   *    As n=1, α=0.25 and you need s₁ > 4s₀.
   */
  const hamilton = computed(() => {
    const n  = config.offspringPerPair
    const s0 = config.baseSurvivalChance
    const s1 = config.altruistSurvivalChance

    // α: probability a sibling group from Aa×Aa parents has ≥1 altruist
    const alpha = 1 - Math.pow(0.75, n)

    // Necessary condition (n-independent)
    const necessaryPasses = s1 > 2 * s0

    // Full condition including family size effect
    const lhs    = 3 * alpha * s1
    const rhs    = 2 * s0 * (1 + 2 * alpha)
    const passes = lhs > rhs

    // Minimum family size (when necessary condition is met)
    let nMin = Infinity
    if (necessaryPasses) {
      const alphaDenom = 3 * s1 - 4 * s0
      if (alphaDenom > 0) {
        const alphaMin = 2 * s0 / alphaDenom
        if (alphaMin < 1) {
          nMin = Math.floor(-Math.log(1 - alphaMin) / Math.log(4 / 3)) + 1
        }
      }
    }

    // Selection pressure at the starting frequency vs genetic drift
    // Near the threshold, selection scales as f² (very weak when A is rare)
    // If selection < drift, the gene will likely die before reaching equilibrium
    const f0 = config.initialAFrequency  // A allele freq → use as Aa carrier freq proxy
    const A  = alpha * s1 / 2 + (1 - alpha) * 2 * s0 / 3
    const B  = alpha * s1 / 4 + (1 - alpha) * s0 / 3
    const denom0 = f0 * f0 * (A + B - s0) + s0
    const fPrime0 = denom0 > 0
      ? (f0 * f0 * A + f0 * (1 - f0) * s0) / denom0
      : f0
    const deltaF = fPrime0 - f0   // selection push per generation at f0

    // Drift SD per generation (standard population genetics estimate)
    // Family-level all-or-nothing survival amplifies this in practice
    const N      = config.populationCap
    const driftSD = Math.sqrt(f0 * (1 - f0) / Math.max(N, 1))

    const selDriftRatio = driftSD > 0 ? deltaF / driftSD : 0
    const driftRisk = selDriftRatio < 1   ? 'high'
                    : selDriftRatio < 2   ? 'moderate'
                    :                       'low'

    return { lhs, rhs, passes, necessaryPasses, alpha, nMin, s0, s1, n,
             deltaF, driftSD, selDriftRatio, driftRisk }
  })

  /**
   * Predicted equilibrium A allele frequency (analytical).
   *
   * Derived from the fixed-point condition on Aa carrier frequency among breeders.
   * Since AA agents can't breed (altruistReproductionChance=0), the A allele only
   * exists in Aa heterozygotes. The equilibrium Aa carrier frequency is:
   *
   *   f_eq = 2(1 - 2s₀) / (3 - 4s₀)   [large-n approximation, s₁=1]
   *
   * Since all A alleles are in Aa carriers:
   *   A allele freq = f_eq / 2 = (1 - 2s₀) / (3 - 4s₀)
   *
   * Valid when: s₀ < 0.5 AND s₁ = 1.0
   * The approximation assumes families are large enough that most Aa×Aa groups
   * contain at least one altruist. Accuracy improves with larger offspringPerPair.
   *
   * When altruistReproductionChance > 0, some AA breed and the formula shifts upward
   * (more A alleles in pool). The formula below adds a correction for this.
   */
  const equilibrium = computed(() => {
    const s0 = config.baseSurvivalChance
    const s1 = config.altruistSurvivalChance
    const n  = config.offspringPerPair
    const rc = config.altruistReproductionChance

    // Only meaningful when the full threshold is met
    if (!hamilton.value.passes) return { aFreq: 0, valid: false, note: 'Below threshold — gene dies out' }

    const alpha = hamilton.value.alpha

    // General equilibrium: fixed point of the Aa carrier frequency among breeders.
    // Derived from per-pair A-allele accounting across all pair types (Aa×Aa, Aa×aa, aa×aa).
    //
    //   A_coeff = α·s₁/2 + (1−α)·2s₀/3    [A alleles contributed per Aa×Aa unit]
    //   B_coeff = α·s₁/4 + (1−α)·s₀/3     [aa contribution per Aa×Aa unit]
    //   f_eq (Aa carrier freq) = (A_coeff − s₀) / (A_coeff + B_coeff − s₀)
    //   A allele freq = f_eq / 2  (all A alleles live in Aa carriers when rc=0)
    const A = alpha * s1 / 2 + (1 - alpha) * 2 * s0 / 3
    const B = alpha * s1 / 4 + (1 - alpha) * s0 / 3
    const denom = A + B - s0
    if (denom <= 0) return { aFreq: 0, valid: false, note: 'Unstable' }

    const f_eq = (A - s0) / denom
    if (f_eq <= 0) return { aFreq: 0, valid: false, note: 'Below threshold — gene dies out' }

    // Boost when AA can sometimes breed
    const reproBoost = rc > 0 ? rc * f_eq * 0.25 : 0
    const aFreq = Math.max(0, Math.min(0.5, f_eq / 2 + reproBoost))

    return { aFreq, fAa: f_eq, alpha, valid: true, note: '' }
  })

  return {
    config,
    generation,
    agents,
    history,
    currentStats,
    isExtinct,
    aAlleleGone,
    hamilton,
    equilibrium,
    init,
    step,
  }
}
