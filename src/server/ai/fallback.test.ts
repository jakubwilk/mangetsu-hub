import type { ChatCompletionChunk } from 'openai/resources/chat/completions'
import { describe, expect, it, vi } from 'vitest'

import { MAX_COMPLETION_TOKENS } from './budget'
import { type ChatProvider, streamWithFallback } from './fallback'

const chunk = (content: string): ChatCompletionChunk =>
  ({ choices: [{ delta: { content }, index: 0, finish_reason: null }] }) as ChatCompletionChunk

const asyncIterable = (chunks: ChatCompletionChunk[]) => ({
  [Symbol.asyncIterator]: async function* () {
    for (const c of chunks) yield c
  },
})

const provider = (
  name: string,
  create: ReturnType<typeof vi.fn>,
  extra: Partial<ChatProvider> = {},
): ChatProvider =>
  ({
    client: { chat: { completions: { create } } },
    model: 'test-model',
    name,
    ...extra,
  }) as unknown as ChatProvider

const drain = async (gen: AsyncGenerator<ChatCompletionChunk>) => {
  const out: ChatCompletionChunk[] = []
  for await (const c of gen) out.push(c)
  return out
}

describe('streamWithFallback', () => {
  it('streams from primary when it succeeds', async () => {
    const primaryCreate = vi.fn().mockResolvedValue(asyncIterable([chunk('hi')]))
    const secondaryCreate = vi.fn()

    const result = await drain(
      streamWithFallback(
        provider('LLM_AI', primaryCreate),
        provider('OVH_AI', secondaryCreate),
        [],
      ),
    )

    expect(result).toHaveLength(1)
    expect(secondaryCreate).not.toHaveBeenCalled()
  })

  it('falls back to secondary when primary fails before any token', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const primaryCreate = vi.fn().mockRejectedValue(new Error('boom'))
    const secondaryCreate = vi.fn().mockResolvedValue(asyncIterable([chunk('fallback')]))

    const result = await drain(
      streamWithFallback(
        provider('LLM_AI', primaryCreate),
        provider('OVH_AI', secondaryCreate),
        [],
      ),
    )

    expect(result).toHaveLength(1)
    expect(secondaryCreate).toHaveBeenCalledOnce()
    expect(errorSpy).toHaveBeenCalledOnce()
    errorSpy.mockRestore()
  })

  it('logs the full nested cause chain, not just the generic wrapper message', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const dnsError = new Error('getaddrinfo ENOTFOUND host')
    const fetchFailed = new Error('fetch failed', { cause: dnsError })
    const connectionError = new Error('Connection error.', { cause: fetchFailed })
    const primaryCreate = vi.fn().mockRejectedValue(connectionError)
    const secondaryCreate = vi.fn().mockResolvedValue(asyncIterable([chunk('fallback')]))

    await drain(
      streamWithFallback(
        provider('LLM_AI', primaryCreate),
        provider('OVH_AI', secondaryCreate),
        [],
      ),
    )

    const logged = errorSpy.mock.calls[0]?.[0] as string
    expect(logged).toContain('Connection error.')
    expect(logged).toContain('fetch failed')
    expect(logged).toContain('getaddrinfo ENOTFOUND host')
    errorSpy.mockRestore()
  })

  it('hands the primary failure to onFallback instead of logging it', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const onFallback = vi.fn()
    const boom = new Error('boom')
    const primaryCreate = vi.fn().mockRejectedValue(boom)
    const secondaryCreate = vi.fn().mockResolvedValue(asyncIterable([chunk('fallback')]))

    await drain(
      streamWithFallback(
        provider('LLM_AI', primaryCreate),
        provider('OVH_AI', secondaryCreate),
        [],
        undefined,
        onFallback,
      ),
    )

    const reported = onFallback.mock.calls[0]?.[0] as Error
    expect(reported.message).toContain('LLM_AI failed before streaming any tokens')
    expect(reported.message).toContain('boom')
    expect(reported.cause).toBe(boom)
    expect(errorSpy).not.toHaveBeenCalled()
    errorSpy.mockRestore()
  })

  it('propagates a mid-stream error without falling back', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const primaryCreate = vi.fn().mockResolvedValue({
      [Symbol.asyncIterator]: async function* () {
        yield chunk('partial')
        throw new Error('dropped')
      },
    })
    const secondaryCreate = vi.fn()

    await expect(
      drain(
        streamWithFallback(
          provider('LLM_AI', primaryCreate),
          provider('OVH_AI', secondaryCreate),
          [],
        ),
      ),
    ).rejects.toThrow('dropped')

    expect(secondaryCreate).not.toHaveBeenCalled()
    expect(errorSpy).not.toHaveBeenCalled()
    errorSpy.mockRestore()
  })

  it('still falls back when primary fails after streaming only thinking', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const thinkingChunk = {
      choices: [
        {
          delta: { content: [{ type: 'thinking', thinking: [{ type: 'text', text: 'hmm' }] }] },
          index: 0,
          finish_reason: null,
        },
      ],
    } as unknown as ChatCompletionChunk
    const primaryCreate = vi.fn().mockResolvedValue({
      [Symbol.asyncIterator]: async function* () {
        yield thinkingChunk
        throw new Error('dropped')
      },
    })
    const secondaryCreate = vi.fn().mockResolvedValue(asyncIterable([chunk('fallback')]))

    const result = await drain(
      streamWithFallback(
        provider('LLM_AI', primaryCreate),
        provider('OVH_AI', secondaryCreate),
        [],
      ),
    )

    expect(result.at(-1)?.choices[0]?.delta.content).toBe('fallback')
    expect(secondaryCreate).toHaveBeenCalledOnce()
    errorSpy.mockRestore()
  })

  it('does not fall back when the caller aborted the request', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const abort = new AbortController()
    abort.abort()
    const primaryCreate = vi.fn().mockRejectedValue(new Error('Request was aborted.'))
    const secondaryCreate = vi.fn()

    await expect(
      drain(
        streamWithFallback(
          provider('LLM_AI', primaryCreate),
          provider('OVH_AI', secondaryCreate),
          [],
          abort.signal,
        ),
      ),
    ).rejects.toThrow('Request was aborted.')

    expect(primaryCreate).toHaveBeenCalledWith(expect.anything(), { signal: abort.signal })
    expect(secondaryCreate).not.toHaveBeenCalled()
    expect(errorSpy).not.toHaveBeenCalled()
    errorSpy.mockRestore()
  })

  it('calls secondary directly when primary is undefined', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const secondaryCreate = vi.fn().mockResolvedValue(asyncIterable([chunk('only')]))

    const result = await drain(
      streamWithFallback(undefined, provider('OVH_AI', secondaryCreate), []),
    )

    expect(result).toHaveLength(1)
    expect(secondaryCreate).toHaveBeenCalledOnce()
    expect(errorSpy).not.toHaveBeenCalled()
    errorSpy.mockRestore()
  })

  it('asks for thinking and answer budgets together', async () => {
    const primaryCreate = vi.fn().mockResolvedValue(asyncIterable([chunk('hi')]))

    await drain(
      streamWithFallback(provider('LLM_AI', primaryCreate), provider('OVH_AI', vi.fn()), []),
    )

    expect(primaryCreate.mock.calls[0][0]).toMatchObject({ max_tokens: MAX_COMPLETION_TOKENS })
  })

  it('sends reasoning_effort only to the provider configured with it', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const primaryCreate = vi.fn().mockRejectedValue(new Error('boom'))
    const secondaryCreate = vi.fn().mockResolvedValue(asyncIterable([chunk('fallback')]))

    await drain(
      streamWithFallback(
        provider('LLM_AI', primaryCreate, { reasoningEffort: 'low' }),
        provider('OVH_AI', secondaryCreate),
        [],
      ),
    )

    expect(primaryCreate.mock.calls[0][0]).toMatchObject({ reasoning_effort: 'low' })
    expect(secondaryCreate.mock.calls[0][0]).not.toHaveProperty('reasoning_effort')
    errorSpy.mockRestore()
  })
})
