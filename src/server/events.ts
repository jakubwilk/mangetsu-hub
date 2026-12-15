import type { AppId, FeatureOwner } from 'apps'
import type { SourceSubmission } from 'server/rag/submission'

interface UserIdentity {
  id: string
  discordId: string | null
  name: string | null
  email: string | null
}

interface DocumentDeletion {
  app: AppId
  slug: string
  title: string
  category: string
  sourceUrl: string | null
  chunks: number
  submittedBy: SourceSubmission['submittedBy']
}

// An unexpected failure, addressed by its place in the hub tree — no request body, only who and where.
export interface ErrorReport {
  owner: FeatureOwner
  feature: string
  featureLabel: string
  step: string | null
  node: string
  message: string
  stack: string | null
  path: string
  method: string
  userId: string | null
}

// Everything the hub tells n8n, through one webhook — n8n switches on `type`.
export type HubEvent =
  | {
      type: 'user.role_changed'
      data: UserIdentity & { app: AppId; appName: string; role: string }
    }
  | { type: 'user.deleted'; data: UserIdentity & { notify: boolean } }
  | { type: 'rag.source_submitted'; data: SourceSubmission }
  | { type: 'rag.document_delete_requested'; data: DocumentDeletion }
  | { type: 'system.error'; data: ErrorReport }

export const emitEvent = async (
  { type, data }: HubEvent,
  { traceId }: { traceId?: string } = {},
): Promise<void> => {
  const url = process.env.N8N_EVENTS_WEBHOOK_URL
  if (!url) throw new Error(`Zdarzenie ${type}: brak konfiguracji N8N_EVENTS_WEBHOOK_URL.`)

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Webhook-Authorization': process.env.N8N_WEBHOOK_SECRET ?? '',
    },
    body: JSON.stringify({ type, data, traceId, occurredAt: new Date().toISOString() }),
  })

  if (!res.ok) throw new Error(`Zdarzenie ${type}: n8n zwrócił status ${res.status}.`)
}
