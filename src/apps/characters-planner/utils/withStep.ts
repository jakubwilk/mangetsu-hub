import type { Character, Step } from '../rules'

// Replaces the step with the same id, or adds a new one at the end of the plan.
export const withStep = (character: Character, step: Step): Character => ({
  ...character,
  steps: character.steps.some((s) => s.id === step.id)
    ? character.steps.map((s) => (s.id === step.id ? step : s))
    : [...character.steps, step],
})
