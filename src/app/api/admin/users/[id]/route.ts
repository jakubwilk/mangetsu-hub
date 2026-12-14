import { NextResponse } from 'next/server'
import { readJsonBody } from 'server/authorize'
import { db } from 'server/db'
import { emitEvent } from 'server/events'
import { defineFeature, type FeatureContext } from 'server/feature'
import { findUserWithDiscordId } from 'server/users'

type UserContext = FeatureContext<RouteContext<'/api/admin/users/[id]'>>

export const DELETE = defineFeature(
  { owner: 'hub', feature: 'admin', access: 'root' },
  async ({ request, ctx, trace }: UserContext) => {
    const { id } = await ctx.params

    const body = await readJsonBody(request)
    if (body instanceof NextResponse) return body

    const target = await findUserWithDiscordId(id)
    if (!target) {
      return NextResponse.json({ error: 'Nie znaleziono użytkownika.' }, { status: 404 })
    }
    if (target.isRoot) {
      return NextResponse.json({ error: 'Nie można usunąć administratora.' }, { status: 403 })
    }

    // Cascades to sessions, app roles, conversations and rate limits.
    await trace.step('delete', () => db.user.delete({ where: { id } }))

    let webhookOk = true
    try {
      await emitEvent({
        type: 'user.deleted',
        data: {
          id,
          discordId: target.discordId,
          name: target.name,
          email: target.email,
          notify: body.notify === true,
        },
      })
    } catch (err) {
      trace.report('notify', err)
      webhookOk = false
    }

    return NextResponse.json({ ok: true, webhookOk })
  },
)
