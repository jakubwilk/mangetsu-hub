import { applyStep } from './applyStep'
import { planEarnings } from './planEarnings'
import type { Character, CharacterEvaluation, StepEvaluation, Violation } from './types'
import { findViolations } from './violations'

// Each step is priced from the state, PD and streak left by the previous one.
export const evaluateCharacter = ({
  start,
  streak: startStreak,
  pd: startPd,
  rates,
  steps,
}: Character): CharacterEvaluation => {
  const startWarnings = findViolations(start)

  let current = start
  let pd = startPd
  let streak = startStreak
  let previousViolations = startWarnings

  const evaluations = steps.map((step): StepEvaluation => {
    const { state, purchases, cost } = applyStep(current, step)
    const missingPd = Math.max(0, cost - pd)
    const earnings = planEarnings(missingPd, streak, rates)
    const { months, totalPd } = earnings[step.earningVariant]

    const violations = findViolations(state)
    const previousExcess = new Map(previousViolations.map(({ key, excess }) => [key, excess]))
    // An exception the character already has must not lock the rest of the plan.
    const isInherited = ({ key, excess }: Violation) => excess <= (previousExcess.get(key) ?? 0)

    current = state
    pd = pd + totalPd - cost
    streak += months
    previousViolations = violations

    return {
      state,
      purchases,
      cost,
      missingPd,
      earnings,
      pdAfter: pd,
      streakAfter: streak,
      blocking: violations.filter((violation) => !isInherited(violation)),
      warnings: violations.filter(isInherited),
    }
  })

  return { startWarnings, steps: evaluations }
}
