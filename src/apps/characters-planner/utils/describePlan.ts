import { type Character, evaluateCharacter } from '../rules'
import { describeMonths } from './describeEarning'
import { plural } from './plural'

// E.g. "2 kroki, 110 PD, 5 miesięcy".
export const describePlan = (character: Character): string => {
  const { steps } = evaluateCharacter(character)
  const lastStep = steps.at(-1)
  if (!lastStep) return 'bez kroków'

  return [
    plural(steps.length, ['krok', 'kroki', 'kroków']),
    `${steps.reduce((sum, { cost }) => sum + cost, 0)} PD`,
    describeMonths(lastStep.streakAfter - character.streak),
  ].join(', ')
}
