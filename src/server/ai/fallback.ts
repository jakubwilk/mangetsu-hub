import type OpenAI from 'openai'
import type {
  ChatCompletionChunk,
  ChatCompletionMessageParam,
} from 'openai/resources/chat/completions'
import type { ReasoningEffort } from 'openai/resources/shared'

import { MAX_COMPLETION_TOKENS } from './budget'
import { splitDelta } from './content'

export type ChatProvider = {
  client: OpenAI
  model: string
  name: string
  reasoningEffort?: ReasoningEffort
}

// The openai SDK wraps network failures in a generic APIConnectionError whose `message` is
// always "Connection error." — the real cause (DNS, TLS, timeout, ...) is nested in `cause`,
// sometimes several levels deep (undici's "fetch failed" wraps the actual socket error, which
// can itself be an AggregateError with multiple candidate failures) — walk the whole chain.
const describeError = (err: unknown): string => {
  const parts: string[] = []
  const seen = new Set<unknown>()
  let current: unknown = err
  while (current instanceof Error && !seen.has(current)) {
    seen.add(current)
    parts.push(current.message)
    if (current instanceof AggregateError) {
      parts.push(...current.errors.map((e) => (e instanceof Error ? e.message : String(e))))
    }
    current = current.cause
  }
  return parts.length ? parts.join(' -> ') : String(err)
}

const CHAT_COMPLETION_OPTIONS = {
  temperature: 0.3,
  max_tokens: MAX_COMPLETION_TOKENS,
  stream: true as const,
  stream_options: { include_usage: true },
}

const createStream = (
  provider: ChatProvider,
  messages: ChatCompletionMessageParam[],
  signal: AbortSignal | undefined,
) =>
  provider.client.chat.completions.create(
    {
      model: provider.model,
      messages,
      ...CHAT_COMPLETION_OPTIONS,
      ...(provider.reasoningEffort && { reasoning_effort: provider.reasoningEffort }),
    },
    { signal },
  )

// Falls back from `primary` to `secondary` only if `primary` fails before it has streamed
// any answer text (thinking doesn't count) — once the answer has reached the caller, switching
// providers mid-stream would produce a garbled response, so a later failure just propagates.
// An aborted `signal` is the caller giving up, not a provider failure — it never falls back.
// `onFallback` hears about the primary failure the answer survived (logged by default).
export async function* streamWithFallback(
  primary: ChatProvider | undefined,
  secondary: ChatProvider,
  messages: ChatCompletionMessageParam[],
  signal?: AbortSignal,
  onFallback: (err: Error) => void = (err) => console.error(`[chat] ${err.message}`),
): AsyncGenerator<ChatCompletionChunk> {
  if (primary) {
    let tokenSent = false
    try {
      const stream = await createStream(primary, messages, signal)
      for await (const chunk of stream) {
        if (splitDelta(chunk.choices[0]?.delta?.content).text) tokenSent = true
        yield chunk
      }
      return
    } catch (err) {
      if (tokenSent || signal?.aborted) throw err
      onFallback(
        new Error(
          `${primary.name} failed before streaming any tokens, falling back to ${secondary.name}: ${describeError(err)}`,
          { cause: err },
        ),
      )
    }
  }

  const stream = await createStream(secondary, messages, signal)
  for await (const chunk of stream) {
    yield chunk
  }
}
