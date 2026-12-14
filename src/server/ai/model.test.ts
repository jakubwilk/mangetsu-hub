import { afterEach, describe, expect, it, vi } from 'vitest'

import { readReasoningEffort } from './model'

const ENV = 'TEST_REASONING_EFFORT'

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('readReasoningEffort', () => {
  it('returns undefined when the variable is unset or empty', () => {
    expect(readReasoningEffort(ENV)).toBeUndefined()
    vi.stubEnv(ENV, '')
    expect(readReasoningEffort(ENV)).toBeUndefined()
  })

  it('returns a supported value', () => {
    vi.stubEnv(ENV, 'low')
    expect(readReasoningEffort(ENV)).toBe('low')
  })

  it('rejects a value outside the supported list', () => {
    vi.stubEnv(ENV, 'lowest')
    expect(() => readReasoningEffort(ENV)).toThrow(ENV)
  })
})
