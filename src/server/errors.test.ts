import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { errorCode, reportError, withErrorCode } from './errors'

const mocks = vi.hoisted(() => ({ emitEvent: vi.fn() }))

vi.mock('./events', () => ({ emitEvent: mocks.emitEvent }))

const context = {
  owner: 'tutorials',
  feature: 'documents',
  step: 'delete',
  traceId: '0123abcd-4567-89ef-0123-456789abcdef',
  path: '/api/tutorials/documents/waluty',
  method: 'DELETE',
  userId: 'u1',
} as const

let consoleError: ReturnType<typeof vi.spyOn>

beforeEach(() => {
  mocks.emitEvent.mockReset().mockResolvedValue(undefined)
  consoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => consoleError.mockRestore())

describe('errorCode', () => {
  it('is the first 8 characters of the trace id', () => {
    expect(errorCode(context.traceId)).toBe('0123abcd')
  })

  it('is appended to a user-facing message before its final period', () => {
    expect(withErrorCode('Usługa chwilowo niedostępna.', context.traceId)).toBe(
      'Usługa chwilowo niedostępna (kod: 0123abcd).',
    )
    expect(withErrorCode('Błąd modelu: timeout', context.traceId)).toBe(
      'Błąd modelu: timeout (kod: 0123abcd).',
    )
  })
})

describe('reportError', () => {
  it('logs one line addressed by the hub tree', async () => {
    await reportError(context, new Error('db down'))

    expect(consoleError).toHaveBeenCalledWith(
      `[tutorials › documents › delete] ${context.traceId} db down`,
    )
  })

  it('sends a system.error event with the trace id and no request data', async () => {
    await reportError({ ...context, step: undefined, userId: undefined }, new Error('db down'))

    const [event, options] = mocks.emitEvent.mock.calls[0]!
    expect(options).toEqual({ traceId: context.traceId })
    expect(event).toEqual({
      type: 'system.error',
      data: {
        owner: 'tutorials',
        feature: 'documents',
        featureLabel: 'Zarządzanie dokumentami',
        step: null,
        node: 'tutorials › documents',
        message: 'db down',
        stack: expect.stringContaining('db down'),
        path: context.path,
        method: 'DELETE',
        userId: null,
      },
    })
  })

  it('cuts a long stack', async () => {
    const err = new Error('boom')
    err.stack = 'x'.repeat(10_000)

    await reportError(context, err)

    expect(mocks.emitEvent.mock.calls[0]![0].data.stack).toHaveLength(3000)
  })

  it('reports a non-Error value without a stack', async () => {
    await reportError(context, 'plain failure')

    const { data } = mocks.emitEvent.mock.calls[0]![0]
    expect(data.message).toBe('plain failure')
    expect(data.stack).toBeNull()
  })

  it('only logs when the report cannot be sent', async () => {
    mocks.emitEvent.mockRejectedValue(new Error('n8n zwrócił status 400.'))

    await expect(reportError(context, new Error('db down'))).resolves.toBeUndefined()
    expect(consoleError).toHaveBeenLastCalledWith(
      `[tutorials › documents › delete] ${context.traceId} report not sent: n8n zwrócił status 400.`,
    )
  })
})
