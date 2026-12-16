import { describe, expect, it } from 'vitest'

import { buildState } from '../rules/fixtures'
import { describeMissingStart } from './describeMissingStart'

describe('describeMissingStart', () => {
  it('accepts a start with a style and a profession', () => {
    expect(describeMissingStart(buildState())).toBeNull()
  })

  it('names what is missing', () => {
    expect(describeMissingStart(buildState({ styles: {} }))).toBe('Wybierz styl walki.')
    expect(describeMissingStart(buildState({ professions: {} }))).toBe('Wybierz profesję.')
    expect(describeMissingStart(buildState({ styles: {}, professions: {} }))).toBe(
      'Wybierz styl walki i profesję.',
    )
  })
})
