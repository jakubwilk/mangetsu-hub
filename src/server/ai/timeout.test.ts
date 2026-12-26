import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { withTimeout } from './timeout'

beforeEach(() => {
  vi.useFakeTimers()
})

afterEach(() => {
  vi.useRealTimers()
})

describe('withTimeout', () => {
  it('passes the result through and leaves no timer behind', async () => {
    await expect(withTimeout(Promise.resolve('ok'), 1000, 'call')).resolves.toBe('ok')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('passes the original error through', async () => {
    const err = new Error('boom')

    await expect(withTimeout(Promise.reject(err), 1000, 'call')).rejects.toBe(err)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('rejects with the label when the promise takes too long', async () => {
    const result = expect(withTimeout(new Promise(() => {}), 1000, 'call')).rejects.toThrow(
      'call timed out after 1000 ms',
    )
    await vi.advanceTimersByTimeAsync(1000)
    await result
  })
})
