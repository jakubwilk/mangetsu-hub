import {
  LEVELS,
  PROFESSION_COSTS,
  PROFESSION_RANKS,
  STAT_COSTS,
  STYLE_COSTS,
  STYLE_RANKS,
  TECHNIQUE_COSTS,
} from './constants'
import type { CharacterState, Purchases, Step, Upgrade } from './types'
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

  const purchases: Purchases = {
    stats: stats.upgrades,
    styles: styles.upgrades,
    professions: professions.upgrades,
    techniques: step.techniques.map((technique) => ({
      technique,
      cost: TECHNIQUE_COSTS[technique.level],
    })),
  }

  return {
    state: {
      stats: { ...state.stats, ...stats.next },
      styles: styles.next,
      professions: professions.next,
      techniques: [...state.techniques, ...step.techniques],
    },
    purchases,
    cost: Object.values(purchases)
      .flat()
      .reduce((sum, { cost }) => sum + cost, 0),
  }
}
