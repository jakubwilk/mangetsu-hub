import { evaluateCharacter } from './evaluateCharacter'
import type { Character, Conflict } from './types'

// Violations a change would add to the plan; older ones stay out, so a broken plan can be fixed step by step.
export const findNewBlocking = (before: Character, after: Character): Conflict[] => {
  const known = new Map(
    evaluateCharacter(before).steps.flatMap(({ blocking }, index) =>
      blocking.map(({ key, excess }) => [`${before.steps[index]!.id}/${key}`, excess] as const),
    ),
  )

  return evaluateCharacter(after).steps.flatMap(({ blocking }, index) =>
    blocking
      .filter(({ key, excess }) => excess > (known.get(`${after.steps[index]!.id}/${key}`) ?? 0))
      .map(({ message }) => ({ stepNumber: index + 1, message })),
  )
}
