import { applyStep } from './applyStep'
import { HEART_CIRCLES } from './constants'
import { earnHearts } from './earnHearts'
import { planEarnings } from './planEarnings'
import type { Character, CharacterEvaluation, Hearts, StepEvaluation, Violation } from './types'
import { findViolations } from './violations'

const addHearts = (a: Hearts, b: Hearts) =>
  Object.fromEntries(HEART_CIRCLES.map((circle) => [circle, a[circle] + b[circle]])) as Hearts

// Each step is priced from the state, PD, streak and hearts left by the previous one.
export const evaluateCharacter = ({
  start,
  streak: startStreak,
  pd: startPd,
  hearts: startHearts,
  challengesDone,
  rates,
  steps,
}: Character): CharacterEvaluation => {
  const startWarnings = findViolations(start)

  let current = start
  let pd = startPd
  let streak = startStreak
  let hearts = startHearts
  let challenges = challengesDone
  let previousViolations = startWarnings

  const evaluations = steps.map((step): StepEvaluation => {
    const { state, purchases, cost } = applyStep(current, step)
    const missingPd = Math.max(0, cost - pd)
    const earnings = planEarnings(missingPd, streak, rates)
    const earning = earnings[step.earningVariant]
    const heartsEarned = earnHearts(earning, challenges, rates)

    const violations = findViolations(state)
    const previousExcess = new Map(previousViolations.map(({ key, excess }) => [key, excess]))
    // An exception the character already has must not lock the rest of the plan.
    const isInherited = ({ key, excess }: Violation) => excess <= (previousExcess.get(key) ?? 0)

    current = state
    pd = pd + earning.totalPd - cost
    streak += earning.months
    hearts = addHearts(hearts, heartsEarned)
    challenges += earning.challenges
    previousViolations = violations

    return {
      state,
      purchases,
      cost,
      missingPd,
      earnings,
      pdAfter: pd,
      streakAfter: streak,
      heartsEarned,
      heartsAfter: hearts,
      blocking: violations.filter((violation) => !isInherited(violation)),
      warnings: violations.filter(isInherited),
    }
  })

  return { startWarnings, steps: evaluations }
}
