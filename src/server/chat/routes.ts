import { NextResponse } from 'next/server'
import { ModelConfigError } from 'server/ai/model'
import { readJsonBody } from 'server/authorize'
import { deleteSession, listSessionIds } from 'server/conversations'
import { defineFeature } from 'server/feature'
import { classifyMessage, type MessageVerdict, POLISH_ONLY_MESSAGE } from 'server/guardrails'
import {
  DAILY_LIMIT,
  getRequestDate,
  getRequestsUsed,
  releaseRateLimit,
  reserveRateLimit,
} from 'server/rateLimit'

import { buildPromptContext, parseChatRequest } from './context'
import { createChatStream, createFixedReplyStream } from './stream'
import type { RagChatConfig } from './types'

const SSE_HEADERS = {
  'Content-Type': 'text/event-stream',
  'Cache-Control': 'no-cache',
  Connection: 'keep-alive',
}

const UNAVAILABLE = 'Usługa chwilowo niedostępna.'

export const createRagChatRoutes = (config: RagChatConfig) => {
  const { app } = config
  const dailyLimit = config.dailyLimit ?? DAILY_LIMIT
  const access = { roles: config.roles }

  const chatPost = defineFeature({ owner: app, feature: 'chat', access }, async (feature) => {
    const { request, session, trace } = feature
    const userId = session.user.id

    const body = await readJsonBody(request)
    if (body instanceof NextResponse) return body

    const parsed = parseChatRequest(body)
    if (parsed instanceof NextResponse) return parsed
    const { message: searchQuery, sessionId } = parsed

    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
    const requestDate = getRequestDate()

    // Reserve before any paid call (guardrail LLM, embeddings) so over-limit requests cost nothing.
    const reservation = await trace.step('rate-limit', () =>
      reserveRateLimit(userId, app, requestDate, dailyLimit),
    )
    if (reservation instanceof NextResponse) return reservation

    // The guardrail runs alongside RAG context building so its latency hides behind search.
    let verdict: MessageVerdict
    let context: Awaited<ReturnType<typeof buildPromptContext>>
    try {
      ;[verdict, context] = await Promise.all([
        classifyMessage(searchQuery, (err) => trace.report('guardrail', err)),
        buildPromptContext(config, userId, searchQuery, sessionId, (err) =>
          trace.report('search', err),
        ),
      ])
    } catch (err) {
      await releaseRateLimit(userId, app, requestDate)
      const error = err instanceof ModelConfigError ? err.message : UNAVAILABLE
      return trace.fail('context', err, 503, error)
    }

    if (verdict === 'injection') {
      await releaseRateLimit(userId, app, requestDate)
      return NextResponse.json({ error: 'Nieprawidłowe zapytanie.' }, { status: 400 })
    }

    // Answered with a fixed reply instead of the model; not counted against the limit nor saved.
    if (verdict === 'language') {
      await releaseRateLimit(userId, app, requestDate)
      const stream = createFixedReplyStream(POLISH_ONLY_MESSAGE, reservation.count - 1)
      return new Response(stream, { headers: SSE_HEADERS })
    }

    const stream = createChatStream({
      app,
      searchQuery,
      ...context,
      sessionId,
      userId,
      ip,
      requestDate,
      requestsUsed: reservation.count,
      trace,
    })

    return new Response(stream, { headers: SSE_HEADERS })
  })

  const sessionsGet = defineFeature(
    { owner: app, feature: 'sessions', access },
    async ({ session, trace }) => {
      try {
        const sessionIds = await listSessionIds(session.user.id, app)
        return NextResponse.json({ sessionIds })
      } catch (err) {
        return trace.fail('list', err, 503, UNAVAILABLE)
      }
    },
  )

  const sessionsDelete = defineFeature(
    { owner: app, feature: 'sessions', access },
    async ({ request, session, trace }) => {
      const sessionId = request.nextUrl.searchParams.get('id')
      if (!sessionId) {
        return NextResponse.json({ error: "Parametr 'id' jest wymagany." }, { status: 400 })
      }

      try {
        await deleteSession(session.user.id, app, sessionId)
        return NextResponse.json({ success: true })
      } catch (err) {
        return trace.fail('delete', err, 503, UNAVAILABLE)
      }
    },
  )

  const rateLimitGet = defineFeature(
    { owner: app, feature: 'rate-limit', access },
    async ({ session, trace }) => {
      try {
        const requestsUsed = await getRequestsUsed(session.user.id, app, getRequestDate())
        return NextResponse.json({ requestsUsed, limit: dailyLimit })
      } catch (err) {
        return trace.fail('read', err, 503, UNAVAILABLE)
      }
    },
  )

  return { chatPost, sessionsGet, sessionsDelete, rateLimitGet }
}
