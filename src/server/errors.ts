import { type FeatureOwner, getFeatureLabel } from 'apps'

import { emitEvent } from './events'

const MAX_STACK_CHARS = 3000

export interface ErrorContext {
  owner: FeatureOwner
  feature: string
  step?: string
  traceId: string
  path: string
  method: string
  userId?: string
}

// The code shown to the user — enough to find the log line and the n8n report.
export const errorCode = (traceId: string) => traceId.slice(0, 8)

export const withErrorCode = (message: string, traceId: string) =>
  `${message.replace(/\.$/, '')} (kod: ${errorCode(traceId)}).`

const featurePath = ({ owner, feature, step }: Pick<ErrorContext, 'owner' | 'feature' | 'step'>) =>
  [owner, feature, step].filter(Boolean).join(' › ')

// Logs the failure and reports it to n8n. Never throws: a report that cannot be sent is only
// logged, so a broken webhook cannot loop back into another report.
export const reportError = async (context: ErrorContext, err: unknown): Promise<void> => {
  const node = featurePath(context)
  const message = err instanceof Error ? err.message : String(err)
  console.error(`[${node}] ${context.traceId} ${message}`)

  try {
    await emitEvent(
      {
        type: 'system.error',
        data: {
          owner: context.owner,
          feature: context.feature,
          featureLabel: getFeatureLabel(context.owner, context.feature),
          step: context.step ?? null,
          node,
          message,
          stack: err instanceof Error && err.stack ? err.stack.slice(0, MAX_STACK_CHARS) : null,
          path: context.path,
          method: context.method,
          userId: context.userId ?? null,
        },
      },
      { traceId: context.traceId },
    )
  } catch (sendErr) {
    const reason = sendErr instanceof Error ? sendErr.message : String(sendErr)
    console.error(`[${node}] ${context.traceId} report not sent: ${reason}`)
  }
}
