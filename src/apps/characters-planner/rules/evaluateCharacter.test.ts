import { describe, expect, it } from 'vitest'

import { evaluateCharacter } from './evaluateCharacter'
import { buildCharacter, buildState, buildStep, buildTechnique } from './fixtures'

const exampleStep = buildStep({
  stats: { strength: 'C', control: 'D' },
  styles: { unarmed: 'warrior' },
  techniques: [buildTechnique({ level: 'C' })],
})

const blockingKeys = (character: ReturnType<typeof buildCharacter>) =>
  evaluateCharacter(character).steps.map(({ blocking }) => blocking.map(({ key }) => key))

describe('evaluateCharacter', () => {
  it('prices a step and lets Opanowanie unlock a technique bought with it', () => {
    const { steps } = evaluateCharacter(buildCharacter({ steps: [exampleStep] }))

    expect(steps[0]).toMatchObject({ cost: 85, missingPd: 85, blocking: [], warnings: [] })
  })

  it('carries surplus PD, the streak and the state of the chosen variant to the next step', () => {
    const next = buildStep({ stats: { control: 'C' } })

    const { steps } = evaluateCharacter(buildCharacter({ steps: [exampleStep, next] }))

    // 4 months with 4 trainings give 86 PD.
    expect(steps[0]).toMatchObject({ pdAfter: 1, streakAfter: 4 })
    // D → C costs 25, the 5th month pays 14 + 10 and 1 PD was left.
    expect(steps[1]).toMatchObject({ cost: 25, missingPd: 24, pdAfter: 0, streakAfter: 5 })
  })

  it('follows the variant picked for the step', () => {
    const step = { ...exampleStep, earningVariant: 'posts' as const }

    const { steps } = evaluateCharacter(buildCharacter({ steps: [step] }))

    expect(steps[0]).toMatchObject({ pdAfter: 6, streakAfter: 7 })
  })

  it('spends owned PD first', () => {
    const { steps } = evaluateCharacter(buildCharacter({ pd: 100, steps: [exampleStep] }))

    expect(steps[0]).toMatchObject({ missingPd: 0, pdAfter: 15, streakAfter: 0 })
  })

  it('reprices a later step after an earlier one changes, keeping its target', () => {
    const toB = buildStep({ stats: { endurance: 'B' } })
    const costOfLast = (earlier: 'D' | 'C') =>
      evaluateCharacter(
        buildCharacter({ steps: [buildStep({ stats: { endurance: earlier } }), toB] }),
      ).steps[1]

    expect(costOfLast('D')).toMatchObject({ cost: 65, state: { stats: { endurance: 'B' } } })
    expect(costOfLast('C')).toMatchObject({ cost: 40, state: { stats: { endurance: 'B' } } })
  })

  it('only warns about the starting state and what later steps inherit from it', () => {
    const character = buildCharacter({
      start: buildState({ stats: { strength: 'B' } }),
      steps: [buildStep({ stats: { speed: 'D' } })],
    })

    const { startWarnings, steps } = evaluateCharacter(character)

    expect(startWarnings.map(({ key }) => key)).toEqual(['stat-spread:strength'])
    expect(steps[0]!.blocking).toEqual([])
    expect(steps[0]!.warnings.map(({ key }) => key)).toEqual(['stat-spread:strength'])
  })

  it('blocks a step that worsens an inherited violation', () => {
    const character = buildCharacter({
      start: buildState({ stats: { strength: 'B' } }),
      steps: [buildStep({ stats: { strength: 'A' } })],
    })

    expect(blockingKeys(character)).toEqual([['stat-spread:strength']])
  })

  it('blocks another stat from breaking a rule the character is already an exception to', () => {
    const character = buildCharacter({
      start: buildState({ stats: { strength: 'B' } }),
      steps: [buildStep({ stats: { speed: 'B' } })],
    })

    expect(blockingKeys(character)).toEqual([['stat-spread:speed']])
  })

  it('blocks only the step that breaks a rule, not the ones after it', () => {
    const character = buildCharacter({
      steps: [buildStep({ stats: { strength: 'B' } }), buildStep({ stats: { speed: 'D' } })],
    })

    expect(blockingKeys(character)).toEqual([['stat-spread:strength'], []])
  })
})
