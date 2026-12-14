import type { AppId, AppRole, FeatureId, FeatureOwner } from 'apps'
import { type NextRequest, NextResponse } from 'next/server'
import type { Session } from 'next-auth'

import { requireAppRole, requireRoot, verifyOrigin } from './authorize'
import { type ErrorContext, reportError, withErrorCode } from './errors'
import { requireInternal } from './internal'

// Roles exist only for an app; the hub's own features are for ROOT or for n8n.
type Access<O extends FeatureOwner> =
  'root' | 'internal' | (O extends AppId ? { roles: readonly AppRole<O>[] } : never)

export interface Trace {
  readonly id: string
  // Marks the step an exception came from; rethrows the same error, so `instanceof` checks still work.
  step: <T>(name: string, fn: () => T | Promise<T>) => Promise<T>
  // Reports without changing the response — for failures the feature survives (fallback, webhook).
  report: (step: string, err: unknown) => void
  // Reports and answers with the error code, for failures the feature turns into a 5xx itself.
  fail: (step: string, err: unknown, status?: number, message?: string) => NextResponse
}

export interface FeatureContext<Ctx = unknown, S = Session> {
  request: NextRequest
  ctx: Ctx
  session: S
  trace: Trace
}

type SessionOf<A> = A extends 'internal' ? undefined : Session

const READ_METHODS = new Set(['GET', 'HEAD'])
const UNEXPECTED_ERROR = 'Wystąpił nieoczekiwany błąd.'

const failedSteps = new WeakMap<object, string>()

const isObject = (value: unknown): value is object => typeof value === 'object' && value !== null

const authorize = async <O extends FeatureOwner>(
  request: NextRequest,
  owner: O,
  access: Access<O>,
): Promise<NextResponse | { session?: Session }> => {
  if (access === 'internal') return requireInternal(request) ?? {}

  if (!READ_METHODS.has(request.method)) {
    const originError = verifyOrigin(request)
    if (originError) return originError
  }

  if (access === 'root') return requireRoot()
  // `Access` gives roles only to app owners, which TS cannot narrow from a generic `O`.
  return requireAppRole(owner as AppId, access.roles as readonly AppRole<AppId>[])
}

// The one entry point of every Route Handler: trace id → origin → access → handler. An exception
// the handler does not turn into a response is reported with its place in the hub tree and
// answered with a 500 carrying the error code; 4xx answers are the handler's and never reported.
export const defineFeature = <O extends FeatureOwner, A extends Access<O>, Ctx = unknown>(
  options: { owner: O; feature: FeatureId<O>; access: A },
  handler: (context: FeatureContext<Ctx, SessionOf<A>>) => Response | Promise<Response>,
) => {
  const { owner, feature, access } = options

  return async (request: NextRequest, ...[ctx]: unknown extends Ctx ? [ctx?: Ctx] : [ctx: Ctx]) => {
    const traceId = crypto.randomUUID()
    let userId: string | undefined

    const context = (step?: string): ErrorContext => ({
      owner,
      feature,
      step,
      traceId,
      path: request.nextUrl.pathname,
      method: request.method,
      userId,
    })

    const fail = (
      step: string | undefined,
      err: unknown,
      status = 500,
      message = UNEXPECTED_ERROR,
    ) => {
      void reportError(context(step), err)
      return NextResponse.json({ error: withErrorCode(message, traceId), traceId }, { status })
    }

    const trace: Trace = {
      id: traceId,
      step: async (name, fn) => {
        try {
          return await fn()
        } catch (err) {
          if (isObject(err) && !failedSteps.has(err)) failedSteps.set(err, name)
          throw err
        }
      },
      report: (step, err) => void reportError(context(step), err),
      fail,
    }

    try {
      const authResult = await authorize(request, owner, access)
      if (authResult instanceof NextResponse) return authResult
      userId = authResult.session?.user.id

      return await handler({
        request,
        ctx: ctx as Ctx,
        session: authResult.session as SessionOf<A>,
        trace,
      })
    } catch (err) {
      return fail(isObject(err) ? failedSteps.get(err) : undefined, err)
    }
  }
}
