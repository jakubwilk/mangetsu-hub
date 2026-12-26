import { NextRequest, NextResponse } from 'next/server'
import { ModelConfigError } from 'server/ai/model'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { createRagChatRoutes } from './routes'
import type { RagChatConfig } from './types'

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  reserve: vi.fn(),
  release: vi.fn(),
  classifyMessage: vi.fn(),
  buildPromptContext: vi.fn(),
  createChatStream: vi.fn(),
  reportError: vi.fn(),
}))

vi.mock('server/auth', () => ({ auth: mocks.auth }))
vi.mock('server/rateLimit', () => ({
  DAILY_LIMIT: 20,
  getRequestDate: () => new Date('2026-10-01T00:00:00.000Z'),
  reserveRateLimit: mocks.reserve,
  releaseRateLimit: mocks.release,
}))
vi.mock('server/guardrails', () => ({
  classifyMessage: mocks.classifyMessage,
  POLISH_ONLY_MESSAGE: 'Tylko po polsku.',
}))
vi.mock('./context', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./context')>()),
  buildPromptContext: mocks.buildPromptContext,
}))
vi.mock('./stream', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./stream')>()),
  createChatStream: mocks.createChatStream,
}))
vi.mock('server/rag', () => ({}))
vi.mock('server/conversations', () => ({}))
vi.mock('server/ai', () => ({}))
vi.mock('server/errors', async (importOriginal) => ({
  ...(await importOriginal<typeof import('server/errors')>()),
  reportError: mocks.reportError,
}))

const config: RagChatConfig = {
  app: 'tutorials',
  roles: ['USER', 'EDITOR'],
  buildSystemPrompt: () => '',
  buildUserMessage: () => '',
}

const { chatPost } = createRagChatRoutes(config)

const HOST = 'mangetsu.thalverntable.app'

const post = (handler = chatPost) =>
  handler(
    new NextRequest(`https://${HOST}/api/tutorials/chat`, {
      method: 'POST',
      headers: { origin: `https://${HOST}`, host: HOST },
      body: JSON.stringify({ message: 'Jak zdobyć PD?', sessionId: 's1' }),
    }),
  )

beforeEach(() => {
  vi.resetAllMocks()
  mocks.auth.mockResolvedValue({ user: { id: 'u1', isRoot: false, apps: { tutorials: 'USER' } } })
  mocks.reserve.mockResolvedValue({ count: 1 })
  mocks.classifyMessage.mockResolvedValue('ok')
  mocks.buildPromptContext.mockResolvedValue({
    systemPrompt: '',
    userMessage: '',
    history: [],
    conversationId: undefined,
  })
  mocks.createChatStream.mockReturnValue(new ReadableStream())
})

describe('POST /api/tutorials/chat', () => {
  it('stops at the rate limit before any paid call (guardrail, search, embeddings)', async () => {
    mocks.reserve.mockResolvedValue(NextResponse.json({ error: 'limit' }, { status: 429 }))

    const res = await post()

    expect(res.status).toBe(429)
    expect(mocks.classifyMessage).not.toHaveBeenCalled()
    expect(mocks.buildPromptContext).not.toHaveBeenCalled()
  })

  it('releases the reservation when the guardrail flags the message', async () => {
    mocks.classifyMessage.mockResolvedValue('injection')

    const res = await post()

    expect(res.status).toBe(400)
    expect(mocks.release).toHaveBeenCalledWith('u1', 'tutorials', expect.any(Date))
    expect(mocks.createChatStream).not.toHaveBeenCalled()
  })

  it('answers a non-Polish message with the fixed reply, uncounted and without the model', async () => {
    mocks.reserve.mockResolvedValue({ count: 4 })
    mocks.classifyMessage.mockResolvedValue('language')

    const res = await post()

    expect(res.headers.get('Content-Type')).toBe('text/event-stream')
    expect(await res.text()).toBe(
      'data: {"type":"token","content":"Tylko po polsku."}\n\n' +
        'data: {"type":"done","requestsUsed":3}\n\n',
    )
    expect(mocks.release).toHaveBeenCalledWith('u1', 'tutorials', expect.any(Date))
    expect(mocks.createChatStream).not.toHaveBeenCalled()
  })

  it('releases the reservation and reports when building the context fails', async () => {
    const err = new Error('db down')
    mocks.buildPromptContext.mockRejectedValue(err)

    const res = await post()

    expect(res.status).toBe(503)
    expect((await res.json()).error).toMatch(/^Usługa chwilowo niedostępna \(kod: [0-9a-f]{8}\)\.$/)
    expect(mocks.release).toHaveBeenCalled()
    expect(mocks.reportError).toHaveBeenCalledWith(
      expect.objectContaining({
        owner: 'tutorials',
        feature: 'chat',
        step: 'context',
        userId: 'u1',
      }),
      err,
    )
  })

  it('answers 500 with the error code when the rate limit cannot be reserved', async () => {
    mocks.reserve.mockRejectedValue(new Error('db down'))

    const res = await post()

    expect(res.status).toBe(500)
    expect(mocks.reportError).toHaveBeenCalledWith(
      expect.objectContaining({ step: 'rate-limit' }),
      expect.any(Error),
    )
    expect(mocks.classifyMessage).not.toHaveBeenCalled()
  })

  it('reports a missing model configuration to the user', async () => {
    mocks.classifyMessage.mockRejectedValue(new ModelConfigError('LLM_FALLBACK_AI_MODEL'))

    const res = await post()

    expect(res.status).toBe(503)
    expect((await res.json()).error).toContain('LLM_FALLBACK_AI_MODEL')
    expect(mocks.release).toHaveBeenCalled()
  })

  it('streams the answer for the caller’s own history', async () => {
    const res = await post()

    expect(res.headers.get('Content-Type')).toBe('text/event-stream')
    expect(mocks.buildPromptContext).toHaveBeenCalledWith(
      config,
      'u1',
      'Jak zdobyć PD?',
      's1',
      expect.any(Function),
    )
    expect(mocks.createChatStream).toHaveBeenCalledWith(
      expect.objectContaining({
        app: 'tutorials',
        userId: 'u1',
        requestsUsed: 1,
        trace: expect.objectContaining({ id: expect.any(String) }),
      }),
    )
    expect(mocks.release).not.toHaveBeenCalled()
    expect(mocks.reportError).not.toHaveBeenCalled()
  })

  it('answers normally but reports a filter or vector search that failed on the way', async () => {
    const filterError = new Error('filter down')
    const searchError = new Error('vectors down')
    mocks.classifyMessage.mockImplementation(async (_message, onError) => {
      onError(filterError)
      return 'ok'
    })
    mocks.buildPromptContext.mockImplementation(async (...args) => {
      args[4](searchError)
      return { systemPrompt: '', userMessage: '', history: [], conversationId: undefined }
    })

    const res = await post()

    expect(res.status).toBe(200)
    expect(mocks.reportError).toHaveBeenCalledWith(
      expect.objectContaining({ step: 'guardrail' }),
      filterError,
    )
    expect(mocks.reportError).toHaveBeenCalledWith(
      expect.objectContaining({ step: 'search' }),
      searchError,
    )
  })

  it('reserves against the app’s own daily limit when it sets one', async () => {
    await post(createRagChatRoutes({ ...config, dailyLimit: 5 }).chatPost)

    expect(mocks.reserve).toHaveBeenCalledWith('u1', 'tutorials', expect.any(Date), 5)
  })

  it('rejects a user without a role in tutorials before reserving anything', async () => {
    mocks.auth.mockResolvedValue({ user: { id: 'u1', isRoot: false, apps: {} } })

    expect((await post()).status).toBe(403)
    expect(mocks.reserve).not.toHaveBeenCalled()
  })
})
