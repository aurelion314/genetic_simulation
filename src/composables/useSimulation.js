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

// ─── Numerical genetics helpers (pure functions, outside reactive system) ────

/**
 * Compute expected next-generation genotype proportions given current breeder
 * genotype frequencies. Handles all six pair types and altruistReproductionChance.
 *
 * When ra > 0, AA agents can breed, creating AA×Aa, AA×aa, AA×AA pairs whose
 * offspring alter the composition of subsequent generations. This full accounting
 * is what lets the formulas remain accurate for any value of ra.
 */
function computeNextGenFreqs(fAA, fAa, faa, { offspringPerPair: n, baseSurvivalChance: s0, altruistSurvivalChance: s1, altruistReproductionChance: ra }) {
  const pAnyAA_AaAa = 1 - Math.pow(0.75, n) // P(>=1 AA | Aa×Aa)
  const pNoAA_AaAa  = 1 - pAnyAA_AaAa
  const pAnyAA_AAAa = 1 - Math.pow(0.50, n) // P(>=1 AA | AA×Aa)
  const pNoAA_AAAa  = 1 - pAnyAA_AAAa

  let nAA = 0, nAa = 0, naa = 0

  // AA×AA → all AA offspring; always has altruist, group survives s1
  nAA += fAA * fAA * ra * s1 * n

  // 2×AA×Aa → 50% AA, 50% Aa offspring
  // No-AA case means all offspring are Aa.
  // Expected breeder contributions are exact (not conditional approximations).
  {
    const w = 2 * fAA * fAa
    const expectedAAFromAltruistGroups = n / 2
    const expectedAaFromNoAltruist     = n * pNoAA_AAAa
    const expectedAaFromAltruistGroups = (n / 2) - expectedAaFromNoAltruist

    nAA += w * ra * s1 * expectedAAFromAltruistGroups
    nAa += w * s1 * expectedAaFromAltruistGroups
    nAa += w * s0 * expectedAaFromNoAltruist
  }

  // 2×AA×aa → all Aa offspring; no AA in offspring, no altruist, survives s0
  nAa += 2 * fAA * faa * s0 * n

  // Aa×Aa → 25% AA, 50% Aa, 25% aa offspring
  // No-AA case means each child is Aa with prob 2/3 and aa with prob 1/3.
  // Expected breeder contributions are exact (not conditional approximations).
  {
    const w = fAa * fAa
    const expectedAaFromNoAltruist     = n * (2 / 3) * pNoAA_AaAa
    const expectedaaFromNoAltruist     = n * (1 / 3) * pNoAA_AaAa
    const expectedAAFromAltruistGroups = n / 4
    const expectedAaFromAltruistGroups = (n / 2) - expectedAaFromNoAltruist
    const expectedaaFromAltruistGroups = (n / 4) - expectedaaFromNoAltruist

    nAA += w * ra * s1 * expectedAAFromAltruistGroups
    nAa += w * s1 * expectedAaFromAltruistGroups
    naa += w * s1 * expectedaaFromAltruistGroups
    nAa += w * s0 * expectedAaFromNoAltruist
    naa += w * s0 * expectedaaFromNoAltruist
  }

  // 2×Aa×aa → 50% Aa, 50% aa; no altruist, survives s0
  {
    const w = 2 * fAa * faa
    nAa += w * s0 * (n / 2)
    naa += w * s0 * (n / 2)
  }

  // aa×aa → all aa; no altruist, survives s0
  naa += faa * faa * s0 * n

  const total = nAA + nAa + naa
  if (total <= 0) return { fAA: 0, fAa: 0, faa: 1, aFreq: 0 }
  const newFAA = nAA / total, newFAa = nAa / total, newFaa = naa / total
  return { fAA: newFAA, fAa: newFAa, faa: newFaa, aFreq: (2 * newFAA + newFAa) / 2 }
}

function rareAlleleGrowth(cfg, pRare = 0.01) {
  const p = Math.max(0.001, Math.min(0.25, pRare))
  const fAA = p * p
  const fAa = 2 * p * (1 - p)
  const faa = (1 - p) * (1 - p)
  const next = computeNextGenFreqs(fAA, fAa, faa, cfg)
  const growthFactor = p > 0 ? next.aFreq / p : 0
  return {
    p,
    nextP: next.aFreq,
    growthFactor,
    deltaP: next.aFreq - p,
  }
}

function findNumericMinFamilySize(cfg, maxFamilySize = 30, pRare = 0.01) {
  for (let n = 2; n <= maxFamilySize; n++) {
    const growth = rareAlleleGrowth({ ...cfg, offspringPerPair: n }, pRare)
    if (growth.growthFactor > 1) return n
  }
  return Infinity
}

/**
 * Find the stable non-zero equilibrium by iterating computeNextGenFreqs to
 * convergence. Returns full state {fAA, fAa, faa, aFreq} so callers can use
 * carrier frequencies directly (e.g. for drift stability estimates).
 */
function findEquilibrium(cfg) {
  const p0 = 0.25
  let fAA = p0 * p0, fAa = 2 * p0 * (1 - p0), faa = (1 - p0) * (1 - p0)
  for (let i = 0; i < 400; i++) {
    const next = computeNextGenFreqs(fAA, fAa, faa, cfg)
    if (Math.abs(next.fAA - fAA) + Math.abs(next.fAa - fAa) + Math.abs(next.faa - faa) < 1e-9) {
      return next
    }
    fAA = next.fAA; fAa = next.fAa; faa = next.faa
  }
  return { fAA, fAa, faa, aFreq: (2 * fAA + fAa) / 2 }
}

// ─────────────────────────────────────────────────────────────────────────────

export function useSimulation() {

  // ─── Config ────────────────────────────────────────────────────────────────

  const config = reactive({
    initialPopulation:          1000,
    initialAFrequency:          0.15,  // starting frequency of A allele
    populationCap:              3000,
    baseSurvivalChance:         0.3,   // sibling group survival with no altruist
    altruistSurvivalChance:     1.0,   // sibling group survival with altruist present
    altruistReproductionChance: 0.0,   // chance AA survives to breed (0 = always sterile)
    offspringPerPair:           6,     // also = sibling group size
  })

  // ─── State ─────────────────────────────────────────────────────────────────

  const generation      = ref(0)
  const agents          = ref([])
  const history         = ref([])
  const lastVisualFrame = ref(null)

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
      groupsWithAltruist:  meta.groupsWithAltruist ?? 0,
      groupsWithoutAltruist: meta.groupsWithoutAltruist ?? 0,
      altruistsConsumed: meta.altruistsConsumed ?? 0,
      survivorsBeforeCap: meta.survivorsBeforeCap ?? breeders.length,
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

    // 2. Survival phase — determine outcomes per group (two-pass so we can capture visual data)
    const groupOutcomes = siblingGroups.map(group => {
      const hadAA    = group.some(a => a.genotype === 'AA')
      const chance   = hadAA ? config.altruistSurvivalChance : config.baseSurvivalChance
      const survived = Math.random() < chance
      return { group, hadAA, survived }
    })

    const nextGenPool = []
    let groupsSaved = 0, groupsLost = 0
    let groupsWithAltruist = 0, groupsWithoutAltruist = 0
    let altruistsBorn = 0, altruistsConsumed = 0

    for (const { group, hadAA, survived } of groupOutcomes) {
      if (hadAA) { groupsWithAltruist++; altruistsBorn += group.filter(a => a.genotype === 'AA').length }
      else         groupsWithoutAltruist++

      if (survived) {
        groupsSaved++
        for (const a of group) {
          if (a.genotype === 'AA') {
            if (Math.random() < config.altruistReproductionChance) nextGenPool.push(a)
            else altruistsConsumed++
          } else {
            nextGenPool.push(a)
          }
        }
      } else {
        groupsLost++
      }
    }

    // Store group structure for the canvas animation
    lastVisualFrame.value = {
      groups: groupOutcomes.map(({ group, hadAA, survived }) => ({
        hadAA,
        survived,
        members: group.map(a => ({ id: a.id, genotype: a.genotype })),
      })),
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
      groupsWithAltruist,
      groupsWithoutAltruist,
      altruistsBorn,
      altruistsConsumed,
      survivorsBeforeCap: nextGenPool.length,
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
   * Threshold analysis for the current config, ra-corrected.
   *
   * When ra > 0, AA agents partially reproduce, reducing the genetic "cost" of
   * the altruism gene by a factor of (1 + ra). Both threshold conditions update:
   *
   * 1. NECESSARY: s₁·(1 + rₐ) > 2·s₀
   *    At ra=0 this is s₁ > 2s₀. At ra=1 (AA breeds freely) it becomes s₁ > s₀,
   *    meaning any survival advantage is sufficient.
   *
   * 2. FULL (ra-corrected): 3α·s₁·(1 + rₐ) > 2·s₀·(1 + 2α)
   *    α = 1 - (3/4)ⁿ.  α_min = 2s₀ / (3s₁(1+rₐ) − 4s₀)
   *
   * Drift risk is computed numerically using computeNextGenFreqs so it
   * automatically reflects the ra contribution.
   */
  const hamilton = computed(() => {
    const n  = config.offspringPerPair
    const s0 = config.baseSurvivalChance
    const s1 = config.altruistSurvivalChance
    const ra = config.altruistReproductionChance
    const alpha = 1 - Math.pow(0.75, n)

    // 1. Necessary condition (n-independent, ra-corrected)
    const necessaryPasses = s1 * (1 + ra) > 2 * s0

    // 2. Full condition including family size (ra-corrected)
    const lhs    = 3 * alpha * s1 * (1 + ra)
    const rhs    = 2 * s0 * (1 + 2 * alpha)
    const analyticPasses = lhs > rhs

    // Minimum family size from analytic approximation
    let nMinAnalytic = Infinity
    if (necessaryPasses) {
      const alphaDenom = 3 * s1 * (1 + ra) - 4 * s0
      if (alphaDenom > 0) {
        const alphaMin = 2 * s0 / alphaDenom
        if (alphaMin < 1) {
          nMinAnalytic = Math.floor(-Math.log(1 - alphaMin) / Math.log(4 / 3)) + 1
        }
      }
    }

    // Rare-allele growth criterion using the same deterministic recursion as the simulator.
    // This is the most direct numerical check of "can A increase when rare?"
    const rareGrowth = rareAlleleGrowth(config, 0.01)
    const numericPasses = rareGrowth.growthFactor > 1
    const nMinNumeric = findNumericMinFamilySize(config, 30, 0.01)
    const passes = numericPasses

    // Equilibrium — computed here so drift stability can use it
    const eqState = passes ? findEquilibrium(config) : { fAA: 0, fAa: 0, faa: 1, aFreq: 0 }
    const eqAFreq = eqState.aFreq < 0.001 ? 0 : eqState.aFreq

    // Drift stability 1: persistence at equilibrium (carrier count)
    // More Aa carriers at equilibrium → stronger restoring selection → harder to drift out.
    const expectedCarriers = Math.round(eqState.fAa * config.populationCap)
    const persistRisk = !passes              ? null
                      : expectedCarriers > 100 ? 'low'
                      : expectedCarriers > 30  ? 'moderate'
                      :                          'high'

    // Drift stability 2: establishment risk — can the gene survive drift at low frequency?
    // At low A freq, selection benefit scales as p² (only Aa×Aa pairs produce AA).
    // This makes the selective advantage tiny near zero, easily overwhelmed by drift.
    // We measure selection-to-drift ratio at the initial A frequency.
    //   ratio > 2:   selection dominates — gene reliably establishes
    //   ratio 0.5–2: borderline — gene may establish but runs will vary
    //   ratio < 0.5: drift dominates — gene will almost always die before establishing
    const p_init = Math.max(config.initialAFrequency, 0.01)
    const fAa_test = Math.min(2 * p_init, 1)
    const faa_test = Math.max(1 - fAa_test, 0)
    const nextAtInit = passes ? computeNextGenFreqs(0, fAa_test, faa_test, config) : null
    const deltaP_init = nextAtInit ? nextAtInit.aFreq - p_init : 0
    const driftSD_init = Math.sqrt(p_init * (1 - p_init) / (2 * config.populationCap))
    const establishRatio = passes && driftSD_init > 0 ? deltaP_init / driftSD_init : 0
    const establishRisk = !passes              ? null
                        : establishRatio > 2   ? 'low'
                        : establishRatio > 0.5 ? 'moderate'
                        :                        'high'

    // Overall: worst of the two metrics
    const riskOrder = { low: 0, moderate: 1, high: 2 }
    const driftRisk = !passes ? null
      : ['low', 'moderate', 'high'][Math.max(riskOrder[persistRisk], riskOrder[establishRisk])]

    return { lhs, rhs, passes, analyticPasses, numericPasses, necessaryPasses, alpha,
             nMinAnalytic, nMinNumeric, s0, s1, n, ra,
             rareInitialP: rareGrowth.p, rareNextP: rareGrowth.nextP,
             rareDeltaP: rareGrowth.deltaP, rareGrowthFactor: rareGrowth.growthFactor,
             eqAFreq, expectedCarriers, persistRisk, establishRatio, establishRisk, driftRisk }
  })

  /**
   * Predicted equilibrium A allele frequency — computed numerically.
   *
   * Uses findEquilibrium() which iterates computeNextGenFreqs() to its fixed
   * point. This automatically handles any value of altruistReproductionChance:
   *   - ra=0: only Aa/aa breed → equilibrium matches the closed-form formula
   *   - ra>0: AA breed too, creating AA×Aa/AA×aa pairs that shift the equilibrium
   *           upward (more A alleles circulating via AA breeders)
   *   - ra=1: AA breed freely → A allele can reach high equilibrium or even fixation
   */
  const equilibrium = computed(() => {
    const aFreq = hamilton.value.eqAFreq
    if (!hamilton.value.passes || aFreq < 0.001)
      return { aFreq: 0, valid: false, note: 'Below threshold — gene dies out' }
    return { aFreq, valid: true, note: '' }
  })

  return {
    config,
    generation,
    agents,
    history,
    lastVisualFrame,
    currentStats,
    isExtinct,
    aAlleleGone,
    hamilton,
    equilibrium,
    init,
    step,
  }
}
