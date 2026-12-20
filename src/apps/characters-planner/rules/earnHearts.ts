import {
  CHALLENGE_HEARTS,
  CHALLENGES_PER_HEART_TIER,
  EMPTY_HEARTS,
  TRAINING_HEART,
  TRAINING_HEART_MIN_PD,
} from './constants'
import type { Earning, EarningRates, Hearts } from './types'

// `number` counts the character's challenges from 1; past the last tier the reward stays the same.
const challengeHeart = (number: number) =>
  CHALLENGE_HEARTS[
    Math.min(Math.floor((number - 1) / CHALLENGES_PER_HEART_TIER), CHALLENGE_HEARTS.length - 1)
  ]!

// Hearts from the trainings and challenges planned for a step; missions and events are left out, as for PD.
export const earnHearts = (
  { trainings, challenges }: Earning,
  challengesBefore: number,
  rates: EarningRates,
): Hearts => {
  const hearts = { ...EMPTY_HEARTS }
  if (rates.training >= TRAINING_HEART_MIN_PD) hearts[TRAINING_HEART] += trainings
  for (let number = challengesBefore + 1; number <= challengesBefore + challenges; number += 1) {
    hearts[challengeHeart(number)] += 1
  }
  return hearts
}
