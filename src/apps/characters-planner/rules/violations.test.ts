import { describe, expect, it } from 'vitest'

import { buildState, buildTechnique } from './fixtures'
import type { CharacterState, Level, Profession, ProfessionRank, StyleRank } from './types'
import { findViolations } from './violations'

const keys = (state: CharacterState) => findViolations(state).map(({ key }) => key)

// High, even stats, so that only the rule under test can break.
const strongStats = {
  strength: 'S',
  endurance: 'S',
  speed: 'S',
  dexterity: 'S',
  control: 'S',
} as const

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

  it.each<[StyleRank, Level, Level]>([
    ['novice', 'D', 'C'],
    ['warrior', 'B', 'A'],
    ['master', 'S', 'S+'],
  ])('limits style techniques of a %s to %s, not %s', (rank, allowed, tooHigh) => {
    const stateWith = (level: Level) =>
      buildState({
        stats: strongStats,
        styles: { unarmed: rank },
        techniques: [buildTechnique({ level, source: { type: 'style', id: 'unarmed' } })],
      })

    expect(keys(stateWith(allowed))).toEqual([])
    expect(keys(stateWith(tooHigh))).toEqual(['technique-source:technique'])
  })

  it.each<[Profession, ProfessionRank, Level, Level]>([
    ['medic', 'novice', 'D', 'C'],
    ['medic', 'specialist', 'S', 'S+'],
    ['exorcist', 'adept', 'B', 'A'],
    ['tracker', 'specialist', 'A', 'S'],
  ])('limits techniques of a %s %s to %s, not %s', (id, rank, allowed, tooHigh) => {
    const stateWith = (level: Level) =>
      buildState({
        stats: strongStats,
        professions: { [id]: rank },
        techniques: [buildTechnique({ level, source: { type: 'profession', id } })],
      })

    expect(keys(stateWith(allowed))).toEqual([])
    expect(keys(stateWith(tooHigh))).toEqual(['technique-source:technique'])
  })

  it('limits blacksmith techniques by Opanowanie only', () => {
    const technique = buildTechnique({
      level: 'S+',
      source: { type: 'profession', id: 'blacksmith' },
    })
    const state = buildState({
      stats: strongStats,
      professions: { blacksmith: 'novice' },
      techniques: [technique],
    })

    expect(keys(state)).toEqual([])
  })

  it('requires the style or profession a technique comes from', () => {
    const state = buildState({
      techniques: [
        buildTechnique({ id: 'a', source: { type: 'style', id: 'bladed' } }),
        buildTechnique({ id: 'b', source: { type: 'profession', id: 'blacksmith' } }),
      ],
    })

    expect(keys(state)).toEqual(['technique-source:a', 'technique-source:b'])
  })

  it('allows three styles and one grandmaster', () => {
    const styles = { unarmed: 'grandmaster', bladed: 'master', chain: 'novice' } as const

    expect(keys(buildState({ styles }))).toEqual([])
    expect(keys(buildState({ styles: { ...styles, blunt: 'novice' } }))).toEqual(['style-count'])
    expect(keys(buildState({ styles: { ...styles, bladed: 'grandmaster' } }))).toEqual([
      'style-grandmasters',
    ])
  })
})
