import { NextRequest, NextResponse } from 'next/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { defineFeature, type FeatureContext } from './feature'

const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  reportError: vi.fn(),
  isAppEnabled: vi.fn(),
}))

vi.mock('./auth', () => ({ auth: mocks.auth }))
vi.mock('./errors', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./errors')>()),
  reportError: mocks.reportError,
}))
vi.mock('apps', async (importOriginal) => ({
  ...(await importOriginal<typeof import('apps')>()),
  isAppEnabled: mocks.isAppEnabled,
}))

const HOST = 'mangetsu.thalverntable.app'
const URL = `https://${HOST}/api/tutorials/documents/waluty`

const request = (
  method = 'GET',
  headers: Record<string, string> = { origin: `https://${HOST}`, host: HOST },
) => new NextRequest(URL, { method, headers })

const editor = { user: { id: 'u1', isRoot: false, apps: { tutorials: 'EDITOR' } } }
const ok = () => NextResponse.json({ ok: true })

type Handler = (context: FeatureContext) => Response | Promise<Response>
const handlerOf = (fn: Handler = ok) => vi.fn<Handler>(fn)

const editorFeature = (handler: Handler = handlerOf()) =>
  defineFeature(
    { owner: 'tutorials', feature: 'documents', access: { roles: ['EDITOR'] } },
    handler,
  )

beforeEach(() => {
  vi.resetAllMocks()
  mocks.auth.mockResolvedValue(editor)
  mocks.isAppEnabled.mockReturnValue(true)
  mocks.reportError.mockResolvedValue(undefined)
})

describe('defineFeature — app roles', () => {
  it('runs the handler with the session for an allowed role', async () => {
    const handler = handlerOf()
    const res = await editorFeature(handler)(request())

    expect(res.status).toBe(200)
    expect(handler.mock.calls[0]![0].session).toBe(editor)
    expect(handler.mock.calls[0]![0].trace.id).toMatch(/^[0-9a-f-]{36}$/)
  })

  it.each([
    ['no session', null, 401],
    [
      'a role outside the allowed ones',
      { user: { ...editor.user, apps: { tutorials: 'USER' } } },
      403,
    ],
  ])('answers %s with %i without calling the handler', async (_, session, status) => {
    mocks.auth.mockResolvedValue(session)
    const handler = handlerOf()

    expect((await editorFeature(handler)(request())).status).toBe(status)
    expect(handler).not.toHaveBeenCalled()
  })

  it('answers 404 for a disabled app', async () => {
    mocks.isAppEnabled.mockReturnValue(false)

    expect((await editorFeature()(request())).status).toBe(404)
  })
})

describe('defineFeature — origin', () => {
  it('rejects a mutation from another origin', async () => {
    const handler = handlerOf()
    const res = await editorFeature(handler)(
      request('DELETE', { origin: 'https://evil.example', host: HOST }),
    )

    expect(res.status).toBe(403)
    expect(handler).not.toHaveBeenCalled()
  })

  it('does not check the origin of a read', async () => {
    expect((await editorFeature()(request('GET', { host: HOST }))).status).toBe(200)
  })

  it('does not check the origin of an internal call', async () => {
    vi.stubEnv('INTERNAL_API_SECRET', 's3cret')
    const feature = defineFeature({ owner: 'hub', feature: 'rag-internal', access: 'internal' }, ok)

    const res = await feature(request('PUT', { authorization: 'Bearer s3cret' }))

    expect(res.status).toBe(200)
    expect(mocks.auth).not.toHaveBeenCalled()
  })
})

describe('defineFeature — root and internal', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('lets only ROOT into a root feature', async () => {
    const feature = defineFeature({ owner: 'hub', feature: 'admin', access: 'root' }, ok)

    expect((await feature(request())).status).toBe(403)
    mocks.auth.mockResolvedValue({ user: { id: 'r1', isRoot: true, apps: {} } })
    expect((await feature(request())).status).toBe(200)
  })

  it('answers 401 for an internal call without the secret and 503 when it is not configured', async () => {
    const feature = defineFeature({ owner: 'hub', feature: 'rag-internal', access: 'internal' }, ok)

    vi.stubEnv('INTERNAL_API_SECRET', 's3cret')
    expect((await feature(request())).status).toBe(401)
    vi.stubEnv('INTERNAL_API_SECRET', '')
    expect((await feature(request())).status).toBe(503)
  })
})

describe('defineFeature — errors', () => {
  it('does not report a 4xx answer of the handler', async () => {
    const feature = editorFeature(
      handlerOf(() => NextResponse.json({ error: 'x' }, { status: 409 })),
    )

    expect((await feature(request())).status).toBe(409)
    expect(mocks.reportError).not.toHaveBeenCalled()
  })

  it('reports an unexpected exception with its step and answers 500 with the code', async () => {
    const err = new Error('db down')
    const feature = editorFeature(
      handlerOf(async ({ trace }) => {
        await trace.step('load', () => 'fine')
        await trace.step('delete', () => Promise.reject(err))
        return ok()
      }),
    )

    const res = await feature(request('DELETE'))
    const body = await res.json()

    expect(res.status).toBe(500)
    expect(body.error).toBe(`Wystąpił nieoczekiwany błąd (kod: ${body.traceId.slice(0, 8)}).`)
    expect(mocks.reportError).toHaveBeenCalledWith(
      {
        owner: 'tutorials',
        feature: 'documents',
        step: 'delete',
        traceId: body.traceId,
        path: '/api/tutorials/documents/waluty',
        method: 'DELETE',
        userId: 'u1',
      },
      err,
    )
  })

  it('keeps the innermost step of nested steps', async () => {
    const feature = editorFeature(
      handlerOf(async ({ trace }) =>
        trace.step('outer', () =>
          trace.step('inner', () => {
            throw new Error('boom')
          }),
        ),
      ),
    )

    await feature(request())

    expect(mocks.reportError.mock.calls[0]![0].step).toBe('inner')
  })

  it('reports a failure of the access check itself without a step', async () => {
    mocks.auth.mockRejectedValue(new Error('db down'))

    expect((await editorFeature()(request())).status).toBe(500)
    expect(mocks.reportError.mock.calls[0]![0]).toMatchObject({
      step: undefined,
      userId: undefined,
    })
  })

  it('answers trace.fail with the given status and message', async () => {
    const err = new Error('timeout')
    const feature = editorFeature(
      handlerOf(async ({ trace }) =>
        trace.fail('sessions', err, 503, 'Usługa chwilowo niedostępna.'),
      ),
    )

    const res = await feature(request())
    const body = await res.json()

    expect(res.status).toBe(503)
    expect(body.error).toBe(`Usługa chwilowo niedostępna (kod: ${body.traceId.slice(0, 8)}).`)
    expect(mocks.reportError).toHaveBeenCalledWith(
      expect.objectContaining({ step: 'sessions' }),
      err,
    )
  })

  it('reports through trace.report without changing the answer', async () => {
    const feature = editorFeature(
      handlerOf(async ({ trace }) => {
        trace.report('notify', new Error('n8n down'))
        return ok()
      }),
    )

    expect((await feature(request())).status).toBe(200)
    expect(mocks.reportError).toHaveBeenCalledWith(
      expect.objectContaining({ step: 'notify' }),
      expect.any(Error),
    )
  })
})
