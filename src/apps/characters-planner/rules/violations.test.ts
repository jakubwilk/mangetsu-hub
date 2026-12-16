import { describe, expect, it } from 'vitest'

import { buildState, buildTechnique } from './fixtures'
import type { CharacterState, Level } from './types'
import { findViolations } from './violations'

const keys = (state: CharacterState) => findViolations(state).map(({ key }) => key)

describe('findViolations', () => {
  it('accepts a fresh character', () => {
    expect(findViolations(buildState())).toEqual([])
  })

  it('allows stats at most two levels apart', () => {
    expect(keys(buildState({ stats: { strength: 'C' } }))).toEqual([])
    expect(findViolations(buildState({ stats: { strength: 'B' } }))).toEqual([
      {
        key: 'stat-spread:strength',
        excess: 1,
        message: 'Siła (B) może przewyższać najniższą statystykę (E) najwyżej o 2 poziomy.',
      },
    ])
  })

  it.each<[Level, Level, Level]>([
    ['E', 'D', 'C'],
    ['D', 'C', 'B'],
    ['C', 'B', 'A'],
    ['B', 'A', 'S'],
    ['A', 'S', 'S+'],
  ])('with Opanowanie %s allows techniques up to %s, not %s', (control, allowed, tooHigh) => {
    const stateWith = (level: Level) =>
      buildState({
        stats: {
          strength: control,
          endurance: control,
          speed: control,
          dexterity: control,
          control,
        },
        techniques: [buildTechnique({ level })],
      })

    expect(keys(stateWith(allowed))).toEqual([])
    expect(keys(stateWith(tooHigh))).toEqual(['technique-control:technique'])
  })

  it('allows three styles and one grandmaster', () => {
    const styles = { unarmed: 'grandmaster', bladed: 'master', chain: 'novice' } as const

    expect(keys(buildState({ styles }))).toEqual([])
    expect(keys(buildState({ styles: { ...styles, blunt: 'novice' } }))).toEqual(['style-count'])
    expect(keys(buildState({ styles: { ...styles, bladed: 'grandmaster' } }))).toEqual([
      'style-grandmasters',
    ])
  })

  it('allows one profession', () => {
    const professions = { tracker: 'grandmaster' } as const

    expect(keys(buildState({ professions }))).toEqual([])
    expect(keys(buildState({ professions: { ...professions, medic: 'novice' } }))).toEqual([
      'profession-count',
    ])
  })
})
