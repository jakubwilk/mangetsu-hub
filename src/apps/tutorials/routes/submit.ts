import { NextResponse } from 'next/server'
import { emitEvent, type HubEvent } from 'server/events'
import type { Trace } from 'server/feature'
import { type DocumentInput, ingestDocument, IngestError, type SourceSubmission } from 'server/rag'
import { findUserWithDiscordId } from 'server/users'

const errorResponse = (error: string, status: number) => NextResponse.json({ error }, { status })

export const submitterOf = async (userId: string): Promise<SourceSubmission['submittedBy']> => {
  const user = await findUserWithDiscordId(userId)
  return { name: user?.name ?? null, discordId: user?.discordId ?? null }
}

// Rejected input answers with its own status; anything else is a bug and propagates.
export const ingestErrorResponse = (err: unknown) => {
  if (err instanceof IngestError) return errorResponse(err.message, err.status)
  throw err
}

// An EDITOR's change waits for ROOT, who decides on Discord through n8n.
export const requestApproval = async (trace: Trace, event: HubEvent, message: string) => {
  try {
    await emitEvent(event)
  } catch (err) {
    return trace.fail(
      'notify',
      err,
      502,
      'Nie udało się wysłać zgłoszenia. Spróbuj ponownie później.',
    )
  }
  return NextResponse.json({ message })
}

// ROOT's own change is applied at once — asking ROOT to approve it would only add a step.
export const ingestNow = async (trace: Trace, input: DocumentInput, message: string) => {
  try {
    await ingestDocument(input)
  } catch (err) {
    if (err instanceof IngestError) return errorResponse(err.message, err.status)
    return trace.fail(
      'ingest',
      err,
      503,
      'Nie udało się zapisać dokumentu. Spróbuj ponownie później.',
    )
  }
  return NextResponse.json({ message })
}
