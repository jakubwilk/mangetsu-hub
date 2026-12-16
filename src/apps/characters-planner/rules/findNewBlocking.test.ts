import { describe, expect, it } from 'vitest'

import { findNewBlocking } from './findNewBlocking'
import { buildCharacter, buildState, buildStep } from './fixtures'

const raiseEndurance = buildStep({ id: 'endurance', stats: { endurance: 'C' } })
const raiseStrength = buildStep({ id: 'strength', stats: { strength: 'B' } })

describe('findNewBlocking', () => {
  it('names the step that the change breaks', () => {
    const before = buildCharacter()

    expect(findNewBlocking(before, { ...before, steps: [raiseEndurance, raiseStrength] })).toEqual([
      { stepNumber: 2, message: expect.stringContaining('najwyżej o 2 poziomy') },
    ])
  })

  it('finds a later step broken by editing the starting state', () => {
    const evenStats = { endurance: 'D', speed: 'D', dexterity: 'D', control: 'D' } as const
    const before = buildCharacter({
      start: buildState({ stats: evenStats }),
      steps: [raiseEndurance, raiseStrength],
    })
    expect(findNewBlocking(buildCharacter(), before)).toEqual([])

    const after = { ...before, start: buildState({ stats: { ...evenStats, speed: 'E' } }) }

    expect(findNewBlocking(before, after)).toEqual([{ stepNumber: 2, message: expect.any(String) }])
  })

  it('ignores violations the plan already had, also after their step moved', () => {
    const before = buildCharacter({ steps: [raiseEndurance, raiseStrength] })

    expect(findNewBlocking(before, { ...before, pd: 10 })).toEqual([])
    expect(findNewBlocking(before, { ...before, steps: [raiseStrength] })).toEqual([])
  })

  it('reports an old violation that gets worse', () => {
    const before = buildCharacter({ steps: [raiseStrength] })
    const after = { ...before, steps: [{ ...raiseStrength, stats: { strength: 'A' as const } }] }

    expect(findNewBlocking(before, after)).toHaveLength(1)
  })
})
