import { ACTIVITY_REWARDS } from './constants'
import type { Earning, EarningRates, EarningVariant } from './types'

// `month` is the position in the streak, counted from 1.
const activityReward = (month: number): number =>
  ACTIVITY_REWARDS[Math.min(month, ACTIVITY_REWARDS.length) - 1]!

const planVariant = (
  missingPd: number,
  streak: number,
  rates: EarningRates,
  {
    trainings: withTrainings,
    challenges: withChallenges,
  }: { trainings?: boolean; challenges?: boolean },
): Earning => {
  let months = 0
  let postsPd = 0
  let trainings = 0
  let challenges = 0
  const total = () => postsPd + trainings * rates.training + challenges * rates.challenge

  while (total() < missingPd) {
    months += 1
    postsPd += activityReward(streak + months)
    if (withTrainings) trainings += 1
    if (withChallenges) challenges += 1
  }

  // The last month usually overshoots: drop what isn't needed, starting with the most laborious.
  while (challenges > 0 && total() - rates.challenge >= missingPd) challenges -= 1
  while (trainings > 0 && total() - rates.training >= missingPd) trainings -= 1

  return { months, trainings, challenges, postsPd, totalPd: total() }
}

// Fewest months that cover the missing PD, for each way of playing.
export const planEarnings = (
  missingPd: number,
  streak: number,
  rates: EarningRates,
): Record<EarningVariant, Earning> => ({
  posts: planVariant(missingPd, streak, rates, {}),
  trainings: planVariant(missingPd, streak, rates, { trainings: true }),
  challenges: planVariant(missingPd, streak, rates, { trainings: true, challenges: true }),
})
