import { describe, expect, it } from 'vitest'

import { applyStep } from './applyStep'
import { buildState, buildStep, buildTechnique } from './fixtures'

describe('applyStep', () => {
  it('charges every rank on the way up', () => {
    const { state, cost, purchases } = applyStep(
      buildState(),
      buildStep({ stats: { endurance: 'B' } }),
    )

    expect(cost).toBe(80)
    expect(state.stats.endurance).toBe('B')
    expect(purchases.stats).toEqual([{ id: 'endurance', from: 'E', to: 'B', cost: 80 }])
  })

  it('charges a new profession from its first rank, an owned one from the next', () => {
    const step = buildStep({ professions: { tracker: 'adept', medic: 'adept' } })

    const { purchases, cost } = applyStep(buildState(), step)

    expect(purchases.professions).toEqual([
      { id: 'tracker', from: 'novice', to: 'adept', cost: 30 },
      { id: 'medic', from: undefined, to: 'adept', cost: 50 },
    ])
    expect(cost).toBe(80)
  })

  it('charges only the level of a technique', () => {
    const technique = buildTechnique({ level: 'C' })

    const { state, cost } = applyStep(buildState(), buildStep({ techniques: [technique] }))

    expect(cost).toBe(15)
    expect(state.techniques).toEqual([technique])
  })

  it('raises an owned technique for the full price of its new level, keeping its name', () => {
    const owned = buildTechnique({ level: 'C' })
    const step = buildStep({ techniques: [{ ...owned, name: 'Stara nazwa', level: 'B' }] })

    const { state, cost, purchases } = applyStep(buildState({ techniques: [owned] }), step)

    expect(cost).toBe(25)
    expect(state.techniques).toEqual([{ ...owned, level: 'B' }])
    expect(purchases.techniques).toEqual([
      { technique: { ...owned, level: 'B' }, from: 'C', cost: 25 },
    ])
  })

  it('neither charges nor lowers a technique already at its target', () => {
    const owned = buildTechnique({ level: 'A' })
    const step = buildStep({ techniques: [{ ...owned, level: 'B' }] })

    const { state, cost } = applyStep(buildState({ techniques: [owned] }), step)

    expect(cost).toBe(0)
    expect(state.techniques).toEqual([owned])
  })

  it('buys a raised technique anew once the step that bought it is gone', () => {
    const raised = buildTechnique({ level: 'B' })

    const { state, purchases } = applyStep(buildState(), buildStep({ techniques: [raised] }))

    expect(state.techniques).toEqual([raised])
    expect(purchases.techniques).toEqual([{ technique: raised, cost: 25 }])
  })

  it('neither charges nor lowers a target already reached', () => {
    const start = buildState({ stats: { strength: 'B' }, styles: { unarmed: 'master' } })
    const step = buildStep({ stats: { strength: 'C' }, styles: { unarmed: 'master' } })

    const { state, cost, purchases } = applyStep(start, step)

    expect(cost).toBe(0)
    expect(state).toEqual(start)
    expect(purchases.stats).toEqual([])
  })

  it('leaves the previous state untouched', () => {
    const start = buildState()
    applyStep(start, buildStep({ stats: { speed: 'D' }, techniques: [buildTechnique()] }))
    expect(start).toEqual(buildState())
  })
})
