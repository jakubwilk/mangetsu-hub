import {
  LEVELS,
  PROFESSION_COSTS,
  PROFESSION_RANKS,
  STAT_COSTS,
  STYLE_COSTS,
  STYLE_RANKS,
  TECHNIQUE_COSTS,
} from './constants'
import type { CharacterState, Purchases, Step, Technique, Upgrade } from './types'
import { upgradeCost } from './upgradeCost'

const applyUpgrades = <Id extends string, Rank extends string>(
  current: Partial<Record<Id, Rank>>,
  targets: Partial<Record<Id, Rank>>,
  ranks: readonly Rank[],
  costs: Record<Rank, number>,
) => {
  const next = { ...current }
  const upgrades: Upgrade<Id, Rank>[] = []

  for (const id of Object.keys(targets) as Id[]) {
    const from = current[id]
    const to = targets[id]
    if (to === undefined) continue

    const cost = upgradeCost(ranks, costs, from, to)
    // Already reached, e.g. after an earlier step was edited.
    if (cost === 0) continue

    next[id] = to
    upgrades.push({ id, from, to, cost })
  }

  return { next, upgrades }
}

// A technique is never upgraded rank by rank: raising it costs the full price of the new level.
const applyTechniques = (owned: Technique[], targets: Technique[]) => {
  const next = [...owned]
  const purchases: Purchases['techniques'] = []

  for (const target of targets) {
    const index = next.findIndex(({ id }) => id === target.id)
    const current = next[index]

    if (!current) {
      next.push(target)
      purchases.push({ technique: target, cost: TECHNIQUE_COSTS[target.level] })
      continue
    }
    // Already reached, e.g. after an earlier step was edited.
    if (LEVELS.indexOf(target.level) <= LEVELS.indexOf(current.level)) continue

    const technique = { ...current, level: target.level }
    next[index] = technique
    purchases.push({ technique, from: current.level, cost: TECHNIQUE_COSTS[target.level] })
  }

  return { next, purchases }
}

export const applyStep = (
  state: CharacterState,
  step: Step,
): { state: CharacterState; purchases: Purchases; cost: number } => {
  const stats = applyUpgrades(state.stats, step.stats, LEVELS, STAT_COSTS)
  const styles = applyUpgrades(state.styles, step.styles, STYLE_RANKS, STYLE_COSTS)
  const professions = applyUpgrades(
    state.professions,
    step.professions,
    PROFESSION_RANKS,
    PROFESSION_COSTS,
  )
  const techniques = applyTechniques(state.techniques, step.techniques)

  const purchases: Purchases = {
    stats: stats.upgrades,
    styles: styles.upgrades,
    professions: professions.upgrades,
    techniques: techniques.purchases,
  }

  return {
    state: {
      stats: { ...state.stats, ...stats.next },
      styles: styles.next,
      professions: professions.next,
      techniques: techniques.next,
    },
    purchases,
    cost: Object.values(purchases)
      .flat()
      .reduce((sum, { cost }) => sum + cost, 0),
  }
}
